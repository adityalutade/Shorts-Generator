"""Hugging Face Wan 2.2 ZeroGPU Image-to-Video client + FFmpeg conforming & caching."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import time
from pathlib import Path
from typing import Any

from gradio_client import Client, handle_file

ROOT = Path(__file__).resolve().parent.parent

SPACE_PRIORITY = [
    "zerogpu-aoti/wan2-2-fp8da-aoti-faster",
    "Saravutw/WAN2.2_I2V_LIGHTNING_4-8step_custom",
    "linoyts/wan2-2-i2v-rCM",
]


class GpuQuotaError(RuntimeError):
    """Raised cleanly when Hugging Face ZeroGPU reports quota exhaustion."""


def load_hf_token() -> str | None:
    tok = os.environ.get("HF_TOKEN", "").strip()
    if tok:
        return tok
    env_file = ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "HF_TOKEN":
                tok = v.strip().strip('"').strip("'")
                if tok:
                    os.environ["HF_TOKEN"] = tok
                    return tok
    return None


def connect_client(space_id: str, token: str | None = None) -> Client:
    tok = token or load_hf_token()
    try:
        return Client(space_id, token=tok)
    except TypeError:
        return Client(space_id, hf_token=tok)


def inspect_space(space_id: str | None = None) -> dict[str, Any]:
    targets = [space_id] if space_id else SPACE_PRIORITY
    tok = load_hf_token()
    report: dict[str, Any] = {}
    for sid in targets:
        print(f"\n=== Inspecting Space: {sid} ===", flush=True)
        try:
            client = connect_client(sid, tok)
            api = client.view_api(return_format="dict")
            report[sid] = api
            named = api.get("named_endpoints", {})
            for ep_name, ep_spec in named.items():
                params = ep_spec.get("parameters", [])
                sig = ", ".join(
                    f"{p.get('parameter_name') or p.get('label')}:{p.get('python_type', {}).get('type', '?')}"
                    f"(default={p.get('parameter_default')!r})"
                    for p in params
                )
                print(f"  Endpoint {ep_name}: [{sig}]", flush=True)
            unnamed = api.get("unnamed_endpoints", {})
            for idx_name, ep_spec in unnamed.items():
                params = ep_spec.get("parameters", [])
                sig = ", ".join(
                    f"{p.get('parameter_name') or p.get('label')}:{p.get('python_type', {}).get('type', '?')}"
                    for p in params
                )
                print(f"  Unnamed fn_index={idx_name}: [{sig}]", flush=True)
        except Exception as exc:
            print(f"  [ERROR inspecting {sid}]: {exc}", flush=True)
            report[sid] = {"error": str(exc)}
    return report


def _select_i2v_endpoint(api_dict: dict[str, Any]) -> tuple[str | int, list[dict[str, Any]]]:
    named = api_dict.get("named_endpoints", {})
    # Prefer endpoints taking an image input and having generation keywords
    scored: list[tuple[int, str | int, list[dict[str, Any]]]] = []
    for ep_name, spec in named.items():
        params = spec.get("parameters", [])
        names_lower = " ".join(
            f"{p.get('parameter_name','')} {p.get('label','')} {p.get('component','')}".lower()
            for p in params
        )
        score = 0
        if any(k in names_lower for k in ("image", "img", "first_frame", "input_image")):
            score += 10
        if "prompt" in names_lower:
            score += 5
        if any(k in ep_name.lower() for k in ("generate", "infer", "predict", "wan", "i2v", "video")):
            score += 3
        if score > 0:
            scored.append((score, ep_name, params))
    if scored:
        scored.sort(key=lambda x: x[0], reverse=True)
        return scored[0][1], scored[0][2]

    for fn_idx, spec in api_dict.get("unnamed_endpoints", {}).items():
        return int(fn_idx), spec.get("parameters", [])

    raise RuntimeError("No usable inference endpoint discovered in Space API.")


def _build_dynamic_args(
    params: list[dict[str, Any]],
    image_path: Path,
    prompt: str,
    negative_prompt: str,
    duration_sec: float,
    seed: int = 42,
) -> tuple[list[Any], dict[str, Any]]:
    """Map image/prompt/duration/seed dynamically onto discovered Space schema."""
    args: list[Any] = []
    use_named = all(bool(p.get("parameter_name")) for p in params)
    kwargs: dict[str, Any] = {}

    for p in params:
        pname = (p.get("parameter_name") or "").lower()
        label = (p.get("label") or "").lower()
        comp = (p.get("component") or "").lower()
        ptype = str(p.get("python_type", {}).get("type", "")).lower()
        default = p.get("parameter_default")
        has_default = p.get("parameter_has_default", False)
        desc = f"{pname} {label}"

        val: Any
        if "last_image" in desc or "end_image" in desc or "last frame" in desc:
            val = None
        elif comp in ("image", "file") or any(k in desc for k in ("input image", "first frame", "start image")) or (
            ("image" in pname or pname in ("img", "first_frame", "input_image")) and "prompt" not in pname
        ):
            val = handle_file(str(image_path))
        elif "negative" in desc and "prompt" in desc:
            val = negative_prompt
        elif "prompt" in desc and "enhance" not in desc and "rewrite" not in desc:
            val = prompt
        elif any(k in desc for k in ("duration", "seconds", "video length")):
            val = max(2, min(8, int(round(duration_sec)))) if "int" in ptype else round(min(8.0, max(2.0, duration_sec)), 1)
        elif "frames" in desc and "num" in desc:
            # Wan 2.2 usually 16fps or 24fps (4n+1 frames)
            raw_f = max(33, min(121, int(round(duration_sec * 16))))
            val = raw_f - ((raw_f - 1) % 4)
        elif pname == "seed" or label == "seed":
            val = seed
        elif "randomize" in desc and "seed" in desc:
            val = False
        elif has_default:
            val = default
        elif "bool" in ptype:
            val = False
        elif "int" in ptype or "float" in ptype:
            val = 0
        else:
            val = ""

        if use_named and p.get("parameter_name"):
            kwargs[p["parameter_name"]] = val
        else:
            args.append(val)

    return args, kwargs


def _extract_video_path(result: Any) -> Path | None:
    if isinstance(result, (str, Path)):
        p = Path(str(result))
        if p.exists() and p.suffix.lower() in (".mp4", ".webm", ".mov", ".gif"):
            return p
    elif isinstance(result, dict):
        if "video" in result:
            found = _extract_video_path(result["video"])
            if found:
                return found
        for v in result.values():
            found = _extract_video_path(v)
            if found:
                return found
    elif isinstance(result, (list, tuple)):
        for item in result:
            found = _extract_video_path(item)
            if found:
                return found
    return None


def scene_prompt_from_json(scene: dict[str, Any]) -> tuple[str, str]:
    action = scene.get("action", "")
    camera = scene.get("camera", "")
    title = scene.get("title", scene.get("scene_id", ""))
    prompt = (
        f"Pixar-style 3D animated short, crisp cinematic studio lighting, smooth natural character acting "
        f"preserving exact character design, colors, proportions, and chest emblems: {title}. "
        f"{action} Camera motion: {camera}"
    ).strip()
    negative = (
        "blurry, distorted face, extra limbs, morphing character, changing colors, text watermark, jitter, low quality, floating, flipping object"
    )
    return prompt, negative


def select_seed_plate(scene: dict[str, Any]) -> Path:
    from engine.prep_assets import prepared_plate_path

    if scene.get("seed_plate"):
        return prepared_plate_path(scene["seed_plate"])
    if scene.get("frame_check_ref"):
        return prepared_plate_path(scene["frame_check_ref"])
    plates = scene.get("environment_plates", [])
    if not plates:
        raise ValueError(f"Scene {scene.get('scene_id')} has no input plate or frame_check_ref.")
    return prepared_plate_path(plates[0])


def generate_beat_clip(
    episode_data: dict[str, Any],
    beat_or_scene: dict[str, Any],
    duration_sec: float,
    clips_dir: Path | None = None,
    seed: int = 42,
) -> Path:
    ep_id = episode_data["episode_id"]
    beat_id = beat_or_scene.get("beat_id") or beat_or_scene["scene_id"]
    raw_dir = ROOT / "work" / ep_id / "raw_clips"
    raw_dir.mkdir(parents=True, exist_ok=True)
    raw_mp4 = raw_dir / f"{beat_id}.mp4"

    # Optional external drop-in override (e.g., Colab clips)
    if clips_dir is not None:
        for candidate in [clips_dir / f"{beat_id}.mp4", clips_dir / f"{beat_id}.MP4"]:
            if candidate.exists() and candidate.stat().st_size > 10_240:
                shutil.copy2(candidate, raw_mp4)
                print(f"[CLIPS-DIR] Imported {candidate} -> {raw_mp4}", flush=True)
                return raw_mp4

    # Resumable cache check (>10 KB)
    if raw_mp4.exists() and raw_mp4.stat().st_size > 10_240:
        print(f"[CACHE HIT] Reusing {raw_mp4} ({raw_mp4.stat().st_size} bytes)", flush=True)
        return raw_mp4

    seed_plate = select_seed_plate(beat_or_scene)
    if beat_or_scene.get("prompt"):
        prompt = beat_or_scene["prompt"]
        negative = (
            "blurry, distorted face, extra limbs, morphing character, changing colors, text watermark, "
            "jitter, low quality, floating, flipping crate, distorted rope"
        )
    else:
        prompt, negative = scene_prompt_from_json(beat_or_scene)

    tok = load_hf_token()
    if not tok:
        raise RuntimeError("HF_TOKEN missing. Set it in .env or environment before calling Wan 2.2.")

    # Hard cap Wan 2.2 generation window to 3.5-4.5s for grounded physics
    wan_dur = round(min(4.5, max(3.5, duration_sec)), 1)

    last_err: Exception | None = None
    for space_id in SPACE_PRIORITY:
        for attempt in range(1, 4):
            try:
                print(f"[WAN 2.2] {beat_id} ({wan_dur}s) -> {space_id} (attempt {attempt}/3)...", flush=True)
                client = connect_client(space_id, tok)
                api_dict = client.view_api(return_format="dict")
                endpoint, params = _select_i2v_endpoint(api_dict)
                args, kwargs = _build_dynamic_args(params, seed_plate, prompt, negative, wan_dur, seed)
                if kwargs:
                    res = client.predict(**kwargs, api_name=endpoint if isinstance(endpoint, str) else None)
                else:
                    if isinstance(endpoint, str):
                        res = client.predict(*args, api_name=endpoint)
                    else:
                        res = client.predict(*args, fn_index=endpoint)
                vid = _extract_video_path(res)
                if not vid or not vid.exists() or vid.stat().st_size <= 10_240:
                    raise RuntimeError(f"Space {space_id} returned invalid/empty video output: {res!r}")
                shutil.copy2(vid, raw_mp4)
                print(f"[WAN 2.2 OK] Saved {raw_mp4} ({raw_mp4.stat().st_size} bytes)", flush=True)
                return raw_mp4
            except Exception as exc:
                msg = str(exc)
                if "gpu quota" in msg.lower() or ("zerogpu" in msg.lower() and "quota" in msg.lower()):
                    last_err = exc
                    print(f"[QUOTA] {space_id} hit GPU quota: {msg}", flush=True)
                    break
                last_err = exc
                print(f"[RETRY] {space_id} attempt {attempt}/3 error: {msg}", flush=True)
                time.sleep(2.5 * attempt)

    if last_err and "quota" in str(last_err).lower():
        raise GpuQuotaError(
            f"All Wan 2.2 ZeroGPU spaces reached GPU quota. Completed clips preserved in {raw_dir}. Error: {last_err}"
        )
    raise RuntimeError(f"Failed to generate {beat_id} via Wan 2.2 spaces: {last_err}")


def generate_scene_clip(
    episode_data: dict[str, Any],
    scene: dict[str, Any],
    duration_sec: float,
    clips_dir: Path | None = None,
    seed: int = 42,
) -> Path:
    return generate_beat_clip(episode_data, scene, duration_sec, clips_dir=clips_dir, seed=seed)


def probe_video_duration(video_path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(video_path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)


def conform_clip_to_1080x1920(
    raw_mp4: Path,
    out_mp4: Path,
    target_duration_sec: float,
    zoom: float = 1.0,
    fps: int = 30,
) -> Path:
    """Conform Wan 2.2 beat clip (capped at 4.5s) to locked 1080x1920 @ 30fps with optional punch-in zoom."""
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    capped_dur = min(4.5, max(0.35, target_duration_sec))
    src_dur = max(0.2, probe_video_duration(raw_mp4))
    ratio = capped_dur / src_dur

    if zoom > 1.01:
        base_vf = (
            f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,"
            f"crop=iw/{zoom:.4f}:ih/{zoom:.4f}:(iw-ow)*0.5:(ih-oh)*0.52,"
            f"scale=1080:1920:flags=lanczos,fps={fps},setsar=1"
        )
    else:
        base_vf = f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps={fps},setsar=1"

    if ratio <= 1.0:
        vf = f"{base_vf},trim=duration={capped_dur:.3f},setpts=PTS-STARTPTS"
    else:
        # Never stretch Wan 2.2 motion past 4.5s or 1.25x
        stretch_dur = min(4.5, target_duration_sec)
        vf = f"{base_vf},setpts={min(1.25, stretch_dur / src_dur):.4f}*PTS,trim=duration={stretch_dur:.3f},setpts=PTS-STARTPTS"
        if target_duration_sec > stretch_dur + 0.02:
            vf += f",tpad=stop_mode=clone:stop_duration={target_duration_sec - stretch_dur:.3f}"

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(raw_mp4),
            "-vf", vf, "-an",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16",
            str(out_mp4),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return out_mp4
