"""Minimal safe-zone cinema overlays: Roman Hinglish / English .ass pop captions + CairoSVG top badges."""

from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path
from typing import Any

import cairosvg

ROOT = Path(__file__).resolve().parent.parent


def _assert_no_devanagari(text: str, context: str) -> None:
    if re.search(r"[\u0900-\u097F]", text):
        raise ValueError(f"Devanagari forbidden on screen in {context}: {text!r}")


def _hex_to_ass(hex_color: str, alpha: str = "00") -> str:
    h = hex_color.lstrip("#")
    r, g, b = h[0:2], h[2:4], h[4:6]
    return f"&H{alpha}{b}{g}{r}".upper()


def _fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def _chunk_words_no_orphan(words: list[str], chunk_size: int = 4) -> list[list[str]]:
    """Split words cleanly so final chunk always has >= 3 words whenever total words >= 5."""
    n = len(words)
    if n <= 5:
        return [words]

    chunks: list[list[str]] = []
    i = 0
    while i < n:
        rem = n - i
        if rem <= 5:
            chunks.append(words[i:])
            break
        if rem in (6, 7):
            # 6 -> 3+3, 7 -> 4+3 (guaranteeing >=3 words on final chunk)
            take = 3 if rem == 6 else 4
            chunks.append(words[i : i + take])
            chunks.append(words[i + take :])
            break
        take = min(chunk_size, rem)
        # Never leave a 1- or 2-word tail on the next iteration
        if 1 <= rem - take <= 2:
            take = rem - 3
        chunks.append(words[i : i + take])
        i += take
    return chunks


