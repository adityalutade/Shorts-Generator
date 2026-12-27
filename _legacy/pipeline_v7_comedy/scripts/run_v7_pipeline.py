"""Resumable end-to-end v7 Bollywood Comedy Short pipeline."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def probe_nb_frames(mp4: Path) -> int:
    if not mp4.exists() or mp4.stat().st_size < 10_000:
        return 0
    try:
        out = subprocess.check_output(
            [
                "ffprobe", "-v", "error", "-select_streams", "v:0",
                "-count_packets", "-show_entries", "stream=nb_read_packets",
                "-of", "default=noprint_wrappers=1:nokey=1", str(mp4),
            ],
            text=True,
        ).strip()
        return int(out)
    except Exception:
        return 0


def main():
    parser = argparse.ArgumentParser(description="Run v7 Bollywood Comedy pipeline")
    parser.add_argument("--audio-dir", type=Path, default=None)
    parser.add_argument("--chunk-size", type=int, default=250)
    parser.add_argument("--quality", choices=["720p", "1080p", "4k"], default="1080p", help="Render resolution (720p fast preview, 1080p standard, 4k upload master)")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--stills-only", action="store_true")
    parser.add_argument("--skip-audio", action="store_true")
    args = parser.parse_args()

    scale_map = {"720p": "0.6666667", "1080p": "1", "4k": "2"}
    scale_val = scale_map[args.quality]
    suffix = "_720p" if args.quality == "720p" else ("_4k" if args.quality == "4k" else "")

    if not args.skip_audio:
        audio_cmd = [sys.executable, str(ROOT / "scripts" / "generate_audio_v7.py")]
        if args.audio_dir is not None:
            audio_cmd.extend(["--audio-dir", str(args.audio_dir)])
        print("1/5 Generating 4-character comedy VO + Rhubarb lip sync...")
        subprocess.run(audio_cmd, check=True)

        print("2/5 Building comedy SFX track...")
        subprocess.run([sys.executable, str(ROOT / "scripts" / "build_sfx_v7.py")], check=True)

    tl = json.loads((ROOT / "src" / "timeline.json").read_text(encoding="utf-8"))
    total_frames = int(tl["total_frames"])
    fps = int(tl["fps"])
    beats = {b["id"]: b for b in tl["beats"]}

    bundle_dir = ROOT / ".remotion-bundle"
    print("3/5 Bundling Remotion project once...")
    subprocess.run(
        ["npx", "remotion", "bundle", "src/index.ts", "--out-dir", str(bundle_dir)],
        cwd=str(ROOT),
        check=True,
    )

    stills_dir = ROOT / "output" / "stills"
    stills_dir.mkdir(parents=True, exist_ok=True)
    for sid, b in beats.items():
        mid_t = b["start"] + (b["end"] - b["start"]) * 0.48
        fnum = max(0, min(total_frames - 1, int(round(mid_t * fps))))
        out_jpg = stills_dir / f"scene_{sid}.jpg"
        print(f"    Rendering Scene {sid} still (frame {fnum}) -> {out_jpg.name}")
        subprocess.run(
            [
                "npx", "remotion", "still", str(bundle_dir), "ChaiVsIronV7Comedy",
                str(out_jpg), f"--frame={fnum}", "--gl=angle",
            ],
            cwd=str(ROOT),
            check=True,
        )

    if args.stills_only:
        print("Stills verification complete (--stills-only).")
        return

    chunks_dir = ROOT / "output" / f"chunks{suffix}"
    chunks_dir.mkdir(parents=True, exist_ok=True)

    print(f"4/5 Resumable {args.quality} chunked render ({total_frames} frames, scale={scale_val}, chunk_size={args.chunk_size})...")
    chunk_files = []
    start = 0
    while start < total_frames:
        end = min(total_frames - 1, start + args.chunk_size - 1)
        expected = end - start + 1
        part = chunks_dir / f"chunk_{start:04d}_{end:04d}.mp4"
        chunk_files.append(part)

        existing = probe_nb_frames(part)
        if not args.force and existing == expected:
            print(f"    [RESUME SKIP] {part.name} ({existing}/{expected} frames intact)")
        else:
            print(f"    [RENDER] {part.name} (--frames={start}-{end}, --scale={scale_val})")
            subprocess.run(
                [
                    "npx", "remotion", "render", str(bundle_dir), "ChaiVsIronV7Comedy",
                    str(part), f"--frames={start}-{end}",
                    f"--scale={scale_val}",
                    "--gl=angle", "--concurrency=2", "--muted",
                    "--image-format=jpeg", "--jpeg-quality=90",
                ],
                cwd=str(ROOT),
                check=True,
            )
        start = end + 1

    concat_txt = chunks_dir / "concat.txt"
    concat_txt.write_text("".join(f"file '{p.name}'\n" for p in chunk_files), encoding="utf-8")
    silent_mp4 = ROOT / "output" / f"chai_vs_iron_v7_silent{suffix}.mp4"
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-c:v", "copy", str(silent_mp4)],
        check=True,
    )

    print("5/5 Muxing -14 LUFS comedy dialogue + dynamic BGM + SFX...")
    final_mp4 = ROOT / "output" / f"chai_vs_iron_v7_comedy{suffix}.mp4"
    voice_wav = ROOT / "public" / "voice_track.wav"
    bgm_mp3 = ROOT / "public" / "quirky_comedy.mp3"
    sfx_wav = ROOT / "public" / "sfx_track.wav"

    s5_st, s5_en = beats[5]["start"], beats[5]["end"]
    s7_st = beats[7]["start"]
    bgm_vol_expr = (
        f"if(between(t,{s5_st:.2f},{s5_en:.2f}),1.45,"
        f"if(gte(t,{s7_st:.2f}),0.85,1.0))"
    )
    fc = (
        "[1:a]asplit=2[vo_sc][vo_mix];"
        f"[2:a]volume='{bgm_vol_expr}':eval=frame[bgm_env];"
        "[bgm_env][vo_sc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=300[bgm_ducked];"
        "[3:a]volume=-10dB[sfx];"
        "[vo_mix][bgm_ducked][sfx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[a_out]"
    )
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", str(silent_mp4),
            "-i", str(voice_wav),
            "-stream_loop", "-1", "-i", str(bgm_mp3),
            "-i", str(sfx_wav),
            "-filter_complex", fc,
            "-map", "0:v", "-map", "[a_out]",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart", str(final_mp4),
        ],
        check=True,
    )
    print(f"\nREADY: {final_mp4}")


if __name__ == "__main__":
    main()
