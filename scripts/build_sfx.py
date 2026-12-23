"""Generate crisp procedural SFX hits at ~0:00, 0:05, 0:14, 0:24, and 0:34 matching timeline.json duration."""

import json
import math
import struct
import wave
from pathlib import Path

ROOT = Path("/home/antigravity/pipeline_v4_3d")
SR = 48000


def add_thud_scratch(buf: list[float], t0: float):
    # Heavy thud (110Hz -> 42Hz) + short record scratch chirp
    n = int(0.32 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        env = math.exp(-t * 14.0)
        freq = 110.0 * math.exp(-t * 8.0) + 38.0
        thud = math.sin(2 * math.pi * freq * t) * env * 0.75
        scratch = math.sin(2 * math.pi * (900 + 600 * math.sin(t * 95)) * t) * math.exp(-max(0, t - 0.10) * 26.0) * (0.28 if t > 0.10 else 0.0)
        buf[idx] += thud + scratch


def add_whoosh_tie(buf: list[float], t0: float):
    # Whip whoosh + quick snap
    n = int(0.28 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        env = math.sin(min(1.0, t / 0.22) * math.pi) * math.exp(-t * 6.0)
        freq = 280.0 + 950.0 * (t / 0.28)
        whoosh = math.sin(2 * math.pi * freq * t) * env * 0.50
        snap = math.sin(2 * math.pi * 1450 * t) * math.exp(-max(0, t - 0.16) * 45.0) * (0.35 if t > 0.16 else 0.0)
        buf[idx] += whoosh + snap


def add_splash_pop(buf: list[float], t0: float):
    # Liquid splash + bubble pop
    n = int(0.36 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        pop1 = math.sin(2 * math.pi * (360 + 520 * t) * t) * math.exp(-t * 18.0) * 0.55
        pop2 = math.sin(2 * math.pi * (520 + 680 * (t - 0.14)) * t) * math.exp(-max(0, t - 0.14) * 24.0) * (0.45 if t > 0.14 else 0.0)
        buf[idx] += pop1 + pop2


def add_laser_chime(buf: list[float], t0: float):
    # Vitamin C laser zap + bright heroic chime
    n = int(0.42 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        zap = math.sin(2 * math.pi * (1600 * math.exp(-t * 9.0) + 220) * t) * math.exp(-t * 11.0) * 0.55
        chime = (math.sin(2 * math.pi * 880 * t) + 0.6 * math.sin(2 * math.pi * 1320 * t)) * math.exp(-max(0, t - 0.08) * 9.0) * (0.35 if t > 0.08 else 0.0)
        buf[idx] += zap + chime


def add_pop_ding(buf: list[float], t0: float):
    # Upbeat pop ding at 0:34
    n = int(0.38 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        ding = (math.sin(2 * math.pi * 1046.5 * t) + 0.5 * math.sin(2 * math.pi * 1567.98 * t)) * math.exp(-t * 8.5) * 0.60
        buf[idx] += ding


def main():
    tl = json.loads((ROOT / "src" / "timeline.json").read_text(encoding="utf-8"))
    dur = float(tl["total_duration"])
    total_samples = int(round(dur * SR))
    buf = [0.0] * total_samples

    # Layer short SFX hits at ~0:00, 0:05, 0:14, 0:24, and 0:34
    add_thud_scratch(buf, 0.04)
    add_whoosh_tie(buf, 5.05)
    add_splash_pop(buf, 14.30)
    add_laser_chime(buf, 24.35)
    add_pop_ding(buf, 34.00)

    out_wav = ROOT / "public" / "sfx_track.wav"
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for s in buf:
            v = max(-32767, min(32767, int(s * 24000)))
            frames.extend(struct.pack("<hh", v, v))
        wf.writeframes(bytes(frames))
    print(f"Wrote {out_wav} ({dur:.2f}s) with 5 SFX hits at 0.04s, 5.05s, 14.30s, 24.35s, 34.00s")


if __name__ == "__main__":
    main()
