"""Draws the home screen icons: the lowercase b of the IBM VGA font, outlined, on diagonal palette stripes.
Run: python tools/icons/build.py [phosphor | ember] (needs Pillow; phosphor is the default and the one in use).
Writes the .png files named in index.html and manifest.webmanifest to the repo root. The art is 30x30 and only
ever scaled by whole numbers, so every size stays sharp; phones round off the corners themselves."""
import os
import sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')

# stripes from top left to bottom right, the letter, its outline, and whether the stripes meet in a checkerboard
DESIGNS = {
    'phosphor': (('#99ff99', '#33ff33', '#00ac00', '#007800', '#004400'), '#ffffff', '#000000', True),
    'ember': (('#ffc93c', '#f07a1c', '#dc3a2a', '#5b8def', '#2b5fa8'), '#f4f7ff', '#1d3f8f', False),   # Ice and ember
}

# file, size, screen pixels per art pixel. Android may crop "maskable" to a circle, so there the letter is smaller.
FILES = [('apple-touch-icon.png', 180, 6), ('icon-192.png', 192, 6), ('icon-512.png', 512, 16), ('icon-maskable.png', 512, 12)]

B = ['###....',
     '.##....',
     '.##....',
     '.####..',
     '.##.##.',
     '.##..##',
     '.##..##',
     '.##..##',
     '.##..##',
     '.#####.']
LETTER = {(4 + x, 2 + y) for y, row in enumerate(B) for x, c in enumerate(row) if c == '#'}   # in 2x2 pixel cells
OUTLINE = {(x + i, y + j) for x, y in LETTER for i in (-1, 0, 1) for j in (-1, 0, 1)} - LETTER


def stripe(x, y, dither):
    if not dither:
        return max(0, min(4, (x // 2 + y // 2) // 6))
    u = max(0, min(4, (x + y + 0.5) / 59 * 5 - 0.5))
    i = min(3, int(u))
    return i + int(u - i > 0.7 or (u - i > 0.3 and (x + y) % 2 == 0))


def draw(design, size, scale):
    """The art in the middle; the stripes run on to the edges."""
    stripes, letter, outline, dither = DESIGNS[design]
    margin = -(-(size - 30 * scale) // (2 * scale))
    n = 30 + 2 * margin
    im = Image.new('RGB', (n, n))
    for py in range(n):
        for px in range(n):
            x, y = px - margin, py - margin
            cell = (x // 2, y // 2)
            color = letter if cell in LETTER else outline if cell in OUTLINE else stripes[stripe(x, y, dither)]
            im.putpixel((px, py), tuple(int(color[k:k + 2], 16) for k in (1, 3, 5)))
    cut = (n * scale - size) // 2
    return im.resize((n * scale, n * scale), Image.NEAREST).crop((cut, cut, cut + size, cut + size))


if __name__ == '__main__':
    design = sys.argv[1] if len(sys.argv) > 1 else 'phosphor'
    for name, size, scale in FILES:
        draw(design, size, scale).save(os.path.join(ROOT, name), optimize=True)
