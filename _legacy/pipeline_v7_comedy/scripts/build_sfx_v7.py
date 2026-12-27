"""Generate Bollywood + Tom & Jerry + Indian Meme SFX track aligned to v7 timeline.json."""

import json
import math
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SR = 48000


def add_boing_bump(buf: list[float], t0: float):
    # Tom & Jerry playful boing + comic bump
    n = int(0.32 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            freq = 160.0 + 380.0 * math.sin(min(1.0, t * 8.0) * math.pi * 0.5) + 45.0 * math.sin(t * 55.0)
            env = math.exp(-t * 9.5)
            buf[idx] += math.sin(2 * math.pi * freq * t) * env * 0.52


def add_record_scratch(buf: list[float], t0: float):
    # Meme record scratch on shocked freeze
    n = int(0.24 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            freq = 950.0 + 520.0 * math.sin(t * 88.0)
            buf[idx] += math.sin(2 * math.pi * freq * t) * math.exp(-t * 14.0) * 0.36


def add_whoosh(buf: list[float], t0: float, lo: float = 240.0, hi: float = 920.0):
    n = int(0.28 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            env = math.sin((t / 0.28) * math.pi) * math.exp(-t * 4.8)
            freq = lo + (hi - lo) * (t / 0.28)
            buf[idx] += math.sin(2 * math.pi * freq * t) * env * 0.32


def add_sparkle_pop(buf: list[float], t0: float):
    freqs = (880.0, 1174.66, 1567.98)
    for k, f in enumerate(freqs):
        i0 = int((t0 + k * 0.10) * SR)
        n = int(0.24 * SR)
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * f * t) * math.exp(-t * 15.0) * 0.24


def add_superhero_landing(buf: list[float], t0: float):
    # Dramatic Bollywood superhero boom + bright golden chord
    n = int(0.65 * SR)
    i0 = int(t0 * SR)
    for i in range(n):
        idx = i0 + i
        if 0 <= idx < len(buf):
            t = i / SR
            boom = math.sin(2 * math.pi * (120.0 * math.exp(-t * 10.0) + 42.0) * t) * math.exp(-t * 11.0) * 0.65
            chord = (math.sin(2 * math.pi * 523.25 * t) + 0.6 * math.sin(2 * math.pi * 783.99 * t) + 0.5 * math.sin(2 * math.pi * 1046.5 * t)) * math.exp(-max(0.0, t - 0.05) * 6.0) * 0.28
            buf[idx] += boom + chord


def add_clock_ticks(buf: list[float], t0: float, t1: float):
    t_cur = t0 + 0.25
    k = 0
    while t_cur < t1 - 0.25:
        i0 = int(t_cur * SR)
        n = int(0.055 * SR)
        freq = 1620.0 if k % 2 == 0 else 1280.0
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * freq * t) * math.exp(-t * 68.0) * 0.42
        t_cur += 0.72
        k += 1


def add_finale_sting(buf: list[float], t0: float):
    notes = (523.25, 659.25, 783.99, 1046.5)
    for k, f in enumerate(notes):
        i0 = int((t0 + k * 0.06) * SR)
        n = int(0.50 * SR)
        for i in range(n):
            idx = i0 + i
            if 0 <= idx < len(buf):
                t = i / SR
                buf[idx] += math.sin(2 * math.pi * f * t) * math.exp(-t * 6.5) * 0.20


def main():
    tl = json.loads((ROOT / "src" / "timeline.json").read_text(encoding="utf-8"))
    dur = float(tl["total_duration"])
    beats = {b["id"]: b for b in tl["beats"]}
    buf = [0.0] * int(round(dur * SR))

    # Scene 1: Chai swagger whoosh + bump Iron + record scratch
    add_whoosh(buf, 0.05, 220, 860)
    add_boing_bump(buf, 1.35)
    add_record_scratch(buf, beats[1]["end"] - 1.45)

    # Scene 2: Villain snap + polyphenol shimmer + RBC pop
    add_whoosh(buf, beats[2]["start"], 280, 920)
    add_sparkle_pop(buf, beats[2]["start"] + 0.8)
    add_boing_bump(buf, beats[2]["end"] - 1.4)

    # Scene 3: Culinary thali pop + Iron tantrum
    add_whoosh(buf, beats[3]["start"], 250, 780)
    add_sparkle_pop(buf, beats[3]["start"] + 0.6)

    # Scene 4: Small intestine transition + happy RBC chime
    add_whoosh(buf, beats[4]["start"], 240, 720)
    add_sparkle_pop(buf, beats[4]["start"] + 0.9)

    # Scene 5: Vitamin C dramatic superhero landing + Chai shock scratch
    add_superhero_landing(buf, beats[5]["start"] + 0.05)
    add_record_scratch(buf, beats[5]["end"] - 1.25)

    # Scene 6: Clock stand-off ticks
    add_whoosh(buf, beats[6]["start"], 260, 680)
    add_clock_ticks(buf, beats[6]["start"], beats[6]["end"])

    # Scene 7: Buddy punchline sting
    add_boing_bump(buf, beats[7]["start"] + 0.1)
    add_finale_sting(buf, beats[7]["end"] - 1.2)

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

    print(f"Wrote {out_wav} ({dur:.2f}s) with comedy SFX.")


if __name__ == "__main__":
    main()
