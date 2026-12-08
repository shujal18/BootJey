#!/usr/bin/env python3
"""Generate the Tauri application icons from a single vector-style drawing.

Run from the repository root:

    python3 desktop/scripts/generate-icons.py

Requires Pillow (PIL). The output is committed so a normal build does not need
Python or Pillow.
"""

from __future__ import annotations

import struct
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "src-tauri" / "icons"
SUPERSAMPLE = 4


def make_icon(size: int) -> Image.Image:
    scale = SUPERSAMPLE
    canvas = size * scale
    image = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    radius = int(canvas * 0.28)
    # Vertical blue gradient, drawn line by line inside a rounded mask.
    gradient = Image.new("RGBA", (canvas, canvas))
    gradient_draw = ImageDraw.Draw(gradient)
    for y in range(canvas):
        t = y / max(1, canvas - 1)
        r = round(59 + (29 - 59) * t)
        g = round(130 + (78 - 130) * t)
        b = round(246 + (216 - 246) * t)
        gradient_draw.line([(0, y), (canvas, y)], fill=(r, g, b, 255))
    mask = Image.new("L", (canvas, canvas), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, canvas - 1, canvas - 1], radius=radius, fill=255)
    image.paste(gradient, (0, 0), mask)

    def p(x: float, y: float) -> tuple[int, int]:
        return (round(x * canvas), round(y * canvas))

    stroke = max(2, round(canvas * 0.062))
    white = (255, 255, 255, 255)

    # USB trident.
    draw.line([p(0.5, 0.82), p(0.5, 0.22)], fill=white, width=stroke)
    draw.line([p(0.5, 0.52), p(0.36, 0.41)], fill=white, width=stroke)
    draw.line([p(0.5, 0.52), p(0.64, 0.41)], fill=white, width=stroke)

    # Arrow head at the top.
    draw.line([p(0.5, 0.22), p(0.425, 0.30)], fill=white, width=stroke)
    draw.line([p(0.5, 0.22), p(0.575, 0.30)], fill=white, width=stroke)

    # Filled contact at the bottom.
    r = canvas * 0.06
    cx, cy = p(0.5, 0.825)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=white)

    # Square on the left branch.
    s = canvas * 0.058
    sx, sy = p(0.355, 0.40)
    draw.rounded_rectangle([sx - s, sy - s, sx + s, sy + s], radius=max(1, round(s * 0.25)), fill=white)

    # Circle on the right branch.
    r = canvas * 0.064
    cx, cy = p(0.655, 0.40)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=white)

    return image.resize((size, size), Image.LANCZOS)


def write_png(path: Path, size: int) -> None:
    make_icon(size).save(path, format="PNG")


def make_icns(path: Path) -> None:
    entries = [
        (b"icp4", 16),
        (b"icp5", 32),
        (b"icp6", 64),
        (b"ic07", 128),
        (b"ic08", 256),
        (b"ic09", 512),
        (b"ic10", 1024),
        (b"ic11", 32),
        (b"ic12", 64),
        (b"ic13", 256),
        (b"ic14", 512),
    ]
    import io

    body = b""
    for kind, size in entries:
        buffer = io.BytesIO()
        make_icon(size).save(buffer, format="PNG")
        data = buffer.getvalue()
        body += kind + struct.pack(">I", len(data) + 8) + data

    with path.open("wb") as handle:
        handle.write(b"icns" + struct.pack(">I", len(body) + 8) + body)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    write_png(OUT / "32x32.png", 32)
    write_png(OUT / "128x128.png", 128)
    write_png(OUT / "128x128@2x.png", 256)
    write_png(OUT / "icon.png", 512)
    write_png(OUT / "icon-1024.png", 1024)

    # Windows multi-resolution ICO.
    make_icon(256).save(
        OUT / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )

    # macOS ICNS assembled from PNG representations (10.7+).
    make_icns(OUT / "icon.icns")

    print(f"Wrote icons to {OUT}")


if __name__ == "__main__":
    main()
