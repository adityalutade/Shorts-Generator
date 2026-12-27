"""Compose 1080x1350 2x2 character lock contact sheet from Blender Cycles renders."""

import os
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RENDERS_DIR = ROOT / "assets" / "renders"
OUT_SHEET = Path(sys.argv[1]) if len(sys.argv) > 1 else (ROOT / "output" / "char_lock_sheet_v2.png")


def main():
    sheet = Image.new("RGB", (1080, 1350), (222, 227, 234))
    draw = ImageDraw.Draw(sheet)

    specs = [
        ("chai", "CHAI", "Fluted Glass · Wayfarers · Gold Watch", (120, 53, 15), (245, 158, 11), (0, 0)),
        ("iron", "IRON", "Riveted Steel · Gold Fe · Leather Boots", (51, 65, 85), (148, 163, 184), (540, 0)),
        ("vitamin_c", "VITAMIN C", "Dimpled Lemon · C Clasp · Green Cape", (21, 128, 61), (253, 224, 71), (0, 675)),
        ("rbc", "RBC", "Biconcave Cell · Worried Brows · Clipboard", (159, 18, 57), (251, 113, 133), (540, 675)),
    ]

    font_path = "/usr/share/fonts/truetype/montserrat/Montserrat-Black.ttf"
    if not os.path.exists(font_path):
        font_path = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    f_title = ImageFont.truetype(font_path, 25)
    f_sub = ImageFont.truetype(font_path, 15)

    for cid, title, sub, bg_col, bd_col, (ox, oy) in specs:
        im = Image.open(RENDERS_DIR / f"{cid}_studio.png").convert("RGB")
        sheet.paste(im, (ox, oy))

        tw = draw.textlength(title, font=f_title)
        pw = int(tw + 44)
        px0 = ox + (540 - pw) // 2
        py0 = oy + 18
        draw.rounded_rectangle([px0, py0, px0 + pw, py0 + 40], radius=20, fill=bg_col, outline=bd_col, width=3)
        draw.text((ox + 270, py0 + 20), title, font=f_title, fill=(255, 255, 255), anchor="mm")
        draw.text((ox + 270, py0 + 54), sub, font=f_sub, fill=(55, 65, 81), anchor="mm")

    draw.line([(540, 0), (540, 1350)], fill=(148, 163, 184), width=3)
    draw.line([(0, 675), (1080, 675)], fill=(148, 163, 184), width=3)
    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SHEET)
    print(f"Saved 1080p 2x2 sheet -> {OUT_SHEET}")


if __name__ == "__main__":
    main()
