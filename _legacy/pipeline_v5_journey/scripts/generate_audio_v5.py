"""Version 5 Journey Audio & Lip-Sync Pipeline.

Supports two modes:
  1. Zero-API-key mode: `--audio-dir <dir>` copies/imports pre-generated WAV clips
     (`line_00_chai.wav` .. `line_17_chai.wav`), runs Rhubarb phonetic lip sync
     (`--extendedShapes GHX`), normalizes VO to -14 LUFS, and builds timeline.json.
  2. Synthesis mode (no `--audio-dir`): calls Gemini TTS (GEMINI_API_KEY) with
     ElevenLabs / Sarvam AI fallbacks, trims dead air at -50 dB + 0.03s pad, then
     runs Rhubarb and builds timeline.json.
"""

import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RHUBARB = Path(
    os.environ.get("RHUBARB_BIN")
    or shutil.which("rhubarb")
    or (Path.home() / ".local" / "bin" / "rhubarb")
)
sys.path.insert(0, str(ROOT / "scripts"))
from script_config_v5 import CHARACTERS, FPS, HIGHLIGHTS, SEGMENTS


def load_dotenv(env_path: Path):
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def pick_provider() -> str:
    if os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY"):
        return "gemini"
    if os.environ.get("ELEVENLABS_API_KEY"):
        return "elevenlabs"
    if os.environ.get("SARVAM_API_KEY"):
        return "sarvam"
    raise RuntimeError(
        "No Acting TTS API key found and --audio-dir was not provided.\n"
        "Pass --audio-dir ../audio/clips for zero-API-key mode, or set GEMINI_API_KEY."
    )


def write_pcm_wav(pcm_bytes: bytes, out_wav: Path, sample_rate: int = 24000):
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)


def synth_gemini_tts(seg: dict, ch: dict, out_wav: Path):
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    primary = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")
    models = list(dict.fromkeys([
        primary,
        "gemini-3.1-flash-tts-preview",
        "gemini-3.8-flash-lite-tts",
        "gemini-3.8-flash-tts",
        "gemini-2.5-pro-preview-tts",
    ]))

    prompt = (
        "Speak ONLY the transcript line below in natural Hinglish/Hindi. "
        "Do NOT read these directions aloud.\n\n"
        f"# AUDIO PROFILE\n"
        f"Character: {ch['name']}\n"
        f"Acting Style: {ch['acting_prompt']}\n"
        f"Line Direction: {seg['direction']}\n\n"
        f"# TRANSCRIPT\n{seg['tts_text']}"
    )

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "temperature": 1.0,
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": ch["gemini_voice"],
                    }
                }
            },
        },
    }

    import time
    last_err = None
    for model in models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        for attempt in range(2):
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=60) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                parts = data["candidates"][0]["content"].get("parts", [])
                audio_part = next((p for p in parts if "inlineData" in p), None)
                if not audio_part:
                    raise RuntimeError(f"No inlineData audio in response from {model}")
                part = audio_part["inlineData"]
                mime = part.get("mimeType", "")
                raw = base64.b64decode(part["data"])
                m = re.search(r"rate=(\d+)", mime)
                sr = int(m.group(1)) if m else 24000
                if "wav" in mime.lower():
                    out_wav.write_bytes(raw)
                else:
                    write_pcm_wav(raw, out_wav, sample_rate=sr)
                print(f"    -> ok via {model}")
                time.sleep(0.55)
                return
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", errors="replace")[:260]
                last_err = RuntimeError(f"{model} HTTP {e.code}: {body}")
                if e.code == 429:
                    print(f"    -> {model} hit 429, switching fallback model...")
                    break
                time.sleep(2.0 * (attempt + 1))
            except Exception as e:
                last_err = e
                time.sleep(1.5)
    raise last_err


def synth_elevenlabs(seg: dict, ch: dict, out_wav: Path):
    api_key = os.environ["ELEVENLABS_API_KEY"]
    voice_env = f"ELEVENLABS_{seg['char'].upper()}_VOICE"
    voice_id = os.environ.get(voice_env, ch["elevenlabs_voice_id"])
    model_id = os.environ.get("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2")
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128"
    payload = {
        "text": seg["tts_text"],
        "model_id": model_id,
        "voice_settings": {"stability": 0.32, "similarity_boost": 0.78, "style": 0.75, "use_speaker_boost": True},
    }
    tmp_mp3 = out_wav.with_suffix(".mp3")
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "xi-api-key": api_key},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        tmp_mp3.write_bytes(resp.read())
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(tmp_mp3), "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    tmp_mp3.unlink(missing_ok=True)


