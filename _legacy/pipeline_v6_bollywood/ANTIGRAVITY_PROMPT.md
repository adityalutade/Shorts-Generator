# Antigravity Build Prompt — `pipeline_v6_bollywood/`

Use the attached character reference sheets (`references/`), locked Character Bible (`characters/bible_v6.json`), and detailed scene script (`script/ep01_chai_vs_iron_script.json`) to build **`pipeline_v6_bollywood/`** (leave all previous pipelines untouched).

## Strict Creative & Technical Rules
1. **Mini Bollywood Comedy Vibe:**
   - Not a lecture! Use fast-paced Tapori swagger, Tom & Jerry slapstick bounces, dramatic zoom-ins, eye-roll/facepalm reactions, and snappy timing (gag/reaction every 3–4s).
2. **Exact Character Consistency:**
   - Load `chai`, `iron`, `vitamin_c`, and `rbc` exclusively from `characters/bible_v6.json` and match the visual identity in `references/*.jpg`.
   - Keep `Iron` (dietary non-heme iron) distinct from `RBC` (red blood cell).
3. **Seamless Scene 2 -> 3 Transition:**
   - Share the `ABSORPTION GATE` tunnel coordinate space between the stomach lounge and bloodstream highway so the camera dollies smoothly along the Z-axis at `0:14–0:15`.
4. **Audio, Lip Sync & Mobile-Safe Render:**
   - Separate `caption_text` (safe zone above YouTube Shorts UI) from `tts_text` (phonetic Devanagari).
   - Support `--audio-dir` (zero API keys) and resumable chunked renders + FFmpeg concat + sidechain-ducked BGM (`-18 to -22 dB`) + SFX hits listed in the script.
   - Output final video to `output/chai_vs_iron_v6_bollywood.mp4`.
5. **Science Guardrails:**
   - Show Chai *slowing/reducing* non-heme iron absorption. NEVER depict Chai destroying iron, blocking blood vessels, or causing instant anemia.

Run `/plan` first so I can review the scene layout and character setup before full render.
