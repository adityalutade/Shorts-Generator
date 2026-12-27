"""Lock approved characters, visual rigs, voice_lock profiles, and sample voice clips into repo-root cast_v6/
and .agents/skills/bollywood-cast-bible/SKILL.md so all future episodes reuse the exact approved cast.
"""

import json
import shutil
from pathlib import Path

PIPELINE_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = PIPELINE_ROOT.parent
CAST_DIR = REPO_ROOT / "cast_v6"
SKILL_DIR = REPO_ROOT / ".agents" / "skills" / "bollywood-cast-bible"


def main():
    (CAST_DIR / "components").mkdir(parents=True, exist_ok=True)
    (CAST_DIR / "references").mkdir(parents=True, exist_ok=True)
    (CAST_DIR / "voice_refs").mkdir(parents=True, exist_ok=True)
    SKILL_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Copy canonical bible_v6.json & bible_v6.ts
    shutil.copy2(PIPELINE_ROOT / "characters" / "bible_v6.json", CAST_DIR / "bible_v6.json")
    shutil.copy2(PIPELINE_ROOT / "characters" / "bible_v6.ts", CAST_DIR / "bible_v6.ts")

    # 2. Copy approved visual reference images
    for img in (PIPELINE_ROOT / "references").glob("*"):
        if img.is_file():
            shutil.copy2(img, CAST_DIR / "references" / img.name)

    # 3. Copy approved 3D character components
    for comp in ("ChaiBollywood3D.tsx", "IronBollywood3D.tsx", "VitaminCBollywood3D.tsx", "RbcBollywood3D.tsx"):
        src = PIPELINE_ROOT / "src" / "components" / comp
        if src.exists():
            shutil.copy2(src, CAST_DIR / "components" / comp)

    # 4. Archive one clean approved reference WAV per character for voice continuity checks
    tl = json.loads((PIPELINE_ROOT / "src" / "timeline.json").read_text(encoding="utf-8"))
    saved_voices = {}
    for seg in tl["vo_segments"]:
        cid = seg["char"]
        if cid not in saved_voices:
            src_wav = PIPELINE_ROOT / seg["wav"]
            if src_wav.exists():
                dst_wav = CAST_DIR / "voice_refs" / f"{cid}_ref.wav"
                shutil.copy2(src_wav, dst_wav)
                saved_voices[cid] = str(dst_wav.relative_to(REPO_ROOT))

    # 5. Write repo skill so every future session automatically loads the approved cast & voices
    bible = json.loads((CAST_DIR / "bible_v6.json").read_text(encoding="utf-8"))
    lines = [
        "---",
        "name: bollywood-cast-bible",
        "description: Locked approved visual rigs, material tokens, and exact Gemini TTS voice profiles for Chai, Iron, Vitamin C, and RBC across all future Shorts-Generator episodes.",
        "---",
        "# Approved Bollywood Cast Bible (`cast_v6/`)",
        "",
        "ALWAYS import characters and voice profiles from `cast_v6/bible_v6.json` and `cast_v6/components/` for future episodes. Never redesign faces, colors, accessories, or switch Gemini voice names.",
        "",
        "| Character | Component | Gemini Voice (`model` / `temp`) | Acting Style | Voice Ref |",
        "|---|---|---|---|---|",
    ]
    comp_map = {
        "chai": "ChaiBollywood3D.tsx",
        "iron": "IronBollywood3D.tsx",
        "vitamin_c": "VitaminCBollywood3D.tsx",
        "rbc": "RbcBollywood3D.tsx",
    }
    for cid in ("chai", "iron", "vitamin_c", "rbc"):
        spec = bible["characters"][cid]
        vl = spec["voice_lock"]
        vref = saved_voices.get(cid, "N/A")
        lines.append(
            f"| `{cid}` | `cast_v6/components/{comp_map[cid]}` | `{vl['gemini_voice']}` (`{vl['gemini_model']}`, `temp={vl['temperature']}`) | {vl['acting_prompt']} | `{vref}` |"
        )
    (SKILL_DIR / "SKILL.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"LOCKED approved cast, rigs, and voices -> {CAST_DIR} and {SKILL_DIR / 'SKILL.md'}")


if __name__ == "__main__":
    main()
