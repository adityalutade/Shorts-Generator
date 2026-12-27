"""Generate subtle cinematic 7-scene SFX track aligned dynamically to src/timeline.json:
- Scene transitions (soft sweeps)
- Character movements & particle interactions (polyphenol shimmer, villi absorption chime)
- Vitamin C entrance (golden harmonic lift)
- Clock ticking (clean 1Hz ticks during Scene 6)
- Gentle ending resolution chime
"""

import json
import math
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SR = 48000


def add_soft_whoosh(buf: list[float], t0: float, pitch_lo: float = 220.0, pitch_hi: float = 780.0, amp: float = 0.28):
    n = int(0.32 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = math.sin((t / 0.32) * math.pi) * math.exp(-t * 4.2)
            freq = pitch_lo + (pitch_hi - pitch_lo) * (t / 0.32)
            buf[idx] += math.sin(2 * math.pi * freq * t) * env * amp


def add_particle_shimmer(buf: list[float], t0: float):
    # Soft twinkling harmonic chimes for polyphenol/iron particle interaction
    freqs = (880.0, 1174.66, 1318.51, 1567.98)
    for k, f in enumerate(freqs):
        i0 = int((t0 + k * 0.14) * SR)
        n = int(0.28 * SR)
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * f * t) * math.exp(-t * 14.0) * 0.18


def add_vitamin_c_lift(buf: list[float], t0: float):
    # Bright golden entrance harmonic chord + sparkling chime
    notes = (523.25, 659.25, 783.99, 1046.50)
    n = int(0.75 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = min(1.0, t / 0.04) * math.exp(-t * 4.5)
            val = sum(math.sin(2 * math.pi * f * t) * (0.22 / (k * 0.4 + 1)) for k, f in enumerate(notes))
            buf[idx] += val * env


def add_clock_ticks(buf: list[float], t0: float, t1: float):
    # Clean crisp 1Hz mechanical clock ticks during Scene 6
    t_cur = t0 + 0.35
    tick_idx = 0
    while t_cur < t1 - 0.3:
        i0 = int(t_cur * SR)
        n = int(0.06 * SR)
        freq = 1650.0 if tick_idx % 2 == 0 else 1320.0
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * freq * t) * math.exp(-t * 68.0) * 0.36
        t_cur += 0.85
        tick_idx += 1


def add_gentle_resolution(buf: list[float], t0: float):
    # Warm concluding bell chime
    notes = (587.33, 880.0, 1174.66)
    n = int(0.65 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = math.exp(-t * 5.2)
            val = sum(math.sin(2 * math.pi * f * t) * 0.16 for f in notes)
            buf[idx] += val * env


def main():
    tl = json.loads((ROOT / "src" / "timeline.json").read_text(encoding="utf-8"))
    dur = float(tl["total_duration"])
    beats = {b["id"]: b for b in tl["beats"]}
    buf = [0.0] * int(round(dur * SR))

    # Scene 1: subtle opening motion + transition
    add_soft_whoosh(buf, 0.12, 220, 620, 0.24)
    # Scene 2: transition + polyphenol particle shimmer
    add_soft_whoosh(buf, beats[2]["start"], 260, 740, 0.26)
    add_particle_shimmer(buf, beats[2]["start"] + 1.1)
    # Scene 3: transition + food bowl pop
    add_soft_whoosh(buf, beats[3]["start"], 280, 760, 0.24)
    add_particle_shimmer(buf, beats[3]["start"] + 0.5)
    # Scene 4: transition into duodenum + villi cellular sparkle
    add_soft_whoosh(buf, beats[4]["start"], 240, 680, 0.24)
    add_particle_shimmer(buf, beats[4]["start"] + 1.2)
    # Scene 5: Vitamin C golden entrance + Fe3+ -> Fe2+ shimmer
    add_vitamin_c_lift(buf, beats[5]["start"] + 0.08)
    add_particle_shimmer(buf, beats[5]["start"] + 1.4)
    # Scene 6: transition + crisp clock ticking
    add_soft_whoosh(buf, beats[6]["start"], 260, 640, 0.22)
    add_clock_ticks(buf, beats[6]["start"], beats[6]["end"])
    # Scene 7: warm ending resolution chime
    add_gentle_resolution(buf, beats[7]["start"] + 0.10)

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

    print(f"Wrote {out_wav} ({dur:.2f}s) aligned to all 7 scenes.")


if __name__ == "__main__":
    main()
