"""Prepare master plates: upscale 756x1344 -> 1080x1920 and heal bottom-right sparkle mark."""

from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent


def heal_sparkle_and_upscale(src_path: Path, dst_path: Path, width: int = 1080, height: int = 1920) -> Path:
    img = cv2.imread(str(src_path), cv2.IMREAD_COLOR)
    if img is None:
        raise FileNotFoundError(f"Could not read image: {src_path}")

    h0, w0 = img.shape[:2]
    if (w0, h0) != (width, height):
        img = cv2.resize(img, (width, height), interpolation=cv2.INTER_LANCZOS4)

    # Bottom-right faint 4-point sparkle mark sits roughly in x:[w-260..w-40], y:[h-260..h-40] at 1080x1920
    mask = np.zeros((height, width), dtype=np.uint8)
    rx0, ry0 = max(0, width - 260), max(0, height - 260)
    rx1, ry1 = max(0, width - 40), max(0, height - 40)
    roi = img[ry0:ry1, rx0:rx1]
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY).astype(np.float32)
    bg = cv2.medianBlur(gray.astype(np.uint8), 51).astype(np.float32)
    diff = gray - bg
    local_mask = np.where(diff > 4.0, 255, 0).astype(np.uint8)
    # Keep largest bright cluster in the bottom-right ROI so surrounding floor texture stays untouched
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(local_mask)
    clean_local = np.zeros_like(local_mask)
    if num_labels > 1:
        best_lbl = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        if stats[best_lbl, cv2.CC_STAT_AREA] >= 35:
            clean_local = np.where(labels == best_lbl, 255, 0).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    clean_local = cv2.dilate(clean_local, kernel, iterations=2)
    mask[ry0:ry1, rx0:rx1] = clean_local

    healed = cv2.inpaint(img, mask, inpaintRadius=11, flags=cv2.INPAINT_TELEA)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(dst_path), healed)
    return dst_path


def prepared_plate_path(rel_path: str) -> Path:
    src = ROOT / rel_path
    dst = src.parent / "prepared" / f"{src.stem}_1080x1920.png"
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        heal_sparkle_and_upscale(src, dst)
    return dst


def prepare_episode_plates(episode_data: dict) -> list[Path]:
    seen = set()
    outputs = []
    for scene in episode_data.get("scenes", []):
        candidates = list(scene.get("environment_plates", []))
        if scene.get("frame_check_ref"):
            candidates.append(scene["frame_check_ref"])
        for rel in candidates:
            if rel in seen:
                continue
            seen.add(rel)
            outputs.append(prepared_plate_path(rel))
    return outputs


if __name__ == "__main__":
    import json
    import sys

    ep_json = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "episodes" / "ep01_chai_vs_iron" / "episode.json"
    ep = json.loads(ep_json.read_text(encoding="utf-8"))
    for p in prepare_episode_plates(ep):
        print("Prepared:", p.relative_to(ROOT))
