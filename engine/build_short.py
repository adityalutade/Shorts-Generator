"""Master CLI orchestrator for Shorts-Generator (Wan 2.2 beat I2V + IndicF5/Kokoro + libass/CairoSVG)."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine import audio_oss, overlays_oss, prep_assets, video_hf_wan  # noqa: E402


def _load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def _make_strip(mp4_path: Path, out_png: Path, num_frames: int = 6) -> Path:
    dur = video_hf_wan.probe_video_duration(mp4_path)
    tmp_dir = out_png.parent / f"_strip_{mp4_path.stem}"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    frames = []
    pw, ph = 360, 640
    for i in range(num_frames):
        t = min(max(0.05, dur * (i / max(1, num_frames - 1))), max(0.05, dur - 0.05))
        jpg = tmp_dir / f"f{i}.jpg"
        subprocess.run(
            ["ffmpeg", "-y", "-ss", f"{t:.3f}", "-i", str(mp4_path), "-frames:v", "1", str(jpg)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        frames.append((t, Image.open(jpg).convert("RGB").resize((pw, ph), Image.Resampling.LANCZOS)))

    strip = Image.new("RGB", (pw * num_frames, ph + 56), (13, 17, 23))
    draw = ImageDraw.Draw(strip)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
    except Exception:
        font = ImageFont.load_default()
    for i, (t, im) in enumerate(frames):
        strip.paste(im, (i * pw, 0))
        draw.text((i * pw + 12, ph + 16), f"t={t:.2f}s", fill=(255, 212, 59), font=font)

    out_png.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out_png)
    for f in tmp_dir.glob("*.jpg"):
        f.unlink()
    tmp_dir.rmdir()
    return out_png


def _concat_videos(part_paths: list[Path], out_mp4: Path) -> Path:
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    txt = out_mp4.with_suffix(".concat.txt")
    txt.write_text("".join(f"file '{p.resolve()}'\n" for p in part_paths), encoding="utf-8")
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(txt), "-c:v", "copy", str(out_mp4)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    txt.unlink(missing_ok=True)
    return out_mp4


def _probe_actual_duration(path: Path) -> float:
    return video_hf_wan.probe_video_duration(path)


def main() -> None:
    parser = argparse.ArgumentParser(description="Build 9:16 bilingual Shorts via HF Wan 2.2 + IndicF5/OSS audio & overlays.")
    parser.add_argument("episode", nargs="?", default="episodes/ep01_chai_vs_iron/episode.json", help="Path to episode.json")
    parser.add_argument("--lang", choices=["hi", "en", "both"], default="hi")
    parser.add_argument("--inspect-space", action="store_true", help="Inspect Wan 2.2 Space endpoints via view_api()")
    parser.add_argument("--test-scene", default=None, help="Run end-to-end test clip on one scene_id (e.g. scene_02)")
    parser.add_argument("--clips-dir", type=Path, default=None, help="Drop-in directory of externally rendered <beat_id>.mp4 clips")
    parser.add_argument("--audio-dir", type=Path, default=None, help="Drop-in directory of custom line WAVs")
    parser.add_argument("--overlays-only", action="store_true", help="Re-burn captions & badges cleanly (<5s)")
    parser.add_argument("--offline-tts", action="store_true", help="Use local CPU Piper instead of IndicF5 ZeroGPU for HI")
    args = parser.parse_args()

    if args.inspect_space:
        video_hf_wan.inspect_space()
        if not args.test_scene and not args.overlays_only and args.clips_dir is None:
            return

    ep_path = (ROOT / args.episode) if not Path(args.episode).is_absolute() else Path(args.episode)
    episode_data = _load_json(ep_path)
    ep_id = episode_data["episode_id"]
    brand_core = _load_json(ROOT / "themes" / "brand_core.json")
    theme_id = episode_data.get("theme", "masala_clash")
    theme_data = _load_json(ROOT / "themes" / f"{theme_id}.json")
    fps = int(brand_core.get("canvas", {}).get("fps", 30))

    langs = ["hi", "en"] if args.lang == "both" else [args.lang]

    # Fast <5s overlays-only re-burn path
    if args.overlays_only:
        for lg in langs:
            tl_path = ROOT / "work" / ep_id / "audio" / lg / "timeline.json"
            conformed_master = ROOT / "work" / ep_id / f"conformed_master_{lg}.mp4"
            if not tl_path.exists() or not conformed_master.exists():
                raise FileNotFoundError(f"Missing conformed video or timeline for --overlays-only ({lg}). Run full build first.")
            tl = _load_json(tl_path)
            out_file = ROOT / episode_data.get("exports", {}).get(lg, {}).get("output_file", f"output/{ep_id}_{lg}.mp4")
            overlays_oss.burn_overlays(conformed_master, ROOT / tl["master_wav"], tl, theme_data, brand_core, out_file)
            print(f"[OVERLAYS-ONLY READY] {out_file}", flush=True)
        return

    print("1/4 Preparing upscaled 1080x1920 plates & healing bottom-right sparkle marks...")
    prep_assets.prepare_episode_plates(episode_data)

    # Test single scene gate (supporting 2-beat <=4.5s splits!)
    if args.test_scene:
        scene_map = {s["scene_id"]: s for s in episode_data.get("scenes", [])}
        if args.test_scene not in scene_map:
            raise KeyError(f"Scene {args.test_scene!r} not found in {ep_path}")

        lg = langs[0]
        print(f"2/4 Generating IndicF5/OSS audio timeline ({lg}) for exact {args.test_scene} beats...")
        tl = audio_oss.build_language_audio(
            episode_data, brand_core, lg, audio_dir=args.audio_dir, offline_tts=args.offline_tts
        )
        sc_t = next(s for s in tl["scenes"] if s["scene_id"] == args.test_scene)
        sc_beats = [b for b in tl["beats"] if b["scene_id"] == args.test_scene]

        print(f"3/4 Running Wan 2.2 I2V test gate for {args.test_scene} across {len(sc_beats)} grounded beat(s)...")
        conf_parts: list[Path] = []
        for b in sc_beats:
            bid = b["beat_id"]
            raw_mp4 = video_hf_wan.generate_beat_clip(episode_data, b, b["duration"], clips_dir=args.clips_dir)
            part = ROOT / "work" / ep_id / "conformed" / f"test_{bid}_{lg}.mp4"
            video_hf_wan.conform_clip_to_1080x1920(raw_mp4, part, b["duration"], zoom=b.get("zoom", 1.0), fps=fps)
            conf_parts.append(part)

        conf_mp4 = ROOT / "work" / ep_id / "conformed" / f"test_{args.test_scene}_{lg}.mp4"
        _concat_videos(conf_parts, conf_mp4)
        actual_vid_dur = _probe_actual_duration(conf_mp4)

        scene_wav = ROOT / "work" / ep_id / "conformed" / f"test_{args.test_scene}_{lg}.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-ss", f"{sc_t['start']:.3f}", "-t", f"{actual_vid_dur:.3f}",
                "-i", str(ROOT / tl["master_wav"]), "-ar", "48000", "-ac", "2", str(scene_wav),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        offset = float(sc_t["start"])
        shifted_tl = {
            "episode_id": ep_id,
            "lang": lg,
            "total_duration": actual_vid_dur,
            "scenes": [{**sc_t, "start": 0.0, "end": actual_vid_dur}],
            "lines": [
                {**ln, "start": round(ln["start"] - offset, 3), "end": round(ln["end"] - offset, 3)}
                for ln in tl["lines"]
                if ln["scene_id"] == args.test_scene
            ],
        }
        v_tag = "_v2" if args.test_scene == "scene_02" else ""
        test_out = ROOT / "output" / f"test_{ep_id}_{args.test_scene}{v_tag}_{lg}.mp4"
        overlays_oss.burn_overlays(conf_mp4, scene_wav, shifted_tl, theme_data, brand_core, test_out)
        strip_png = ROOT / "output" / f"test_{args.test_scene}{v_tag}_strip.png"
        _make_strip(test_out, strip_png, num_frames=6)
        print(f"[TEST SCENE READY] Video: {test_out} | Contact strip: {strip_png}", flush=True)
        return

    # Full episode pipeline across requested languages (--lang hi|en|both)
    timelines: dict[str, dict] = {}
    print(f"2/4 Generating audio + beat timings for languages: {langs}...")
    for lg in langs:
        timelines[lg] = audio_oss.build_language_audio(
            episode_data, brand_core, lg, audio_dir=args.audio_dir, offline_tts=args.offline_tts
        )

    print("3/4 Generating/caching grounded <=4.5s Wan 2.2 AI beats...")
    raw_by_beat: dict[str, Path] = {}
    beat_specs: dict[str, dict] = {}
    max_dur_by_beat: dict[str, float] = {}
    for lg in langs:
        for b in timelines[lg]["beats"]:
            bid = b["beat_id"]
            beat_specs[bid] = b
            max_dur_by_beat[bid] = max(max_dur_by_beat.get(bid, 0.0), b["duration"])

    for bid, b in beat_specs.items():
        raw_by_beat[bid] = video_hf_wan.generate_beat_clip(
            episode_data, b, max_dur_by_beat[bid], clips_dir=args.clips_dir
        )

    print("4/4 Conforming beats, burning clean overlays & exporting final 9:16 Shorts...")
    for lg in langs:
        tl = timelines[lg]
        parts: list[Path] = []
        for b in tl["beats"]:
            bid = b["beat_id"]
            part = ROOT / "work" / ep_id / "conformed" / lg / f"{bid}.mp4"
            video_hf_wan.conform_clip_to_1080x1920(
                raw_by_beat[bid], part, b["duration"], zoom=b.get("zoom", 1.0), fps=fps
            )
            parts.append(part)

        conformed_master = ROOT / "work" / ep_id / f"conformed_master_{lg}.mp4"
        _concat_videos(parts, conformed_master)

        out_file = ROOT / episode_data.get("exports", {}).get(lg, {}).get("output_file", f"output/{ep_id}_{lg}.mp4")
        overlays_oss.burn_overlays(conformed_master, ROOT / tl["master_wav"], tl, theme_data, brand_core, out_file)
        print(f"[EXPORT READY ({lg.upper()})] {out_file}", flush=True)


if __name__ == "__main__":
    main()
