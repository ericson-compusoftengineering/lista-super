# /// script
# requires-python = ">=3.12"
# dependencies = [
#     "pillow>=13.0.0",
# ]
# ///
"""Make the Lista Super app icons in docs/icons/.

Run from the repository folder:  uv run tools/make_icons.py
uv reads the package list above (and make_icons.py.lock for the exact versions)
and sets up a temporary environment; no project or .venv folder is needed.

Draws a white checklist (two ticked boxes, one empty) on green.
- icon-192.png, icon-512.png: rounded square, for browsers and desktops.
- icon-maskable-512.png: full square; Android cuts it to its own shape, so the
  drawing stays inside the central safe circle (80 % of the width).
"""

from pathlib import Path

from PIL import Image, ImageDraw

GREEN = (46, 125, 50, 255)
WHITE = (255, 255, 255, 255)
OUT = Path(__file__).resolve().parent.parent / "docs" / "icons"
SUPERSAMPLE = 4  # draw 4x bigger, then shrink, for smooth edges


def draw_icon(size: int, maskable: bool) -> Image.Image:
    w = size * SUPERSAMPLE
    img = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if maskable:
        d.rectangle([0, 0, w, w], fill=GREEN)
        box = w * 0.56  # corners of the drawing stay inside the safe circle
    else:
        d.rounded_rectangle([0, 0, w - 1, w - 1], radius=int(w * 0.22), fill=GREEN)
        box = w * 0.66

    x0 = (w - box) / 2
    y0 = (w - box) / 2
    row_h = box / 3
    lw = max(1, round(box * 0.04))  # line width

    for row in range(3):
        cy = y0 + row_h * (row + 0.5)
        bs = row_h * 0.72  # checkbox size
        bx, by = x0, cy - bs / 2
        d.rounded_rectangle([bx, by, bx + bs, by + bs], radius=bs * 0.2, outline=WHITE, width=lw)
        if row < 2:  # ticks on the first two rows
            tick = [(bx + bs * 0.22, by + bs * 0.52), (bx + bs * 0.44, by + bs * 0.74), (bx + bs * 0.80, by + bs * 0.26)]
            d.line(tick, fill=WHITE, width=lw, joint="curve")
        lx0 = bx + bs + box * 0.1
        d.rounded_rectangle([lx0, cy - lw / 2, x0 + box, cy + lw / 2], radius=lw / 2, fill=WHITE)

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, size, maskable in [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-maskable-512.png", 512, True),
    ]:
        draw_icon(size, maskable).save(OUT / name)
        print("wrote", OUT / name)


if __name__ == "__main__":
    main()