def generate_ass_subtitles(
    timeline: dict[str, Any],
    theme_data: dict[str, Any],
    brand_core: dict[str, Any],
    out_ass: Path,
) -> Path:
    lang = timeline["lang"]
    cap = theme_data.get("caption_style", {})
    safe = brand_core.get("shorts_ui_safe_zone_px", {})

    font_family = "Baloo 2"
    font_size = int(cap.get("font_size", 68))
    base_ass = _hex_to_ass(cap.get("base_color", "#FFFFFF"))
    active_ass = _hex_to_ass(cap.get("active_word_color", "#FFD43B"))
    outline_ass = _hex_to_ass(cap.get("outline_color", "#141414"))
    outline_w = int(cap.get("outline_width", 6))
    margin_v = max(int(cap.get("margin_v", 380)), int(safe.get("bottom", 360)) + 20)
    margin_l = int(cap.get("margin_l", safe.get("left", 70)))
    margin_r = int(cap.get("margin_r", safe.get("right", 170)))
    pop_tag = cap.get("pop_animation_ass", r"\t(0,90,\fscx112\fscy112)\t(90,180,\fscx100\fscy100)")

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,{font_family},{font_size},{base_ass},{active_ass},{outline_ass},&H96000000,-1,0,0,0,100,100,0,0,1,{outline_w},2,2,{margin_l},{margin_r},{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events: list[str] = []
    for line in timeline.get("lines", []):
        text = line["caption_text"].strip()
        if lang == "hi":
            _assert_no_devanagari(text, f"caption {line['line_id']}")

        words = text.split()
        if not words:
            continue

        chunks = _chunk_words_no_orphan(words, chunk_size=4)
        total_chars = sum(len(w) for w in words) or 1
        t_cur = float(line["start"])
        total_dur = max(0.3, float(line["duration"]))

        for ch in chunks:
            ch_chars = sum(len(w) for w in ch) or 1
            ch_dur = total_dur * (ch_chars / total_chars)
            ch_end = min(float(line["end"]), t_cur + ch_dur)

            # Word-timed active highlight + pop cleanly decluttered (no SpeakerTag box above captions)
            w_cur = t_cur
            for wi, word in enumerate(ch):
                w_dur = (ch_end - t_cur) * ((len(word) or 1) / ch_chars)
                w_end = ch_end if wi == len(ch) - 1 else min(ch_end, w_cur + w_dur)
                rendered = []
                for j, tok in enumerate(ch):
                    if j == wi:
                        rendered.append(f"{{\\1c{active_ass}{pop_tag}}}{tok}{{\\1c{base_ass}}}")
                    else:
                        rendered.append(tok)
                events.append(
                    f"Dialogue: 2,{_fmt_ass_time(w_cur)},{_fmt_ass_time(w_end)},Caption,,0,0,0,,"
                    f"{{\\an2}}{' '.join(rendered)}"
                )
                w_cur = w_end

            t_cur = ch_end

    out_ass.parent.mkdir(parents=True, exist_ok=True)
    out_ass.write_text(header + "\n".join(events) + "\n", encoding="utf-8")
    return out_ass


def render_top_badge_png(text: str, theme_data: dict[str, Any], out_png: Path, lang: str) -> Path:
    """Render minimal rounded pill badge cleanly via CairoSVG strictly sized for top safe zone."""
    if lang == "hi":
        _assert_no_devanagari(text, "top badge")
    bstyle = theme_data.get("badge_style", {})
    accent = bstyle.get("accent_color", "#FF8C1A")
    bg = bstyle.get("secondary_color", "#0F172A")
    fg = bstyle.get("text_color", "#FFFFFF")

    safe_text = (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    font_size = 30 if len(text) <= 26 else 25
    width = min(820, max(320, int(len(text) * (font_size * 0.60) + 74)))
    height = 76
    rx = height // 2

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">
  <rect x="3" y="3" width="{width-6}" height="{height-6}" rx="{rx}" ry="{rx}"
        fill="{bg}" fill-opacity="0.88" stroke="{accent}" stroke-width="4"/>
  <text x="{width/2}" y="{height/2 + font_size*0.34}"
        font-family="Baloo 2, Noto Sans, DejaVu Sans, sans-serif"
        font-weight="800" font-size="{font_size}"
        fill="{fg}" text-anchor="middle">{safe_text}</text>
</svg>"""
    out_png.parent.mkdir(parents=True, exist_ok=True)
    cairosvg.svg2png(bytestring=svg.encode("utf-8"), write_to=str(out_png))
    return out_png


def burn_overlays(
    video_in: Path,
    audio_in: Path,
    timeline: dict[str, Any],
    theme_data: dict[str, Any],
    brand_core: dict[str, Any],
    out_mp4: Path,
) -> Path:
    """Burn minimal top safe-zone badges + Roman Hinglish/English .ass pop captions + mux final audio."""
    lang = timeline["lang"]
    ep_id = timeline["episode_id"]
    ov_dir = ROOT / "work" / ep_id / "overlays" / lang
    ov_dir.mkdir(parents=True, exist_ok=True)

    ass_path = generate_ass_subtitles(timeline, theme_data, brand_core, ov_dir / "captions.ass")
    safe = brand_core.get("shorts_ui_safe_zone_px", {})
    top_y = int(safe.get("top", 180)) + 16
    safe_center_x = int(safe.get("left", 70) + (1080 - safe.get("left", 70) - safe.get("right", 170)) // 2)

    badge_inputs: list[str] = []
    filter_steps: list[str] = []
    cur_label = "[0:v]"
    idx = 2

    for sc in timeline.get("scenes", []):
        btext = (sc.get("badge") or "").strip()
        if not btext:
            continue
        b_png = render_top_badge_png(btext, theme_data, ov_dir / f"badge_{sc['scene_id']}.png", lang)
        badge_inputs.extend(["-i", str(b_png)])
        st = max(0.0, float(sc["start"]) + 0.08)
        en = max(st + 0.4, float(sc["end"]) - 0.08)
        nxt = f"[vb{idx}]"
        filter_steps.append(
            f"{cur_label}[{idx}:v]overlay=x={safe_center_x}-overlay_w/2:y={top_y}:enable='between(t,{st:.3f},{en:.3f})'{nxt}"
        )
        cur_label = nxt
        idx += 1

    ass_esc = str(ass_path).replace("\\", "\\\\").replace(":", "\\:")
    filter_steps.append(f"{cur_label}ass='{ass_esc}'[vout]")

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", str(video_in),
            "-i", str(audio_in),
            *badge_inputs,
            "-filter_complex", ";".join(filter_steps),
            "-map", "[vout]", "-map", "1:a",
            "-t", f"{timeline['total_duration']:.3f}",
            "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart",
            str(out_mp4),
        ],
        check=True,
    )
    return out_mp4
