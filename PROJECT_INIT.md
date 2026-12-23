# Project Initiation & Architecture Handoff — 3D Animated Hinglish Explainer Studio (`pipeline_v4_3d`)

> **Use this file to initialize a new Antigravity Project.** It captures the complete architecture, canonical Character Bible, toolchain, verified deliverables, rendering workarounds, pending tasks, and ready-to-run commands from the prior development session.

---

## 1. Project Vision & Core Standards

Build deterministic, high-retention **3D animated health/science explainer videos** in **Hinglish & English** (`9:16` Shorts `1080×1920 @ 30fps` and `16:9` long-form chapters `1920×1080 @ 30fps`) with:

1. **Acting-First Voiceover (Zero Edge TTS in v4+):** Instruction-driven expressive TTS via **Gemini TTS** (with ElevenLabs / Sarvam AI fallbacks), phonetic Devanagari `tts_text` paired with clean Hinglish `caption_text`, `-14 LUFS` dialogue normalization, and sidechain-ducked upbeat BGM (`-18 to -22 dB` under speech) + `-12 dB` SFX hits.
2. **Real 3D PBR Character Rendering (Zero 2D Character Drawing):** Procedural Three.js / React Three Fiber (`@remotion/three`) characters with 3-point studio lighting, soft PCF shadows, `<fog>`, and a real `PerspectiveCamera` driven **100% deterministically from `useCurrentFrame()`** (never `useFrame` delta timers or `Math.random()`).
3. **Single-Source Character Consistency:** Every 3D geometry ratio, PBR material, pivot offset, safe-clearance radius, and voice/acting profile lives in `src/characters/bible.json` + `src/characters/bible.ts`.
4. **Phoneme-Driven 3D Lip Sync:** Official **Rhubarb Lip Sync v1.13.0** in phonetic mode (`--extendedShapes GHX`), mapped to 3D recessed mouth cavity, teeth bar, tongue, and sculpted lips (`Mouth3D.tsx`), snapping immediately to `X` on silences.
5. **Shorts-Safe HTML/CSS Infographics:** High-contrast glassmorphic stat cards, speaker pills, progress bar, and bold center-bottom word-level captions positioned above the Shorts UI overlay (`bottom: 390`).

---

## 2. Installed Environment & Toolchain

| Tool / Package | Version / Path | Notes |
|---|---|---|
| Node.js / npm | `v22.23.5` / `12.2.2` | Remotion dependencies installed |
| Remotion + Three | `remotion@^4.0.280`, `@remotion/three@^4.0.280`, `@react-three/fiber@^9.0.0`, `three@^0.174.0`, `react@^19.0.0` | `node_modules` symlinked from `/home/antigravity/chai-vs-iron-3d/node_modules` |
| Chromium / WebGL | `/usr/bin/google-chrome` (`158.0.8127.36`) with `--gl=angle` | Falls back to SwiftShader software WebGL on 4 vCPUs / 15 GiB RAM (~1.6 fps) |
| Python | `3.12` + `Pillow 13.0.0`, `playwright` | Pipeline orchestration, TTS, SFX synthesis |
| FFmpeg / FFprobe | `6.1.1` | Audio normalization, sidechain ducking, chunk concat |
| Rhubarb Lip Sync | `v1.13.0` at `/home/antigravity/chai-vs-iron-rigged/tools/rhubarb/rhubarb` | Phonetic mode required for Hinglish/Hindi |
| Fonts | `fonts-montserrat` | Loaded in HTML/CSS overlays |

---

## 3. Workspace Lineage & Deliverables

All earlier iterations remain preserved untouched on disk:

| Folder | Milestone | Primary Output |
|---|---|---|
| `/home/antigravity/airplane-food-short/` | 60s Airplane Food Explainer (v1 & v2) | `output/airplane_food_short.mp4` (`54.23s`, `0.40s` silence drop + Umami chime) |
| `/home/antigravity/chai-vs-iron/` | CHAI vs. IRON Static Keyframe Edition | `output/chai_vs_iron.mp4` (`47.17s`) |
| `/home/antigravity/chai-vs-iron-rigged/` | CHAI vs. IRON 2D Rigged (v2 & v3 — **do not edit**) | `output/chai_vs_iron_animated.mp4` (`45.12s`), `output/chai_vs_iron_v3.mp4` (`39.43s`) |
| `/home/antigravity/pipeline_v4_3d/` | **Active Production Pipeline (v4 & v4.1)** | `output/chai_vs_iron_v4_3d.mp4` (`25 MB`), **`output/chai_vs_iron_v4_1.mp4`** (`26 MB`, `41.77s`, `1,253` frames) |

