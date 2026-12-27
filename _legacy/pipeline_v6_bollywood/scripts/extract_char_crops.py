"""Extract clean front-facing single-hero crops from references/*.jpg into assets/char_crops/."""

import json
import math
from collections import deque
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REFS = ROOT / "references"
OUT = ROOT / "assets" / "char_crops"
OUT.mkdir(parents=True, exist_ok=True)

# Regions (x0, y0, x1, y1) inside 864x1152 studio sheets isolating the cleanest front-facing hero pose
CROP_BOXES = {
    "chai": (256, 480, 598, 1028),       # Large front-center hero with shades touch, watch, brown sneakers
    "iron": (258, 200, 602, 860),        # Large front-center metallic hero with embossed Fe & boots
    "vitamin_c": (18, 65, 395, 535),     # Top-left upright hero with leaf, C clasp, cape & green boots
    "rbc": (455, 65, 830, 540),          # Top-right upright hero holding clipboard & scratching head
}


def flood_clean_bg(im: Image.Image, tol: float = 24.0) -> Image.Image:
    """Flood-fill studio background from borders and keep only the main central hero component."""
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    samples = [px[2, 2], px[w - 3, 2], px[2, h - 3], px[w - 3, h - 3]]
    bg_r = sum(s[0] for s in samples) / 4.0
    bg_g = sum(s[1] for s in samples) / 4.0
    bg_b = sum(s[2] for s in samples) / 4.0

    def bg_dist(x: int, y: int) -> float:
        r, g, b, _ = px[x, y]
        return math.sqrt((r - bg_r) ** 2 + (g - bg_g) ** 2 + (b - bg_b) ** 2)

    visited = bytearray(w * h)
    bg_mask = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()

    def try_push(x: int, y: int):
        idx = y * w + x
        if not visited[idx]:
            visited[idx] = 1
            if bg_dist(x, y) <= tol:
                bg_mask[idx] = 1
                q.append((x, y))

    for x in range(w):
        try_push(x, 0)
        try_push(x, h - 1)
    for y in range(h):
        try_push(0, y)
        try_push(w - 1, y)

    while q:
        cx, cy = q.popleft()
        if cx > 0:
            try_push(cx - 1, cy)
        if cx + 1 < w:
            try_push(cx + 1, cy)
        if cy > 0:
            try_push(cx, cy - 1)
        if cy + 1 < h:
            try_push(cx, cy + 1)

    # Keep only the largest foreground connected component (drops stray adjacent pose hands/arms)
    comp_id = [0] * (w * h)
    cur_cid = 0
    best_cid = 0
    best_area = 0
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if not bg_mask[idx] and comp_id[idx] == 0:
                cur_cid += 1
                area = 0
                cq: deque[tuple[int, int]] = deque([(x, y)])
                comp_id[idx] = cur_cid
                while cq:
                    px_x, px_y = cq.popleft()
                    area += 1
                    for nx, ny in ((px_x - 1, px_y), (px_x + 1, px_y), (px_x, px_y - 1), (px_x, px_y + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            nidx = ny * w + nx
                            if not bg_mask[nidx] and comp_id[nidx] == 0:
                                comp_id[nidx] = cur_cid
                                cq.append((nx, ny))
                if area > best_area:
                    best_area = area
                    best_cid = cur_cid

    for y in range(h):
        for x in range(w):
            idx = y * w + x
            r, g, b, _ = px[x, y]
            if bg_mask[idx] or comp_id[idx] != best_cid:
                px[x, y] = (r, g, b, 0)
            else:
                d = bg_dist(x, y)
                if d < tol * 1.35:
                    a = int(max(45, min(255, (d - tol) / (tol * 0.35) * 255)))
                    px[x, y] = (r, g, b, a)

    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    return rgba


def main():
    meta = {}
    for cid, box in CROP_BOXES.items():
        src = REFS / f"{cid}_ref.jpg"
        im = Image.open(src)
        cropped = im.crop(box)
        clean = flood_clean_bg(cropped, tol=28.0 if cid == "iron" else (24.0 if cid != "chai" else 20.0))
        out_path = OUT / f"{cid}.png"
        clean.save(out_path)
        meta[cid] = {"source": str(src.name), "box": list(box), "output_size": list(clean.size)}
        print(f"Extracted {cid} -> {out_path} ({clean.size[0]}x{clean.size[1]})")
    (OUT / "manifest.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
