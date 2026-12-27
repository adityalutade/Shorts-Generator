"""Generate procedural 5-beat Journey SFX track aligned dynamically to src/timeline.json."""

import json
import math
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SR = 48000


def add_kulhad_whip(buf: list[float], t_clink: float, t_whip: float):
    # Ceramic kulhad clink + rapid whip-pan whoosh into torso cutaway
    n1 = int(0.24 * SR)
    i0 = int(t_clink * SR)
    for i in range(n1):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        clink = (math.sin(2 * math.pi * 1760 * t) + 0.5 * math.sin(2 * math.pi * 2640 * t)) * math.exp(-t * 22.0) * 0.45
        buf[idx] += clink

    n2 = int(0.36 * SR)
    i1 = int(t_whip * SR)
    for i in range(n2):
        idx = i1 + i
        if idx >= len(buf):
            break
        t = i / SR
        env = math.sin(min(1.0, t / 0.32) * math.pi) * math.exp(-t * 4.5)
        freq = 180.0 + 1150.0 * (t / 0.36)
        whoosh = math.sin(2 * math.pi * freq * t) * env * 0.55
        thud = math.sin(2 * math.pi * (105 * math.exp(-t * 9) + 42) * t) * math.exp(-max(0, t - 0.20) * 18.0) * (0.65 if t > 0.20 else 0.0)
        buf[idx] += whoosh + thud


def add_stream_splash(buf: list[float], t0: float):
    # Amber tea stream splash + buoyant bubbles
    n = int(0.42 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        pop1 = math.sin(2 * math.pi * (340 + 540 * t) * t) * math.exp(-t * 16.0) * 0.55
        pop2 = math.sin(2 * math.pi * (500 + 720 * (t - 0.14)) * t) * math.exp(-max(0, t - 0.14) * 20.0) * (0.48 if t > 0.14 else 0.0)
        buf[idx] += pop1 + pop2


def add_tannin_lock(buf: list[float], t0: float):
    # Coil snap + heavy bass lock impact
    n = int(0.38 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        coil = math.sin(2 * math.pi * (920 - 420 * t) * t) * math.exp(-t * 14.0) * 0.45
        lock = math.sin(2 * math.pi * (115 * math.exp(-t * 10) + 38) * t) * math.exp(-t * 12.0) * 0.72
        buf[idx] += coil + lock


def add_citrus_shatter(buf: list[float], t0: float):
    # Vitamin C laser zap + crystalline shatter + vessel rush
    n = int(0.50 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        zap = math.sin(2 * math.pi * (1650 * math.exp(-t * 9.0) + 240) * t) * math.exp(-t * 11.0) * 0.55
        shatter = (math.sin(2 * math.pi * 1046.5 * t) + 0.65 * math.sin(2 * math.pi * 1568 * t)) * math.exp(-max(0, t - 0.10) * 9.5) * (0.42 if t > 0.10 else 0.0)
        buf[idx] += zap + shatter


def add_clock_ding(buf: list[float], t0: float):
    # Crisp 1-hour clock chime + bright pop
    n = int(0.45 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / SR
        tick = math.sin(2 * math.pi * 1320 * t) * math.exp(-t * 36.0) * 0.35
        ding = (math.sin(2 * math.pi * 1046.5 * t) + 0.55 * math.sin(2 * math.pi * 1567.98 * t)) * math.exp(-max(0, t - 0.12) * 8.0) * (0.58 if t > 0.12 else 0.0)
        buf[idx] += tick + ding


def main():
    tl = json.loads((ROOT / "src" / "timeline.json").read_text(encoding="utf-8"))
    dur = float(tl["total_duration"])
    beats = {b["id"]: b for b in tl["beats"]}
    total_samples = int(round(dur * SR))
    buf = [0.0] * total_samples

    t_b1 = 0.04
    t_whip = min(2.0, beats[1]["end"] * 0.38)
    t_b2 = beats[2]["start"] + 0.28
    t_b3 = beats[3]["start"] + 0.22
    t_b4 = beats[4]["start"] + 0.32
    t_b5 = beats[5]["start"] + 0.16

    add_kulhad_whip(buf, t_b1, t_whip)
    add_stream_splash(buf, t_b2)
    add_tannin_lock(buf, t_b3)
    add_citrus_shatter(buf, t_b4)
    add_clock_ding(buf, t_b5)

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

    print(
        f"Wrote {out_wav} ({dur:.2f}s) with Journey SFX hits at "
        f"{t_b1:.2f}s, {t_whip:.2f}s, {t_b2:.2f}s, {t_b3:.2f}s, {t_b4:.2f}s, {t_b5:.2f}s"
    )


if __name__ == "__main__":
    main()