---

## 4. Directory Structure (`pipeline_v4_3d/`)

```text
/home/antigravity/pipeline_v4_3d/
├── package.json
├── remotion.config.ts               # --gl=angle, h264, yuv420p, crf=18, /usr/bin/google-chrome
├── tsconfig.json
├── .env.example                     # GEMINI_API_KEY / ELEVENLABS_API_KEY / SARVAM_API_KEY
├── public/
│   ├── quirky_comedy.mp3            # 14.59s seamless pizzicato/marimba BGM loop
│   ├── sfx_track.wav                # 41.77s 5-beat SFX track (0.04s, 5.05s, 14.30s, 24.35s, 34.00s)
│   └── voice_track.wav              # 41.77s combined -14.4 LUFS Acting TTS track
├── audio/
│   ├── clips/line_00_chai.wav .. line_17_chai.wav
│   └── lipsync/line_00_chai_lipsync.json .. line_17_chai_lipsync.json
├── scripts/
│   ├── script_config.py             # Loads CHARACTERS from bible.json; defines 18 SEGMENTS & HIGHLIGHTS
│   ├── generate_acting_tts.py       # Gemini/ElevenLabs/Sarvam TTS -> trim_silence -> Rhubarb -> timeline.json
│   ├── build_sfx.py                 # Synthesizes procedural 5-hit SFX track matching timeline.json
│   └── run_pipeline.py              # End-to-end runner outputting output/chai_vs_iron_v4_1.mp4
└── src/
    ├── index.ts
    ├── Root.tsx                     # Compositions: ChaiVsIronV4, CharacterSheet16x9, CharacterSheet9x16
    ├── types.ts
    ├── utils.ts                     # mulberry32 PRNG, getBlinkFactor, getMouthParams (snaps to X), shakeOffset
    ├── timeline.json                # 41.77s, 1253 frames, 5 beats, 18 VO segments, captions
    ├── rhubarb_{chai,iron,nimbu}.json
    ├── Overlays.tsx                 # HTML/CSS infographics, speaker pills, Shorts-safe captions (bottom: 390)
    ├── characters/
    │   ├── bible.json               # Canonical geometry, PBR materials, pivots, safe radii, voices
    │   └── bible.ts                 # Typed exports + clampToSafeClearance()
    ├── components/
    │   ├── Mouth3D.tsx              # 3D cavity, teeth bar, coral tongue, sculpted torus lips
    │   ├── Chai3D.tsx               # Ribbed glass, amber tea, steam puffs, shades, clamped watch/wave arm
    │   ├── Iron3D.tsx               # Crimson/steel capsule superhero, cyan core, cape, OXYGEN briefcase, pulse lasso
    │   ├── Nimbu3D.tsx              # Dimpled lemon, rosy cheeks, tilted leaf cap, Vitamin C sparkles & beam
    │   ├── Rbc3D.tsx                # Biconcave 3D red blood cell disc, rim light, O2 cargo orb
    │   ├── StomachCorridor.tsx      # 3D curved corridor arches + BLOODSTREAM portal
    │   └── Thali3D.tsx              # Brass thali, Dal, Palak Paneer, Rotis, Chai wave, 3 mini-Iron heroes
    └── scene/
        ├── ChaiVsIron3D.tsx         # Main 5-beat 3D composition + CameraRig (orbit, push-ins, 4 shakes)
        └── CharacterSheet.tsx       # 360° turnaround + expression cycle sheet (16:9 & 9:16)
```

---

## 5. Canonical Character Bible (`src/characters/bible.json` & `bible.ts`)

