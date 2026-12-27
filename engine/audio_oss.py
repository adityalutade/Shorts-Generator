"""Open-source bilingual audio pipeline: IndicF5 ZeroGPU cloning (HI) + Kokoro-82M (EN) + Piper fallback + --audio-dir."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import time
import wave
from pathlib import Path
from typing import Any

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SR = 48000

VOICE_SEED_DESCS = {
    "chai": "Deep, cheeky, playful Indian male voice with sarcastic Mumbai swagger and crisp studio clarity",
    "iron": "Fast, energetic, exasperated mid-20s Indian male voice with expressive comedic stress",
    "vitamin_c": "Booming, theatrical Bollywood superhero male voice, bold chest projection, dramatic flair",
    "rbc": "Higher-pitched, light, deadpan confused Indian male sidekick voice with wide-eyed curiosity",
}

VOICE_SEED_TEXTS = {
    "chai": "लंच ख़त्म नहीं हुआ और मैं एंट्री मार रहा हूँ! अपुन के आगे सब फीका है!",
    "iron": "ओये! हर जगह तेरा ही ड्रामा क्यों? भाई, मुझे भी काम करने दे!",
    "vitamin_c": "ओये बस कर! अब फुल फिल्मी एंट्री होगी, विटामिन सी आ गया बॉस!",
    "rbc": "अरे रुको यार, मेरे पास तो बस ये क्लिपबोर्ड है, मैं क्या करूँ?",
}


def _load_hf_token() -> str | None:
    from engine.video_hf_wan import load_hf_token

    return load_hf_token()


def _connect_hf_space(space_id: str):
    from engine.video_hf_wan import connect_client

    return connect_client(space_id, _load_hf_token())


def _ensure_sfx_library() -> Path:
    """Synthesize clean CC0-safe comedy SFX WAVs locally if not already present."""
    sfx_dir = ROOT / "assets" / "audio" / "sfx"
    sfx_dir.mkdir(parents=True, exist_ok=True)

    def save_wav(name: str, samples: np.ndarray) -> None:
        p = sfx_dir / f"{name}.wav"
        if p.exists() and p.stat().st_size > 1000:
            return
        peak = float(np.max(np.abs(samples))) or 1.0
        norm = np.clip(samples / peak * 0.88, -1.0, 1.0)
        pcm = (norm * 32767.0).astype(np.int16)
        with wave.open(str(p), "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            stereo = np.column_stack([pcm, pcm]).ravel()
            wf.writeframes(stereo.tobytes())

    rng = np.random.default_rng(7)

    t = np.linspace(0, 0.55, int(SR * 0.55), endpoint=False)
    env = np.sin(np.pi * t / 0.55) ** 0.7
    chirp = np.sin(2 * np.pi * (320 + 850 * t) * t) * 0.4
    bub = rng.normal(0, 0.35, len(t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t))
    save_wav("slurp", (chirp + bub) * env)

    for nm, dur in [("whip_whoosh", 0.38), ("zoom_whoosh", 0.65), ("superhero_whoosh", 0.55)]:
        tw = np.linspace(0, dur, int(SR * dur), endpoint=False)
        w_env = np.sin(np.pi * tw / dur) ** 1.3
        noise = rng.normal(0, 1.0, len(tw))
        sweep = np.sin(2 * np.pi * (140 + 480 * (tw / dur)) * tw) * 0.35
        save_wav(nm, (noise * 0.5 + sweep) * w_env)

    tb = np.linspace(0, 0.48, int(SR * 0.48), endpoint=False)
    eb = np.exp(-5.0 * tb)
    brass = sum(np.sin(2 * np.pi * f * tb) * w for f, w in [(293.66, 0.5), (440.0, 0.4), (587.33, 0.35), (880.0, 0.2)])
    save_wav("brass_sting", np.tanh(brass * 1.8) * eb)

    tbo = np.linspace(0, 0.65, int(SR * 0.65), endpoint=False)
    freq = 160 + 240 * np.exp(-4 * tbo) * np.sin(2 * np.pi * 9.5 * tbo)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    save_wav("boing", np.sin(phase) * np.exp(-3.6 * tbo))

    tsn = np.linspace(0, 0.28, int(SR * 0.28), endpoint=False)
    snap = (rng.normal(0, 1.0, len(tsn)) * np.exp(-26 * tsn)) + 0.6 * np.sin(2 * np.pi * (1100 * np.exp(-18 * tsn)) * tsn) * np.exp(-18 * tsn)
    save_wav("rope_snap", snap)

    tch = np.linspace(0, 1.2, int(SR * 1.2), endpoint=False)
    hum = (np.sin(2 * np.pi * 92 * tch) * 0.4 + np.sin(2 * np.pi * 184 * tch) * 0.2) * np.minimum(1.0, tch / 0.15) * np.minimum(1.0, (1.2 - tch) / 0.2)
    save_wav("conveyor_hum", hum)

    trs = np.linspace(0, 0.36, int(SR * 0.36), endpoint=False)
    f_rs = 520 - 380 * trs / 0.36 + 180 * np.sin(2 * np.pi * 18 * trs)
    save_wav("record_scratch", np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f_rs) / SR)) * np.exp(-4.5 * trs))

    tac = np.linspace(0, 0.55, int(SR * 0.55), endpoint=False)
    save_wav("awkward_chime", (np.sin(2 * np.pi * 523.25 * tac) + 0.7 * np.sin(2 * np.pi * 493.88 * tac)) * np.exp(-5.5 * tac))

    tdh = np.linspace(0, 0.9, int(SR * 0.9), endpoint=False)
    dhol = np.zeros_like(tdh)
    for hit_t, base_f in [(0.0, 130), (0.18, 145), (0.32, 130), (0.50, 175), (0.66, 135)]:
        mask = tdh >= hit_t
        lt = tdh[mask] - hit_t
        f_d = base_f * (1.0 + 0.7 * np.exp(-22 * lt))
        dhol[mask] += np.sin(2 * np.pi * np.cumsum(f_d) / SR) * np.exp(-10 * lt)
    save_wav("bollywood_dhol", np.tanh(dhol * 1.4))

    tz = np.linspace(0, 0.42, int(SR * 0.42), endpoint=False)
    f_z = 1600 * np.exp(-5.0 * tz) + 280
    zap = np.sin(2 * np.pi * np.cumsum(f_z) / SR) * np.exp(-6.0 * tz) + 0.35 * rng.normal(0, 1.0, len(tz)) * np.exp(-14 * tz)
    save_wav("citrus_zap", zap)

    tv = np.linspace(0, 0.75, int(SR * 0.75), endpoint=False)
    ding = (np.sin(2 * np.pi * 880 * tv) + 0.6 * np.sin(2 * np.pi * 1318.5 * tv) + 0.4 * np.sin(2 * np.pi * 1760 * tv)) * np.exp(-4.0 * tv)
    save_wav("victory_ding", ding)

    tri = np.linspace(0, 0.55, int(SR * 0.55), endpoint=False)
    rim = np.zeros_like(tri)
    for ht, noise_mix in [(0.0, 0.4), (0.15, 0.4), (0.30, 0.9)]:
        m = tri >= ht
        lt = tri[m] - ht
        rim[m] += (np.sin(2 * np.pi * 220 * lt) * (1 - noise_mix) + rng.normal(0, 1, len(lt)) * noise_mix) * np.exp(-14 * lt)
    save_wav("comedy_rimshot", rim)

    return sfx_dir


def _load_cast_manifests() -> dict[str, dict[str, Any]]:
    out = {}
    for mf in (ROOT / "cast").glob("*/manifest.json"):
        data = json.loads(mf.read_text(encoding="utf-8"))
        out[data["char_id"]] = data
    return out


def _piper_model_for(char_id: str, lang: str) -> Path:
    base = ROOT / "assets" / "voices" / "piper"
    if lang == "hi":
        if char_id in ("chai", "rbc"):
            cand = base / "hi/hi_IN/rohan/medium/hi_IN-rohan-medium.onnx"
        else:
            cand = base / "hi/hi_IN/pratham/medium/hi_IN-pratham-medium.onnx"
        if cand.exists():
            return cand
    return base / "en/en_US/ryan/high/en_US-ryan-high.onnx"


def _synthesize_piper(text: str, model_onnx: Path, out_wav: Path) -> None:
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["piper", "--model", str(model_onnx), "--output_file", str(out_wav)]
    subprocess.run(cmd, input=text, text=True, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def _synthesize_kokoro(text: str, char_id: str, out_wav: Path) -> bool:
    onnx_p = ROOT / "assets" / "voices" / "kokoro" / "kokoro-v1.0.onnx"
    voices_p = ROOT / "assets" / "voices" / "kokoro" / "voices-v1.0.bin"
    if not (onnx_p.exists() and voices_p.exists()):
        return False
    try:
        from kokoro_onnx import Kokoro
    except Exception:
        return False

    voice_map = {
        "chai": "bm_george",
        "iron": "am_adam",
        "vitamin_c": "am_onyx",
        "rbc": "am_puck",
        "human": "am_michael",
    }
    kokoro = Kokoro(str(onnx_p), str(voices_p))
    v = voice_map.get(char_id, "am_michael")
    samples, sample_rate = kokoro.create(text, voice=v, speed=1.05, lang="en-us")
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_wav), samples, sample_rate)
    return True


def _extract_audio_path(res: Any) -> Path | None:
    if isinstance(res, (str, Path)):
        p = Path(str(res))
        if p.exists() and p.stat().st_size > 1000:
            return p
    elif isinstance(res, dict):
        for v in res.values():
            f = _extract_audio_path(v)
            if f:
                return f
    elif isinstance(res, (list, tuple)):
        for it in res:
            f = _extract_audio_path(it)
            if f:
                return f
    return None


def _try_indic_parler_seed(char_id: str, text: str, desc: str, out_wav: Path) -> bool:
    """Try ai4bharat/indic-parler-tts dynamically if live; returns False gracefully if PAUSED."""
    try:
        client = _connect_hf_space("ai4bharat/indic-parler-tts")
        api = client.view_api(return_format="dict")
        named = api.get("named_endpoints", {})
        ep = next(iter(named.keys()), None)
        if not ep:
            return False
        params = named[ep].get("parameters", [])
        kwargs: dict[str, Any] = {}
        args: list[Any] = []
        use_named = all(bool(p.get("parameter_name")) for p in params)
        for p in params:
            pname = (p.get("parameter_name") or "").lower()
            label = (p.get("label") or "").lower()
            d = f"{pname} {label}"
            if "description" in d or "caption" in d or "prompt" in d and "text" not in d:
                val = desc
            elif "text" in d or "input" in d:
                val = text
            elif "lang" in d:
                val = "Hindi"
            elif p.get("parameter_has_default"):
                val = p.get("parameter_default")
            else:
                val = ""
            if use_named and p.get("parameter_name"):
                kwargs[p["parameter_name"]] = val
            else:
                args.append(val)
        res = client.predict(**kwargs, api_name=ep) if kwargs else client.predict(*args, api_name=ep)
        aud = _extract_audio_path(res)
        if aud:
            out_wav.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(aud), "-ar", "24000", "-ac", "1", str(out_wav)],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            return out_wav.exists() and out_wav.stat().st_size > 10_240
    except Exception as exc:
        print(f"[SEED BOOTSTRAP] indic-parler-tts unavailable for {char_id}: {exc}", flush=True)
    return False


def ensure_voice_seed_hi(char_id: str, manifests: dict[str, dict[str, Any]]) -> tuple[Path, str]:
    """One-time character voice-seed bootstrap saved permanently in cast/<char_id>/voice_seed_hi.{wav,txt}."""
    char_dir = ROOT / "cast" / char_id
    seed_wav = char_dir / "voice_seed_hi.wav"
    seed_txt = char_dir / "voice_seed_hi.txt"

    if seed_wav.exists() and seed_wav.stat().st_size > 10_240 and seed_txt.exists():
        return seed_wav, seed_txt.read_text(encoding="utf-8").strip()

    char_dir.mkdir(parents=True, exist_ok=True)
    txt = VOICE_SEED_TEXTS.get(char_id, "चाय और आयरन की मज़ेदार कहानी अभी शुरू होती है!")
    desc = VOICE_SEED_DESCS.get(char_id, manifests.get(char_id, {}).get("voice", {}).get("archetype", "Expressive Indian male voice"))

    # 1. Preferred: ai4bharat/indic-parler-tts ZeroGPU synthesis
    if _try_indic_parler_seed(char_id, txt, desc, seed_wav):
        seed_txt.write_text(txt, encoding="utf-8")
        print(f"[SEED OK] indic-parler-tts -> {seed_wav}", flush=True)
        return seed_wav, txt

    # 2. Fallback when indic-parler-tts Space is PAUSED:
    #    Use preserved expressive Gemini-TTS acting WAVs for chai/iron if present,
    #    else expressive edge-tts / Piper with character pitch+EQ shaping for vitamin_c/rbc.
    legacy_seeds = {
        "chai": ROOT / "_legacy/pipeline_v6_bollywood/audio/clips/line_00_scene_01_chai.wav",
        "iron": ROOT / "_legacy/pipeline_v6_bollywood/audio/clips/line_01_scene_02_iron.wav",
    }
    if char_id in legacy_seeds and legacy_seeds[char_id].exists() and legacy_seeds[char_id].stat().st_size > 10_240:
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(legacy_seeds[char_id]), "-ar", "24000", "-ac", "1", str(seed_wav)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        seed_txt.write_text(txt, encoding="utf-8")
        print(f"[SEED OK] expressive acting seed -> {seed_wav}", flush=True)
        return seed_wav, txt

    tmp_mp3 = char_dir / "_seed_tmp.mp3"
    tmp_raw = char_dir / "_seed_tmp.wav"
    edge_cfg = {
        "vitamin_c": ("hi-IN-MadhurNeural", "+5%", "-4Hz", "equalizer=f=4000:t=q:w=1.2:g=3.5"),
        "rbc": ("hi-IN-MadhurNeural", "-3%", "+18Hz", "highpass=f=150,equalizer=f=1800:t=q:w=1.4:g=2.5"),
        "chai": ("hi-IN-MadhurNeural", "+0%", "-10Hz", "equalizer=f=180:t=q:w=1.2:g=3.5"),
        "iron": ("hi-IN-MadhurNeural", "+6%", "+4Hz", "equalizer=f=2500:t=q:w=1.4:g=3.0"),
    }
    voice, rate, pitch, eq_f = edge_cfg.get(char_id, ("hi-IN-MadhurNeural", "+0%", "+0Hz", "anull"))
    boot_ok = False
    try:
        subprocess.run(
            ["edge-tts", "--voice", voice, f"--rate={rate}", f"--pitch={pitch}", "--text", txt, "--write-media", str(tmp_mp3)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(tmp_mp3), "-af", eq_f, "-ar", "24000", "-ac", "1", str(seed_wav)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        boot_ok = seed_wav.exists() and seed_wav.stat().st_size > 10_240
    except Exception:
        boot_ok = False
    finally:
        tmp_mp3.unlink(missing_ok=True)

    if not boot_ok:
        _synthesize_piper(txt, _piper_model_for(char_id, "hi"), tmp_raw)
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(tmp_raw), "-af", eq_f, "-ar", "24000", "-ac", "1", str(seed_wav)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        tmp_raw.unlink(missing_ok=True)

    seed_txt.write_text(txt, encoding="utf-8")
    print(f"[SEED OK] bootstrapped -> {seed_wav}", flush=True)
    return seed_wav, txt


def _synthesize_indicf5(
    tts_text: str,
    char_id: str,
    manifests: dict[str, dict[str, Any]],
    out_wav: Path,
) -> bool:
    """Clone character voice via ai4bharat/IndicF5 dynamically using view_api()."""
    from gradio_client import handle_file

    seed_wav, seed_txt = ensure_voice_seed_hi(char_id, manifests)
    for attempt in range(1, 4):
        try:
            client = _connect_hf_space("ai4bharat/IndicF5")
            api = client.view_api(return_format="dict")
            named = api.get("named_endpoints", {})
            ep = "/synthesize_speech" if "/synthesize_speech" in named else next(iter(named.keys()))
            params = named[ep].get("parameters", [])
            kwargs: dict[str, Any] = {}
            for p in params:
                pname = (p.get("parameter_name") or "").lower()
                if pname == "text":
                    kwargs[p["parameter_name"]] = tts_text
                elif "ref_audio" in pname or "audio" in pname:
                    kwargs[p["parameter_name"]] = handle_file(str(seed_wav))
                elif "ref_text" in pname:
                    kwargs[p["parameter_name"]] = seed_txt
                elif p.get("parameter_has_default"):
                    kwargs[p["parameter_name"]] = p.get("parameter_default")

            res = client.predict(**kwargs, api_name=ep)
            aud = _extract_audio_path(res)
            if not aud:
                raise RuntimeError(f"IndicF5 returned empty audio: {res!r}")
            out_wav.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(aud, out_wav)
            print(f"[IndicF5 OK] {char_id} -> {out_wav.name} ({out_wav.stat().st_size} bytes)", flush=True)
            return True
        except Exception as exc:
            msg = str(exc)
            if "quota" in msg.lower():
                print(f"[IndicF5 QUOTA] {msg} — falling back to local CPU Piper.", flush=True)
                return False
            print(f"[IndicF5 RETRY {attempt}/3] {char_id}: {msg}", flush=True)
            time.sleep(2.0 * attempt)
    return False


def _apply_character_fx_and_trim(raw_wav: Path, clean_wav: Path, manifest: dict[str, Any], apply_pitch: bool = True) -> float:
    preset = manifest.get("voice", {}).get("ffmpeg_signature_preset", {})
    semitones = float(preset.get("pitch_semitones_approx", 0.0)) if apply_pitch else 0.0
    tempo = float(preset.get("tempo", 1.0))

    filters = [f"aresample={SR}"]
    if abs(semitones) > 0.05:
        pitch_ratio = 2.0 ** (semitones / 12.0)
        filters.append(f"asetrate={int(round(SR * pitch_ratio))},aresample={SR},atempo={1.0 / pitch_ratio:.4f}")
    if abs(tempo - 1.0) > 0.02:
        filters.append(f"atempo={max(0.75, min(1.35, tempo)):.4f}")

    eq = preset.get("eq_boost", "")
    if "180 Hz" in eq:
        filters.append("equalizer=f=180:t=q:w=1.2:g=3.5")
    elif "2.5 kHz" in eq:
        filters.append("equalizer=f=2500:t=q:w=1.4:g=3.0")
    elif "4 kHz" in eq:
        filters.append("equalizer=f=4000:t=q:w=1.2:g=3.5")
    elif "140 Hz" in eq:
        filters.append("highpass=f=140")

    filters.append(
        "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB:"
        "stop_periods=-1:stop_duration=0.14:stop_threshold=-42dB"
    )
    filters.append("acompressor=threshold=-18dB:ratio=3:attack=10:release=120")

    clean_wav.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(raw_wav), "-af", ",".join(filters), "-ar", str(SR), "-ac", "2", str(clean_wav)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    dur = float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(clean_wav)],
            text=True,
        ).strip()
    )
    return max(0.35, dur)


def build_language_audio(
    episode_data: dict[str, Any],
    brand_core: dict[str, Any],
    lang: str,
    audio_dir: Path | None = None,
    offline_tts: bool = False,
) -> dict[str, Any]:
    """Generate cached IndicF5 (HI) / Kokoro (EN) dialogue WAVs, snapped beat timeline, and -14 LUFS master mix."""
    ep_id = episode_data["episode_id"]
    work_audio = ROOT / "work" / ep_id / "audio" / lang
    lines_dir = work_audio / "lines"
    cache_dir = ROOT / "work" / ep_id / "audio_cache" / lang
    lines_dir.mkdir(parents=True, exist_ok=True)
    cache_dir.mkdir(parents=True, exist_ok=True)

    sfx_dir = _ensure_sfx_library()
    manifests = _load_cast_manifests()
    max_pause = float(brand_core.get("audio_targets", {}).get("max_interline_pause_sec", 0.14))
    pause_gap = min(0.14, max(0.10, max_pause))

    scene_timings: list[dict[str, Any]] = []
    beat_timings: list[dict[str, Any]] = []
    line_timings: list[dict[str, Any]] = []
    sfx_events: list[dict[str, Any]] = []
    cursor = 0.0

    for scene in episode_data.get("scenes", []):
        sid = scene["scene_id"]
        s_start = cursor
        dlg = scene.get("dialogue", [])
        beats = scene.get("beats", [])

        # Lead-in pads cleanly sized per scene action while keeping every single beat <= 4.5s
        lead_pad = 0.0
        if sid == "scene_01":
            lead_pad = 2.85  # Beat 01a: glowing amber stream
        elif sid == "bridge_02_03":
            lead_pad = 1.05  # Z-portal dolly
        elif sid == "scene_02":
            lead_pad = 0.25  # O2 crate push start
        elif sid == "scene_04":
            lead_pad = 0.35
        elif sid == "scene_05":
            lead_pad = 0.35

        cursor += lead_pad

        scene_lines_meta: list[dict[str, Any]] = []
        for idx, line in enumerate(dlg):
            lid = line["line_id"]
            speaker = line["speaker"]
            lobj = line[lang]
            tts_text = lobj["tts_text"]
            cap_text = lobj["caption_text"]

            cached_wav = cache_dir / f"{lid}.wav"
            clean_wav = lines_dir / f"{lid}_clean.wav"
            used_cloned_seed = False

            # 1. --audio-dir override priority
            override = None
            if audio_dir is not None:
                for cand in [
                    audio_dir / lang / f"{lid}.wav",
                    audio_dir / f"{lid}_{lang}.wav",
                    audio_dir / f"{lid}.wav",
                ]:
                    if cand.exists() and cand.stat().st_size > 10_240:
                        override = cand
                        break

            if override is not None:
                raw_wav = override
            elif cached_wav.exists() and cached_wav.stat().st_size > 10_240:
                print(f"[AUDIO CACHE HIT] {cached_wav.relative_to(ROOT)}", flush=True)
                raw_wav = cached_wav
                used_cloned_seed = (lang == "hi")
            else:
                if lang == "en":
                    if not _synthesize_kokoro(tts_text, speaker, cached_wav):
                        _synthesize_piper(tts_text, _piper_model_for(speaker, "en"), cached_wav)
                else:
                    if not offline_tts and _synthesize_indicf5(tts_text, speaker, manifests, cached_wav):
                        used_cloned_seed = True
                    else:
                        _synthesize_piper(tts_text, _piper_model_for(speaker, "hi"), cached_wav)
                raw_wav = cached_wav

            # When IndicF5 cloned a character voice seed, keep subtle EQ without heavy pitch distortion
            dur = _apply_character_fx_and_trim(raw_wav, clean_wav, manifests.get(speaker, {}), apply_pitch=not used_cloned_seed)

            if sid == "scene_03" and idx == 1:
                cursor += 0.90  # Anti-template 0.9s silent reaction beat

            l_start = cursor
            l_end = l_start + dur
            l_rec = {
                "line_id": lid,
                "scene_id": sid,
                "speaker": speaker,
                "emotion": line.get("emotion", "neutral"),
                "start": round(l_start, 3),
                "end": round(l_end, 3),
                "duration": round(dur, 3),
                "caption_text": cap_text,
                "wav_path": str(clean_wav.relative_to(ROOT)),
            }
            line_timings.append(l_rec)
            scene_lines_meta.append(l_rec)
            cursor = l_end + (pause_gap if idx < len(dlg) - 1 else 0.15)

        if sid == "scene_05":
            cursor += 0.10

        s_end = cursor
        s_dur = round(s_end - s_start, 3)

        # Resolve per-beat timing windows (splitting 2-beat scenes so every Wan 2.2 clip stays <=4.5s)
        if beats:
            if len(beats) == 2 and len(scene_lines_meta) >= 2:
                split_t = round((scene_lines_meta[0]["end"] + scene_lines_meta[1]["start"]) / 2.0, 3)
                b_windows = [(s_start, split_t), (split_t, s_end)]
            elif len(beats) == 2 and sid == "scene_01" and len(scene_lines_meta) == 1:
                split_t = round(scene_lines_meta[0]["start"] - 0.15, 3)
                b_windows = [(s_start, split_t), (split_t, s_end)]
            elif len(beats) == 2:
                mid = round((s_start + s_end) / 2.0, 3)
                b_windows = [(s_start, mid), (mid, s_end)]
            else:
                b_windows = [(s_start, s_end)]

            for b_spec, (bs, be) in zip(beats, b_windows):
                beat_timings.append(
                    {
                        "beat_id": b_spec["beat_id"],
                        "scene_id": sid,
                        "start": round(bs, 3),
                        "end": round(be, 3),
                        "duration": round(max(0.5, be - bs), 3),
                        "seed_plate": b_spec.get("seed_plate"),
                        "zoom": float(b_spec.get("zoom", 1.0)),
                        "prompt": b_spec.get("prompt", ""),
                    }
                )
        else:
            beat_timings.append(
                {
                    "beat_id": sid,
                    "scene_id": sid,
                    "start": round(s_start, 3),
                    "end": round(s_end, 3),
                    "duration": max(0.5, s_dur),
                    "seed_plate": scene.get("frame_check_ref") or (scene.get("environment_plates") or [None])[0],
                    "zoom": 1.0,
                    "prompt": "",
                }
            )

        scene_timings.append(
            {
                "scene_id": sid,
                "title": scene.get("title", sid),
                "start": round(s_start, 3),
                "end": round(s_end, 3),
                "duration": s_dur,
                "badge": scene.get("badge", {}).get(lang, "") if isinstance(scene.get("badge"), dict) else "",
            }
        )

        for sx in scene.get("sfx", []):
            sfx_id = sx["id"]
            if "at_sec" in sx:
                at_t = float(sx["at_sec"])
            elif "at_offset_sec" in sx:
                off = sx["at_offset_sec"]
                if isinstance(off, str) and off.startswith("end_minus_"):
                    at_t = max(s_start, s_end - float(off.replace("end_minus_", "")))
                else:
                    at_t = s_start + float(off)
            elif "j_cut_lead_sec" in sx:
                at_t = max(0.0, s_start - float(sx["j_cut_lead_sec"]))
            else:
                at_t = s_start
            sfx_events.append({"id": sfx_id, "at_sec": round(at_t, 3), "wav": str((sfx_dir / f"{sfx_id}.wav").relative_to(ROOT))})

    total_dur = round(cursor, 3)

    # Assemble dialogue track -> -14 LUFS loudnorm
    voice_raw_mix = work_audio / "voice_raw_mix.wav"
    voice_norm_wav = work_audio / "voice_track.wav"

    v_inputs = ["-f", "lavfi", "-t", f"{total_dur:.3f}", "-i", f"anullsrc=r={SR}:cl=stereo"]
    v_filters = []
    v_labels = ["[0:a]"]
    for i, lt in enumerate(line_timings, start=1):
        v_inputs.extend(["-i", str(ROOT / lt["wav_path"])])
        ms = int(round(lt["start"] * 1000))
        v_filters.append(f"[{i}:a]adelay={ms}|{ms}[d{i}]")
        v_labels.append(f"[d{i}]")

    v_filters.append(f"{''.join(v_labels)}amix=inputs={len(v_labels)}:duration=first:normalize=0[vmix]")
    subprocess.run(
        ["ffmpeg", "-y", *v_inputs, "-filter_complex", ";".join(v_filters), "-map", "[vmix]", "-ar", str(SR), "-ac", "2", str(voice_raw_mix)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(voice_raw_mix), "-af", "loudnorm=I=-14:TP=-2.0:LRA=7", "-ar", str(SR), "-ac", "2", str(voice_norm_wav)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    # Assemble SFX -> -12 dB
    sfx_track_wav = work_audio / "sfx_track.wav"
    s_inputs = ["-f", "lavfi", "-t", f"{total_dur:.3f}", "-i", f"anullsrc=r={SR}:cl=stereo"]
    s_filters = []
    s_labels = ["[0:a]"]
    for i, sx in enumerate(sfx_events, start=1):
        p_wav = ROOT / sx["wav"]
        if not p_wav.exists():
            continue
        s_inputs.extend(["-i", str(p_wav)])
        ms = int(round(sx["at_sec"] * 1000))
        s_filters.append(f"[{len(s_labels)}:a]adelay={ms}|{ms}[sx{i}]")
        s_labels.append(f"[sx{i}]")

    s_filters.append(f"{''.join(s_labels)}amix=inputs={len(s_labels)}:duration=first:normalize=0,volume=-12dB[smix]")
    subprocess.run(
        ["ffmpeg", "-y", *s_inputs, "-filter_complex", ";".join(s_filters), "-map", "[smix]", "-ar", str(SR), "-ac", "2", str(sfx_track_wav)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    # Master mix: -14 LUFS VO + -20 dB sidechain-ducked BGM + -12 dB SFX
    bgm_mp3 = ROOT / "assets" / "audio" / "bgm_quirky_comedy.mp3"
    master_wav = work_audio / "master_mix.wav"
    fc = (
        "[0:a]asplit=2[vo_sc][vo_mix];"
        "[1:a]volume=-20dB,aloop=loop=-1:size=2e9[bgm_loop];"
        f"[bgm_loop]atrim=duration={total_dur:.3f}[bgm_cut];"
        "[bgm_cut][vo_sc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=300[bgm_duck];"
        "[vo_mix][bgm_duck][2:a]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[out]"
    )
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", str(voice_norm_wav),
            "-i", str(bgm_mp3),
            "-i", str(sfx_track_wav),
            "-filter_complex", fc,
            "-map", "[out]",
            "-t", f"{total_dur:.3f}",
            "-ar", str(SR), "-ac", "2", str(master_wav),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    timeline = {
        "episode_id": ep_id,
        "lang": lang,
        "total_duration": total_dur,
        "scenes": scene_timings,
        "beats": beat_timings,
        "lines": line_timings,
        "sfx": sfx_events,
        "master_wav": str(master_wav.relative_to(ROOT)),
    }
    tl_path = work_audio / "timeline.json"
    tl_path.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
    return timeline
