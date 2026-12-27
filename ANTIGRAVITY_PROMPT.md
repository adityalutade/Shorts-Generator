# Antigravity Master Setup & Build Prompt — `Shorts-Generator` (Open-Source 9:16 Bilingual Engine)

Use the attached master pack (`themes/`, `cast/`, `environments/`, `episodes/ep01_chai_vs_iron/`) to refactor **`Shorts-Generator`** into a **100% free, OSI open-source, script-driven 9:16 Comedy Shorts Engine** powered ONLY by **Blender + FFmpeg + Python** (`Pillow`/`CairoSVG` + `libass` `.ass` subtitles + Rhubarb Lip Sync CLI).

> Scope lock: **9:16 Bollywood Food & Science Comedy Shorts ONLY** (no History/Mahabharat, no Remotion/Node in the active pipeline, no paid TTS/APIs). Move legacy Remotion/TypeScript files into `_legacy/` so the repo stays clean and traceable.

---

## 1. Reusable Anti-Template Theme System (`themes/`)
Import the included JSON files verbatim:
- `themes/brand_core.json`: Locked `1080×1920 @ 30 fps`, Shorts UI safe zones (`top: 180, bottom: 360, left: 70, right: 170`), `Baloo 2 ExtraBold` (+ Devanagari internal fallback only), `-14 LUFS` dialogue, `-20 dB` sidechain-ducked BGM, `-12 dB` SFX.
- Swappable mood themes: `masala_clash.json`, `body_detective.json`, `superhero_rescue.json`.

## 2. Drop-In Cast Library + Voice Lock (`cast/<char_id>/`)
Import all 5 locked characters (`chai`, `iron`, `vitamin_c`, `rbc`, `human`) with their `manifest.json` and reference images:
- **Zero procedural sculpting in Python** for characters or human anatomy.
- Support `"layered_25d"` (default for 100% reference fidelity using RGBA cropped/separated character layers with squash-and-stretch, idle bob, hop/slide motion, and anchored Rhubarb mouth swaps) AND `"glb_3d"` (optional drop-in loader for pre-made `.glb`/`.blend` models from TRELLIS.2 / InstantMesh / UniRig / MPFB2 / Z-Anatomy).
- **Locked Voices:** Bind every character to its manifest voice slot (`voice_seed_hi.wav` / `voice_seed_en.wav`), supporting `--audio-dir` (zero-key local/phone recordings + per-character FFmpeg signature presets from `manifest.json`), plus optional open-source TTS hooks (`IndicF5`/`Indic Parler-TTS` for HI; `Kokoro-82M`/`Piper` for EN).
- **Strict Rhubarb Lip-Sync:** Run `rhubarb -r phonetic -f json --extendedShapes GHX` on every line WAV. Drive Blender Shape Keys or anchored 2.5D mouth swaps (`A–H, X`), forcing closed mouth `X` whenever silent (no stuck-open RBC mouths!).

## 3. Anti-Template Director & Open-Source Overlays (`engine/`)
- `engine/director.py`: Reads `theme`, `hook_type`, and scenes from `episode.json`. Enforces **no back-to-back identical camera framings** and inserts the `0.8–1.2s` silent reaction beat. Fetches free **CC0 Poly Haven HDRIs via public API** (never any paid add-on).
- `engine/overlays_oss.py`: Generates word-timed animated `.ass` subtitles (pop-in `	` scale animation, active-word color, speaker pills, **zero orphan single words**, no overlap with top badges) + crisp transparent PNG badges (`Pillow`/`CairoSVG`), composited via FFmpeg `libass` + `overlay`.
  - **CRITICAL:** For `hi` exports, **render ONLY Roman Hinglish (`caption_text`) on screen** — NEVER render Devanagari subtitles on screen (`tts_text` Devanagari is hidden strictly for TTS pronunciation).
- `engine/audio_oss.py`: Strips dead air via `silenceremove`, caps inter-line pauses to `0.10–0.15s` (NO split pause inside Iron's *"Meri life mein ek hi bada kalesh hai — TU!"* punchline), normalizes dialogue to `-14 LUFS`, applies FFmpeg `sidechaincompress` ducking on CC0 BGM (`-20 dB`), and triggers all scripted SFX hits (`-12 dB`).

## 4. Bilingual True Dual Lip-Sync Runner (`engine/build_short.py`)
Usage:
```bash
python3 engine/build_short.py episodes/<ep_id>/episode.json [--lang hi|en|both] [--storyboard | --overlays-only | --audio-dir <dir>]
```
- `--lang both` builds **two separate 9:16 exports** from one `episode.json`:
  - `output/ep01_chai_vs_iron_hi.mp4` (Hinglish captions/badges, Hindi dialogue + Rhubarb pass)
  - `output/ep01_chai_vs_iron_en.mp4` (English captions/badges, English dialogue + Rhubarb pass)
- **True Dual Lip-Sync:** Reuse identical Blender scene geometry, camera paths, lighting, and body animation across both renders—swap **only** the Rhubarb mouth Shape Keys/planes per language.
- **Resumable chunked rendering** (per-scene chunks -> FFmpeg concat) to stay safe on cloud CPU sandboxes.
- `--overlays-only` must re-burn `.ass` captions and PNG badges in `<5s` without re-rendering Blender frames.

## 5. Episode 1 Visual Assembly (`episodes/ep01_chai_vs_iron/`)
- Match framing to the included locked plates and frame checks:
  - `scene1_human_intake.jpg`: animate glowing amber liquid stream from mouth down esophagus into stomach (`0.0–3.2s`) + subtle rising steam, then zoom smoothly into the glowing stomach dissolving into `env_stomach_lounge.jpg`.
  - `scene2_o2_bounce.jpg`: Iron intact pushing glowing `O2` crate bouncing off brown Tannin rope; Chai lounging smugly.
  - `bridge_02_03`: smooth Z-axis portal dolly from `env_stomach_lounge.jpg` to `env_bloodstream_highway.jpg`.
  - `scene_03`: RBC cleanly framed by empty docking slot (closed mouth when silent), cutback/inset to Iron & unclipped Chai.
  - `scene4_rope_snap.jpg`: Vitamin C right-of-center firing golden citrus spark bolt snapping the Tannin rope; Iron (`Fe` + `O2` crate) left, Chai panicked right (unobstructed).
  - `env_outro_clock_12_to_1.jpg`: blank analog clock with **strictly 12 -> 1** wedge (no baked text, zero `1-HOUR CAP` typo!); cut cleanly right after Chai's final line (~0:39, NO dead air).
- Optional prep: softly mask/inpaint the faint bottom-right sparkle mark (~90×90px corner inside Shorts UI area) on generated plates.

## First Step Required
**Run `/plan` first** so I can inspect the refactored directory layout, `_legacy/` archival plan, font/Rhubarb/Blender setup, and **1-frame-per-scene storyboard contact sheets** before running the full dual-language render.