| Character | Visual Design | Safe Radius | Gemini Voice | Acting Prompt |
|---|---|---|---|---|
| **`nimbu`** | Dimpled yellow oval (`#facc15`), rosy cheek blush (`#fb7185`), tilted glossy green 2-leaf cap (`leafTiltZ: 0.18`), 8 golden Vitamin C sparkles, laser emitter | `0.82` | `Zephyr` | `"Bright, energetic, playful female sidekick, heroic and upbeat"` |
| **`iron`** | Metallic crimson/steel **capsule superhero** (`#c81e3a`, `metalness: 0.75, roughness: 0.25`) — **never a clothes-iron**, glowing cyan chest core, steel belt & gold buckle, flowing sine-wave red cape, `"OXYGEN"` 3D briefcase | `0.76` | `Puck` | `"Stressed, fast-talking, slightly panicked, high-energy cartoon superhero"` |
| **`rbc`** | Biconcave 3D `LatheGeometry` disc (`#dc2626`, `clearcoat: 0.5`), subtle `#fda4af` rim light, expressive eyes/brows, glowing cyan `O₂` cargo orb carry state | `0.78` | `Aoede` | `"Cheerful, diligent, team-player courier energy, crisp and warm"` |
| **`chai`** | `LatheGeometry` ribbed translucent cutting-chai glass (`transmission: 0.72, roughness: 0.15`), wobbling amber tea + froth cap, 6 steam puffs, wrap sunglasses, hinged arm/watch pivots clamped via `clampToSafeClearance` (`faceClearanceRadius: 0.78`) | `0.82` | `Algenib` | `"Cocky, amused, street-smart Mumbai/Delhi bouncer energy, slight smirk in voice, punchy delivery"` |

Preview stills verified:
- `output/stills/char_sheet_16x9.jpg` (`CharacterSheet16x9`)
- `output/stills/char_sheet_9x16.jpg` (`CharacterSheet9x16`)

---

## 6. Critical Technical Lessons & Workarounds

1. **Chunked Remotion Rendering (Avoids SwiftShader Timeout):**
   - Software WebGL renders ~1.6 fps at `--concurrency=2`. Rendering all 1,253 frames in one command exceeds the ~10-minute shell timeout.
   - **Solution:** Pre-bundle once (`npx remotion bundle src/index.ts --out-dir=.remotion-bundle`), render in ~314-frame chunks (`--frames=0-313`, `314-627`, `628-941`, `942-1252`), and concatenate losslessly with `ffmpeg -f concat -c:v copy`.
2. **Gemini TTS API Quirks:**
   - Preview TTS models (`gemini-2.5-flash-preview-tts`, `gemini-3.1-flash-tts-preview`, etc.) **reject `systemInstruction` with HTTP 400**. Acting directions and verbatim transcript cues are embedded inline inside `contents[0].parts[0].text`.
   - `generate_acting_tts.py` automatically falls back across `gemini-2.5-flash-preview-tts` → `gemini-3.1-flash-tts-preview` → `gemini-3.8-flash-lite-tts` → `gemini-3.8-flash-tts` → `gemini-2.5-pro-preview-tts` on HTTP `429`.
   - `gemini-3.8-flash-lite-tts` can hallucinate long outputs on short lines; verify clip durations (`ffprobe`) and fall back to `gemini-3.8-flash-tts` / `gemini-2.5-flash-preview-tts` when abnormal.
   - Never hardcode or store raw API keys in `.env`, git, or markdown; pass secrets via Antigravity credential prompts (`GEMINI_API_KEY`).
3. **Audio Trimming & Ducking Calibration:**
   - `silenceremove` at `-40 dB` clipped attack/release consonants on `line_00_chai.wav` and `line_07_iron.wav`. `trim_silence()` is now fixed at **`-50 dB`** with `apad=pad_dur=0.03`.
   - `quirky_comedy.mp3` sits at `-24.1 LUFS`, so `volume=1.0` + `sidechaincompress=threshold=0.02:ratio=6:attack=15:release=300` places ducked BGM at **`-38.6 dB`** during **`-17.6 dB`** dialogue (**`-21 dB` under speech**, within `-18 to -22 dB`).

---

## 7. Quick-Start Commands

