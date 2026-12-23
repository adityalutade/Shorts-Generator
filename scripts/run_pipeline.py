"""End-to-end v4 3D pipeline: Acting TTS -> Remotion @remotion/three render -> Sidechain-ducked BGM + -12dB SFX MP4."""

import subprocess
import sys
from pathlib import Path

ROOT = Path("/home/antigravity/pipeline_v4_3d")


def main():
    print("1/3 Generating Acting TTS + Rhubarb lip sync...")
    subprocess.run([sys.executable, str(ROOT / "scripts" / "generate_acting_tts.py")], check=True)

    print("1b/3 Building 5-beat SFX track...")
    subprocess.run([sys.executable, str(ROOT / "scripts" / "build_sfx.py")], check=True)

    print("2/3 Rendering real 3D scene via @remotion/three (ANGLE)...")
    silent_mp4 = ROOT / "output" / "chai_vs_iron_v4_silent.mp4"
    subprocess.run(
        [
            "npx", "remotion", "render", "src/index.ts", "ChaiVsIronV4",
            str(silent_mp4), "--gl=angle", "--concurrency=2", "--muted",
        ],
        cwd=str(ROOT),
        check=True,
    )

    print("3/3 Mixing -14 LUFS Acting VO + -18 to -22 dB ducked BGM + -12 dB SFX...")
    final_mp4 = ROOT / "output" / "chai_vs_iron_v4_1.mp4"
    voice_wav = ROOT / "public" / "voice_track.wav"
    bgm_mp3 = ROOT / "public" / "quirky_comedy.mp3"
    sfx_wav = ROOT / "public" / "sfx_track.wav"
    fc = (
        "[1:a]asplit=2[vo_sc][vo_mix];"
        "[2:a]volume=1.0[bgm_base];"
        "[bgm_base][vo_sc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=300[bgm_ducked];"
        "[3:a]volume=-12dB[sfx];"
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
