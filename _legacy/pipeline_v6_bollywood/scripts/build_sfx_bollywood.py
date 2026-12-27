"""Generate every scripted SFX cue from ep01_chai_vs_iron_script.json aligned to timeline.json:
- scene_01: slurp, whip_whoosh, brass_sting
- scene_02: boing, rope_snap
- transition_02_03: zoom_whoosh, conveyor_hum (J-cut starting 0.3s before Scene 3)
- scene_03: record_scratch, awkward_chime
- scene_04: bollywood_dhol, citrus_zap
- scene_05: victory_ding, comedy_rimshot
"""

import json
import math
import random
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SR = 48000


def add_slurp(buf: list[float], t0: float):
    rng = random.Random(101)
    n = int(0.28 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = math.sin((t / 0.28) * math.pi) * 0.40
            val = (rng.uniform(-1, 1) * 0.35 + math.sin(2 * math.pi * (420 + 680 * (t / 0.28)) * t) * 0.5) * env
            buf[idx] += val


def add_whip_whoosh(buf: list[float], t0: float, dur: float = 0.32):
    n = int(dur * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = math.sin((t / dur) * math.pi) * math.exp(-t * 3.8)
            freq = 190.0 + 1120.0 * (t / dur)
            buf[idx] += math.sin(2 * math.pi * freq * t) * env * 0.42


def add_brass_sting(buf: list[float], t0: float):
    n = int(0.36 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = min(1.0, t / 0.02) * math.exp(-t * 7.5)
            val = (math.sin(2 * math.pi * 293.66 * t) + 0.7 * math.sin(2 * math.pi * 440.0 * t) + 0.5 * math.sin(2 * math.pi * 587.33 * t)) * 0.24
            buf[idx] += val * env


def add_boing(buf: list[float], t0: float):
    n = int(0.42 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            freq = 140.0 + 360.0 * math.sin(min(1.0, t * 6.5) * math.pi * 0.5) + 52.0 * math.sin(t * 48.0)
            buf[idx] += math.sin(2 * math.pi * freq * t) * math.exp(-t * 7.0) * 0.55


def add_rope_snap(buf: list[float], t0: float):
    n = int(0.18 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            buf[idx] += math.sin(2 * math.pi * (1100.0 - 500.0 * t) * t) * math.exp(-t * 28.0) * 0.55


def add_conveyor_hum(buf: list[float], t0: float, dur: float = 1.6):
    # Subtle rhythmic mechanical conveyor hum (J-cut into Scene 3)
    n = int(dur * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = math.sin(min(1.0, t / 0.25) * math.pi * 0.5) * math.exp(-max(0.0, t - dur + 0.35) * 4.0)
            hum = (math.sin(2 * math.pi * 110.0 * t) * 0.14 + math.sin(2 * math.pi * 220.0 * t) * 0.08) * (0.7 + 0.3 * math.sin(t * 18.0))
            buf[idx] += hum * env


def add_record_scratch(buf: list[float], t0: float):
    n = int(0.24 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            freq = 920.0 + 540.0 * math.sin(t * 92.0)
            buf[idx] += math.sin(2 * math.pi * freq * t) * math.exp(-t * 14.0) * 0.42


def add_awkward_chime(buf: list[float], t0: float):
    for k, f in enumerate((740.0, 698.46)):
        i0 = int((t0 + k * 0.16) * SR)
        n = int(0.26 * SR)
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * f * t) * math.exp(-t * 12.0) * 0.26


def add_bollywood_dhol(buf: list[float], t0: float):
    # Energetic dhol double-hit + bass boom for Vitamin C 3-point landing
    for k, amp in enumerate((0.68, 0.52, 0.78)):
        i0 = int((t0 + k * 0.14) * SR)
        n = int(0.28 * SR)
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                freq = 135.0 * math.exp(-t * 11.0) + 48.0
                buf[idx] += math.sin(2 * math.pi * freq * t) * math.exp(-t * 10.5) * amp


def add_citrus_zap(buf: list[float], t0: float):
    n = int(0.45 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            zap = math.sin(2 * math.pi * (1700.0 * math.exp(-t * 8.5) + 260.0) * t) * math.exp(-t * 10.5) * 0.45
            spark = (math.sin(2 * math.pi * 1046.5 * t) + 0.6 * math.sin(2 * math.pi * 1568.0 * t)) * math.exp(-max(0.0, t - 0.08) * 8.5) * (0.30 if t > 0.08 else 0.0)
            buf[idx] += zap + spark


def add_victory_ding(buf: list[float], t0: float):
    for k, f in enumerate((523.25, 659.25, 783.99, 1046.50)):
        i0 = int((t0 + k * 0.07) * SR)
        n = int(0.45 * SR)
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * f * t) * math.exp(-t * 7.0) * 0.22


def add_comedy_rimshot(buf: list[float], t0: float):
    # Ba-dum-tss!
    rng = random.Random(999)
    for k, f in enumerate((190.0, 165.0)):
        i0 = int((t0 + k * 0.14) * SR)
        n = int(0.11 * SR)
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * f * t) * math.exp(-t * 24.0) * 0.45
    i0 = int((t0 + 0.30) * SR)
    n = int(0.32 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            buf[idx] += rng.uniform(-1, 1) * math.exp(-t * 12.0) * 0.28


def main():
    tl = json.loads((ROOT / "src" / "timeline.json").read_text(encoding="utf-8"))
    dur = float(tl["total_duration"])
    beats = {b["scene_id"]: b for b in tl["beats"]}
    buf = [0.0] * int(round(dur * SR))

    s1 = beats["scene_01"]
    add_slurp(buf, 0.08)
    add_whip_whoosh(buf, 0.45, 0.34)
    add_brass_sting(buf, s1["start"] + 0.90)

    s2 = beats["scene_02"]
    add_rope_snap(buf, s2["start"] + 0.35)
    add_boing(buf, s2["start"] + 0.55)

    tr = beats["transition_02_03"]
    add_whip_whoosh(buf, tr["start"] + 0.02, 0.55)
    add_conveyor_hum(buf, tr["end"] - 0.30, 1.8)  # J-cut starting 0.3s before Scene 3

    s3 = beats["scene_03"]
    add_record_scratch(buf, s3["start"] + 0.15)
    add_awkward_chime(buf, s3["start"] + 2.2)

    s4 = beats["scene_04"]
    add_bollywood_dhol(buf, s4["start"] + 0.05)
    add_citrus_zap(buf, s4["start"] + 1.15)

    s5 = beats["scene_05"]
    add_victory_ding(buf, s5["start"] + 0.15)
    add_comedy_rimshot(buf, s5["end"] - 0.85)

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
    print(f"Wrote {out_wav} ({dur:.2f}s) with all 13 scripted Bollywood SFX cues.")


if __name__ == "__main__":
    main()