```bash
cd /home/antigravity/pipeline_v4_3d

# 1. Type-check & syntax check
npx tsc --noEmit
python3 -m py_compile scripts/*.py

# 2. Render Character Bible turnaround stills (16:9 & 9:16)
npx remotion still src/index.ts CharacterSheet16x9 output/stills/char_sheet_16x9.jpg --frame=45 --gl=angle
npx remotion still src/index.ts CharacterSheet9x16 output/stills/char_sheet_9x16.jpg --frame=45 --gl=angle

# 3. Rebuild SFX track (after any timeline.json change)
python3 scripts/build_sfx.py

# 4. Chunked 3D render (safe for SwiftShader CPU rendering)
npx remotion bundle src/index.ts --out-dir=.remotion-bundle
mkdir -p output/chunks
npx remotion render .remotion-bundle ChaiVsIronV4 output/chunks/part0.mp4 --frames=0-313 --gl=angle --concurrency=2 --muted --image-format=jpeg --jpeg-quality=90
npx remotion render .remotion-bundle ChaiVsIronV4 output/chunks/part1.mp4 --frames=314-627 --gl=angle --concurrency=2 --muted --image-format=jpeg --jpeg-quality=90
npx remotion render .remotion-bundle ChaiVsIronV4 output/chunks/part2.mp4 --frames=628-941 --gl=angle --concurrency=2 --muted --image-format=jpeg --jpeg-quality=90
npx remotion render .remotion-bundle ChaiVsIronV4 output/chunks/part3.mp4 --frames=942-1252 --gl=angle --concurrency=2 --muted --image-format=jpeg --jpeg-quality=90
printf "file '%s'\n" part0.mp4 part1.mp4 part2.mp4 part3.mp4 > output/chunks/concat.txt
ffmpeg -y -f concat -safe 0 -i output/chunks/concat.txt -c:v copy output/chai_vs_iron_v4_silent.mp4

# 5. Final -14 LUFS VO + -21 dB ducked BGM + -12 dB SFX mux
ffmpeg -y -i output/chai_vs_iron_v4_silent.mp4 -i public/voice_track.wav -stream_loop -1 -i public/quirky_comedy.mp3 -i public/sfx_track.wav \
  -filter_complex "[1:a]asplit=2[vo_sc][vo_mix];[2:a]volume=1.0[bgm_base];[bgm_base][vo_sc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=300[bgm_ducked];[3:a]volume=-12dB[sfx];[vo_mix][bgm_ducked][sfx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[a_out]" \
  -map 0:v -map "[a_out]" -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart output/chai_vs_iron_v4_1.mp4
```

---

## 8. Immediate Next Actions When Starting the Project

1. **Optional Audio Refresh for v4.1 (once `GEMINI_API_KEY` is provided):**
   - Remove the 4 legacy `-40 dB`-trimmed clips (`line_00_chai.wav`, `line_01_chai.wav`, `line_06_iron.wav`, `line_07_iron.wav`), run `python3 scripts/generate_acting_tts.py` (which now uses the `-50 dB` + `0.03s` pad filter) and `python3 scripts/build_sfx.py`, then re-mux or re-render if durations shifted.
2. **Episode 2 / Long-Form Chapter Production:**
   - Reuse `src/characters/bible.ts`, `Nimbu3D`, `Iron3D`, `Rbc3D`, and `Chai3D` directly; verify cast updates via `CharacterSheet16x9` / `CharacterSheet9x16` before full episode rendering.

---

## 9. Starter Prompt for the New Project Conversation

```text
Read /home/antigravity/pipeline_v4_3d/PROJECT_INIT.md and /home/antigravity/pipeline_v4_3d/src/characters/bible.ts.
Keep /home/antigravity/chai-vs-iron-rigged/ untouched, use zero Edge TTS and zero 2D character drawing, and reuse the Character Bible (Nimbu3D, Iron3D, Rbc3D, Chai3D) + chunked @remotion/three rendering workflow.
First, ask me for GEMINI_API_KEY via a credential prompt if I want to re-generate the clipped opener/tail lines, or tell me you're ready to script and build Episode 2.
```
