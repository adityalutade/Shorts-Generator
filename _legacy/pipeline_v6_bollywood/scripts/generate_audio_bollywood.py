"""Version 6 Bollywood Comedy Audio & Lip-Sync Pipeline.

Reads characters/bible_v6.json (locked voice_lock profiles) and script/ep01_chai_vs_iron_script.json.
Supports --audio-dir (zero API keys) and Gemini TTS synthesis with duration guards,
Rhubarb phonetic lip sync (--extendedShapes GHX), and -14 LUFS voice_track.wav mastering.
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
FPS = 30
RHUBARB = Path(
    os.environ.get("RHUBARB_BIN")
    or shutil.which("rhubarb")
    or (Path.home() / ".local" / "bin" / "rhubarb")
)

HIGHLIGHTS = {
    "apun": "#FFD43B", "fika": "#FFD43B", "lunch": "#FFD43B",
    "drama": "#FFD43B", "kaam": "#FFD43B", "metal": "#FFD43B", "dabbe": "#FFD43B",
    "chai": "#FFD43B", "blood": "#FFD43B", "slow": "#FFD43B", "problem": "#FFD43B", "tu": "#FFD43B",
    "hero": "#FFD43B", "vitamin": "#FFD43B", "c": "#FFD43B", "boss": "#FFD43B", "cheating": "#FFD43B",
    "timing": "#FFD43B", "sudharni": "#FFD43B", "ek": "#FFD43B", "ghante": "#FFD43B", "share": "#FFD43B",
}


def parse_range(tr: str) -> tuple[float, float]:
    # e.g. "0:05–0:14" or "0:14-0:15"
    parts = re.split(r"[–-]", tr.strip())
    def to_sec(s: str) -> float:
        m, sec = s.strip().split(":")
        return int(m) * 60 + float(sec)
    return to_sec(parts[0]), to_sec(parts[1])


def load_dotenv(env_path: Path):
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def write_pcm_wav(pcm_bytes: bytes, out_wav: Path, sample_rate: int = 24000):
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)


def get_dur(p: Path) -> float:
    return float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(p)],
            text=True,
        ).strip()
    )


def synth_gemini_tts(line: dict, ch_spec: dict, out_wav: Path):
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY missing (or pass --audio-dir for zero-API-key mode).")

    vl = ch_spec["voice_lock"]
    models = list(dict.fromkeys([
        "gemini-3.1-flash-tts-preview",
        vl["gemini_model"],
        "gemini-2.5-pro-preview-tts",
    ]))

    prompt = (
        "Act out ONLY the transcript line below in expressive Indian Hinglish Bollywood comedy style. "
        "Keep a crisp, punchy YouTube Shorts delivery with zero extra pauses. "
        "Do NOT read directions aloud.\n\n"
        f"# CHARACTER PROFILE\n"
        f"Character: {ch_spec['ui']['name']} ({ch_spec['role']})\n"
        f"Acting Style: {vl['acting_prompt']}\n"
        f"Emotion: {line.get('emotion', 'expressive')}\n\n"
        f"# TRANSCRIPT\n{line['tts_text']}"
    )

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "temperature": float(vl.get("temperature", 0.95)),
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": vl["gemini_voice"],
                    }
                }
            },
        },
    }

    import time
    word_count = max(2, len(line["caption_text"].split()))
    max_sane_dur = max(4.5, word_count * 0.60)
    last_err = None
    for model in models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        for attempt in range(3):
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
                    raise RuntimeError(f"No inlineData audio from {model}")
                part = audio_part["inlineData"]
                mime = part.get("mimeType", "")
                raw = base64.b64decode(part["data"])
                m = re.search(r"rate=(\d+)", mime)
                sr = int(m.group(1)) if m else 24000
                if "wav" in mime.lower():
                    out_wav.write_bytes(raw)
                else:
                    write_pcm_wav(raw, out_wav, sample_rate=sr)
                dur = get_dur(out_wav)
                if dur > max_sane_dur * 1.35:
                    raise RuntimeError(f"{model} hallucinated abnormal duration {dur:.2f}s (max {max_sane_dur:.1f}s)")
                print(f"    -> ok via {model} ({dur:.2f}s)", flush=True)
                time.sleep(2.5)
                return
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", errors="replace")
                last_err = RuntimeError(f"{model} HTTP {e.code}: {body[:260]}")
                if e.code == 429:
                    if "limit: 0" in body or "PerDay" in body:
                        print(f"    -> {model} daily quota exhausted, trying next model...", flush=True)
                        break
                    m_delay = re.search(r"retryDelay[\"': ]+(\d+)", body) or re.search(r"retry in (\d+)", body, re.I)
                    wait = min(65.0, float(m_delay.group(1)) + 2.0) if m_delay else 22.0 * (attempt + 1)
                    print(f"    -> {model} hit 429 RPM, waiting {wait:.0f}s...", flush=True)
                    time.sleep(wait)
                    continue
                time.sleep(2.0 * (attempt + 1))
            except Exception as e:
                last_err = e
                time.sleep(1.5)
    raise last_err


EDGE_VOICE_MAP = {
    "chai": ("hi-IN-MadhurNeural", "-6Hz", "+8%"),
    "iron": ("en-IN-PrabhatNeural", "+3Hz", "+10%"),
    "vitamin_c": ("hi-IN-SwaraNeural", "+4Hz", "+10%"),
    "rbc": ("en-IN-NeerjaNeural", "+5Hz", "+4%"),
}


def synth_edge_tts(char_id: str, line: dict, out_wav: Path):
    import time
    voice, pitch, rate = EDGE_VOICE_MAP.get(char_id, ("en-IN-PrabhatNeural", "+0Hz", "+6%"))
    mp3_tmp = out_wav.with_suffix(".edge.mp3")
    last_err = None
    for attempt in range(3):
        try:
            subprocess.run(
                [
                    "edge-tts",
                    "--voice", voice,
                    f"--pitch={pitch}",
                    f"--rate={rate}",
                    "--text", line["caption_text"],
                    "--write-media", str(mp3_tmp),
                ],
                stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, check=True, timeout=25,
            )
            break
        except Exception as e:
            last_err = e
            time.sleep(1.5 * (attempt + 1))
    else:
        raise last_err
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(mp3_tmp), "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    mp3_tmp.unlink(missing_ok=True)
    dur = get_dur(out_wav)
    print(f"    -> ok via edge-tts fallback ({voice}, {dur:.2f}s)", flush=True)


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


def scale_tempo(wav: Path, factor: float) -> float:
    if factor <= 1.01:
        return get_dur(wav)
    tmp = wav.with_suffix(".tempo.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(wav), "-af", f"atempo={min(1.22, factor):.4f}",
         "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(tmp)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    tmp.replace(wav)
    return get_dur(wav)


def run_rhubarb(in_wav: Path, out_json: Path) -> list[dict]:
    if not RHUBARB.exists():
        raise FileNotFoundError(f"Rhubarb binary not found at {RHUBARB}")
    subprocess.run(
        [str(RHUBARB), "-r", "phonetic", "-f", "json", "--extendedShapes", "GHX",
         "-o", str(out_json), str(in_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    return json.loads(out_json.read_text(encoding="utf-8")).get("mouthCues", [])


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


def chunk_caps(words: list[dict], max_w: int = 4):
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
    parser = argparse.ArgumentParser(description="Build v6 Bollywood Audio & Lip-Sync timeline")
    parser.add_argument("--audio-dir", type=Path, default=None, help="Zero-API-key pre-recorded clip dir")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    load_dotenv(ROOT.parent / ".env")

    bible = json.loads((ROOT / "characters" / "bible_v6.json").read_text(encoding="utf-8"))
    script = json.loads((ROOT / "script" / "ep01_chai_vs_iron_script.json").read_text(encoding="utf-8"))
    chars_spec = bible["characters"]

    provider = f"audio-dir:{args.audio_dir.name}" if args.audio_dir else "gemini"

    cdir = ROOT / "audio" / "clips"
    ldir = ROOT / "audio" / "lipsync"
    cdir.mkdir(parents=True, exist_ok=True)
    ldir.mkdir(parents=True, exist_ok=True)

    vo_segs, all_words, beats = [], [], []
    rhubarb_cues = {"chai": [], "iron": [], "vitamin_c": [], "rbc": []}
    cursor = 0.0
    line_idx = 0

    for sc in script["scenes"]:
        sid = sc["scene_id"]
        t0_target, t1_target = parse_range(sc["time_range"])
        scene_start = max(cursor, t0_target)
        # Transition scene has 0 dialogue
        dialogue = sc.get("dialogue", [])

        if not dialogue:
            scene_end = round(max(scene_start + (t1_target - t0_target), t1_target), 4)
            beats.append({
                "scene_id": sid,
                "title": sc["title"],
                "start": round(scene_start, 4),
                "end": scene_end,
                "on_screen_text": sc.get("on_screen_text", ""),
                "sfx": sc.get("sfx", []),
            })
            cursor = scene_end
            continue

        # Leave small intro visual beat in Scene 1 (for kulhad macro -> whip-pan)
        intro_pad = 0.55 if sid == "scene_01" else 0.16
        budget = max(2.2, (t1_target - scene_start) - intro_pad - 0.15)
        scene_clips = []
        raw_sum = 0.0

        for line in dialogue:
            spk = line["speaker"]
            ch_spec = chars_spec[spk]
            lid = f"line_{line_idx:02d}_{sid}_{spk}"
            raw_wav = cdir / f"{lid}_raw.wav"
            wav = cdir / f"{lid}.wav"

            if args.audio_dir is not None:
                src = args.audio_dir / f"{lid}.wav"
                if not src.exists():
                    raise FileNotFoundError(f"Missing {src}")
                shutil.copyfile(src, wav)
                dur = get_dur(wav)
            elif wav.exists() and wav.stat().st_size > 2000:
                dur = get_dur(wav)
                print(f"[{lid}] cached ({dur:.2f}s)")
            else:
                print(f"[{lid}] voice={ch_spec['voice_lock']['gemini_voice']} emotion={line.get('emotion')}", flush=True)
                try:
                    synth_gemini_tts(line, ch_spec, raw_wav)
                except Exception as exc:
                    print(f"    -> Gemini TTS unavailable ({str(exc)[:110]}), using edge-tts preview fallback...", flush=True)
                    synth_edge_tts(spk, line, raw_wav)
                    if "edge-fallback" not in provider:
                        provider = f"{provider}+edge-fallback"
                dur = trim_silence(raw_wav, wav)
                raw_wav.unlink(missing_ok=True)

            scene_clips.append((line_idx, lid, line, wav, dur))
            raw_sum += dur + 0.14
            line_idx += 1

        if raw_sum > budget:
            ratio = raw_sum / budget
            for i, item in enumerate(scene_clips):
                idx_i, lid, line, wav, dur = item
                scene_clips[i] = (idx_i, lid, line, wav, scale_tempo(wav, ratio))

        sc_cursor = scene_start + intro_pad
        for idx_i, lid, line, wav, dur in scene_clips:
            st = round(sc_cursor, 4)
            en = round(st + dur, 4)
            lj = ldir / f"{lid}_lipsync.json"
            cues = run_rhubarb(wav, lj)
            for c in cues:
                cs = round(st + float(c["start"]), 4)
                ce = round(min(en, st + float(c["end"])), 4)
                if ce > cs:
                    rhubarb_cues[line["speaker"]].append({"start": cs, "end": ce, "value": c["value"]})

            all_words.extend(map_words(line["caption_text"], st, en, line["speaker"]))
            vo_segs.append({
                "idx": idx_i,
                "line_id": lid,
                "scene_id": sid,
                "char": line["speaker"],
                "wav": str(wav.relative_to(ROOT)),
                "start": st,
                "end": en,
                "duration": round(dur, 4),
                "caption_text": line["caption_text"],
            })
            sc_cursor = en + 0.14

        scene_end = round(max(t1_target, sc_cursor + 0.12), 4)
        beats.append({
            "scene_id": sid,
            "title": sc["title"],
            "start": round(scene_start, 4),
            "end": scene_end,
            "on_screen_text": sc.get("on_screen_text", ""),
            "sfx": sc.get("sfx", []),
        })
        cursor = scene_end

    total_dur = round(max(float(script["target_duration_sec"]), cursor), 2)
    beats[-1]["end"] = total_dur
    total_frames = int(round(total_dur * FPS))

    # Build -14 LUFS voice_track.wav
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

    for cid in ("chai", "iron", "vitamin_c", "rbc"):
        (ROOT / "src" / f"rhubarb_{cid}.json").write_text(
            json.dumps({"metadata": {"provider": provider, "character": cid}, "mouthCues": rhubarb_cues[cid]}, indent=2),
            encoding="utf-8",
        )

    chars_ui = {cid: chars_spec[cid]["ui"] for cid in ("chai", "iron", "vitamin_c", "rbc")}
    tl = {
        "version": 6,
        "episode_id": script["episode_id"],
        "provider": provider,
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "total_duration": total_dur,
        "total_frames": total_frames,
        "characters": chars_ui,
        "beats": beats,
        "vo_segments": vo_segs,
        "speaker_windows": [{"char": s["char"], "start": s["start"], "end": s["end"], "scene_id": s["scene_id"]} for s in vo_segs],
        "captions": chunk_caps(all_words, max_w=4),
    }
    (ROOT / "src" / "timeline.json").write_text(json.dumps(tl, indent=2), encoding="utf-8")
    print(f"DONE v6 Bollywood Audio ({provider}) -> {voice_out} ({total_dur:.2f}s, {total_frames} frames)")


if __name__ == "__main__":
    main()