def synth_sarvam(seg: dict, ch: dict, out_wav: Path):
    api_key = os.environ["SARVAM_API_KEY"]
    url = "https://api.sarvam.ai/text-to-speech"
    payload = {
        "inputs": [seg["tts_text"]],
        "target_language_code": "hi-IN",
        "speaker": ch["sarvam_speaker"],
        "model": "bulbul:v2",
        "pace": 1.15 if seg["char"] == "iron" else 1.08,
        "enable_preprocessing": True,
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "api-subscription-key": api_key},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    out_wav.write_bytes(base64.b64decode(data["audios"][0]))


def get_dur(p: Path) -> float:
    return float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(p)],
            text=True,
        ).strip()
    )


def trim_silence(raw_wav: Path, out_wav: Path) -> float:
    af = (
        "silenceremove=start_periods=1:start_duration=0.01:start_threshold=-50dB,"
        "areverse,"
        "silenceremove=start_periods=1:start_duration=0.01:start_threshold=-50dB,"
        "areverse,"
        "apad=pad_dur=0.03"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(raw_wav), "-af", af,
         "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    return get_dur(out_wav)


def normalize_clip(src_audio: Path, out_wav: Path) -> float:
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(src_audio), "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    return get_dur(out_wav)


def run_rhubarb(in_wav: Path, out_json: Path) -> list[dict]:
    if not RHUBARB.exists():
        raise FileNotFoundError(f"Rhubarb binary not found at {RHUBARB}")
    subprocess.run(
        [str(RHUBARB), "-r", "phonetic", "-f", "json", "--extendedShapes", "GHX",
         "-o", str(out_json), str(in_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    return json.loads(out_json.read_text(encoding="utf-8")).get("mouthCues", [])


def find_audio_in_dir(audio_dir: Path, idx: int, char_id: str) -> Path:
    exact = audio_dir / f"line_{idx:02d}_{char_id}.wav"
    if exact.exists():
        return exact
    matches = sorted(audio_dir.glob(f"line_{idx:02d}_*"))
    if matches:
        return matches[0]
    raise FileNotFoundError(f"Missing clip for index {idx} ({char_id}) in {audio_dir}")


def clean_key(w: str) -> str:
    return re.sub(r"[^a-z0-9%-]+", "", w.lower().replace("’", "'"))


def map_words(caption_text: str, st: float, en: float, char_id: str):
    toks = caption_text.split()
    wts = [max(2, len(re.sub(r"[^a-zA-Z0-9]", "", t))) for t in toks]
    tot = max(1, sum(wts))
    cur = st
    out = []
    for t, w in zip(toks, wts):
        wd = (en - st) * (w / tot)
        out.append({"text": t, "char": char_id, "start": round(cur, 4), "end": round(cur + wd, 4)})
        cur += wd
    return out


def chunk_caps(words: list[dict], max_w: int = 3):
    chunks, cur = [], []

    def flush():
        if not cur:
            return
        styled = []
        for w in cur:
            ck = clean_key(w["text"])
            col = HIGHLIGHTS.get(ck)
            if not col and "-" in ck:
                for p in ck.split("-"):
                    if p in HIGHLIGHTS:
                        col = HIGHLIGHTS[p]
                        break
            styled.append({"text": w["text"], "start": w["start"], "end": w["end"], "color": col})
        chunks.append({"char": cur[0]["char"], "start": cur[0]["start"], "end": cur[-1]["end"], "words": styled})
        cur.clear()

    for w in words:
        if cur and (w["char"] != cur[-1]["char"] or w["start"] - cur[-1]["end"] > 0.25):
            flush()
        cur.append(w)
        if len(cur) >= max_w or w["text"].endswith((".", "?", "!", "…")):
            flush()
    flush()
    for i in range(len(chunks) - 1):
        chunks[i]["end"] = round(min(chunks[i]["end"] + 0.12, chunks[i + 1]["start"] - 0.015), 4)
    return chunks


def main():
    parser = argparse.ArgumentParser(description="Build Journey Short v5 VO track, Rhubarb cues, and timeline.json")
    parser.add_argument("--audio-dir", type=Path, default=None, help="Directory of pre-recorded line_XX_<char>.wav clips (zero API keys)")
    parser.add_argument("--trim", action="store_true", help="Apply -50 dB silence trimming when importing from --audio-dir")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    load_dotenv(ROOT.parent / ".env")

    if args.audio_dir is not None:
        audio_dir = args.audio_dir.resolve()
        if not audio_dir.is_dir():
            raise NotADirectoryError(f"--audio-dir does not exist: {audio_dir}")
        provider = f"audio-dir:{audio_dir.name}"
        print(f"Using zero-API-key audio directory: {audio_dir}")
    else:
        provider = pick_provider()
        print(f"Using Acting TTS provider: {provider.upper()}")

    cdir = ROOT / "audio" / "clips"
    ldir = ROOT / "audio" / "lipsync"
    cdir.mkdir(parents=True, exist_ok=True)
    ldir.mkdir(parents=True, exist_ok=True)

    vo_segs, all_words, beat_ranges = [], [], {}
    rhubarb_cues = {"chai": [], "iron": [], "nimbu": [], "rbc": []}
    cursor = 0.0

    for idx, seg in enumerate(SEGMENTS):
        ch = CHARACTERS[seg["char"]]
        lid = f"line_{idx:02d}_{seg['char']}"
        raw_wav = cdir / f"{lid}_raw.wav"
        wav = cdir / f"{lid}.wav"
        lj = ldir / f"{lid}_lipsync.json"

        if args.audio_dir is not None:
            src_clip = find_audio_in_dir(audio_dir, idx, seg["char"])
            if args.trim:
                dur = trim_silence(src_clip, wav)
            else:
                dur = normalize_clip(src_clip, wav)
            print(f"[{lid}] imported {src_clip.name} ({dur:.2f}s)")
        elif wav.exists() and wav.stat().st_size > 2000:
            dur = get_dur(wav)
            print(f"[{lid}] cached ({dur:.2f}s)")
        else:
            print(f"[{lid}] acting='{ch['acting_prompt']}'")
            if provider == "gemini":
                synth_gemini_tts(seg, ch, raw_wav)
            elif provider == "elevenlabs":
                synth_elevenlabs(seg, ch, raw_wav)
            else:
                synth_sarvam(seg, ch, raw_wav)
            dur = trim_silence(raw_wav, wav)
            raw_wav.unlink(missing_ok=True)

        cursor += seg["gap"]
        st = cursor
        en = st + dur
        bid = seg["beat"]
        if bid not in beat_ranges:
            beat_ranges[bid] = [max(0.0, st - seg["gap"]), en]
        else:
            beat_ranges[bid][1] = en

        cues = run_rhubarb(wav, lj)
        for c in cues:
            cs = round(st + float(c["start"]), 4)
            ce = round(min(en, st + float(c["end"])), 4)
            if ce > cs:
                rhubarb_cues[seg["char"]].append({"start": cs, "end": ce, "value": c["value"]})

        all_words.extend(map_words(seg["caption_text"], st, en, seg["char"]))
        vo_segs.append({
            "idx": idx,
            "line_id": lid,
            "beat": bid,
            "char": seg["char"],
            "wav": str(wav.relative_to(ROOT)),
            "start": round(st, 4),
            "end": round(en, 4),
            "duration": round(dur, 4),
            "caption_text": seg["caption_text"],
        })
        cursor = en

    total_dur = round(cursor + 0.70, 2)
    total_frames = int(round(total_dur * FPS))
    beats = [
        {"id": bid, "start": round(0.0 if bid == 1 else beat_ranges[bid][0], 4),
         "end": round(total_dur if bid == 5 else beat_ranges[bid + 1][0], 4)}
        for bid in (1, 2, 3, 4, 5)
    ]

    inputs = ["-f", "lavfi", "-t", str(total_dur), "-i", "anullsrc=r=48000:cl=mono"]
    filters = ["[0:a]volume=0[base]"]
    labels = ["[base]"]
    for i, s in enumerate(vo_segs):
        inputs.extend(["-i", str(ROOT / s["wav"])])
        d_ms = int(round(s["start"] * 1000))
        filters.append(f"[{i+1}:a]aresample=48000,adelay={d_ms}|{d_ms}[v{i}]")
        labels.append(f"[v{i}]")
    filters.append(
        f"{''.join(labels)}amix=inputs={len(labels)}:duration=first:normalize=0,"
        "acompressor=threshold=-20dB:ratio=3:attack=5:release=60,"
        "loudnorm=I=-14:TP=-1.5:LRA=8[outa]"
    )
    voice_out = ROOT / "public" / "voice_track.wav"
    subprocess.run(
        ["ffmpeg", "-y", *inputs, "-filter_complex", ";".join(filters),
         "-map", "[outa]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(voice_out)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )

    for cid in ("chai", "iron", "nimbu", "rbc"):
        (ROOT / "src" / f"rhubarb_{cid}.json").write_text(
            json.dumps({"metadata": {"provider": provider, "character": cid}, "mouthCues": rhubarb_cues[cid]}, indent=2),
            encoding="utf-8",
        )

    tl = {
        "version": 5,
        "provider": provider,
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "total_duration": total_dur,
        "total_frames": total_frames,
        "characters": CHARACTERS,
        "beats": beats,
        "vo_segments": vo_segs,
        "speaker_windows": [{"char": s["char"], "start": s["start"], "end": s["end"], "beat": s["beat"]} for s in vo_segs],
        "captions": chunk_caps(all_words, max_w=3),
    }
    (ROOT / "src" / "timeline.json").write_text(json.dumps(tl, indent=2), encoding="utf-8")
    print(f"DONE v5 Audio ({provider}) -> {voice_out} ({total_dur:.2f}s, {total_frames} frames)")


if __name__ == "__main__":
    main()
