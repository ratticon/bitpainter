"""Draws the home screen icons: the toolbar's paintbrush pulling the four shade blocks behind it.
Run: python tools/icons/build.py (needs Pillow). Writes the .png files named in index.html and
manifest.webmanifest to the repo root. The art is 30x30 and only ever scaled by whole numbers, so every
size stays sharp; the rest of each picture is plain black, which phones round off themselves."""
import os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
BLACK, GREEN, DARK = (0, 0, 0), (4, 236, 4), (0, 150, 0)
AMBER, STEEL, SHINE = (255, 176, 32), (150, 160, 150), (230, 255, 230)

# file, size, screen pixels per art pixel. Android may crop "maskable" to a circle, so that one has a wide margin.
FILES = [('apple-touch-icon.png', 180, 6), ('icon-192.png', 192, 6), ('icon-512.png', 512, 16), ('icon-maskable.png', 512, 12)]


def art():
    im = Image.new('RGB', (30, 30), BLACK)
    d = ImageDraw.Draw(im)

    def box(x, y, w, h, c):
        d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
    box(17, 3, 6, 9, AMBER)             # handle, with a hole to hang it by
    box(19, 5, 2, 2, BLACK)
    box(14, 12, 12, 4, STEEL)           # ferrule
    box(14, 13, 12, 1, SHINE)
    box(14, 16, 12, 4, GREEN)           # bristles
    for x in (16, 19, 22):
        box(x, 17, 1, 3, DARK)
    for y in range(20, 26):             # the stroke: light, medium, dark shade, solid
        for x in range(3, 27):
            corner = x % 2 == 0 and y % 2 == 0
            if corner if x < 7 else (x + y) % 2 == 0 if x < 11 else not corner if x < 15 else True:
                im.putpixel((x, y), GREEN)
    return im


if __name__ == '__main__':
    a = art()
    for name, size, scale in FILES:
        im = Image.new('RGB', (size, size), BLACK)
        m = (size - 30 * scale) // 2
        im.paste(a.resize((30 * scale, 30 * scale), Image.NEAREST), (m, m))
        im.save(os.path.join(ROOT, name), optimize=True)
