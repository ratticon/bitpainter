"""Shared tools for the green title screens (titles.py): pictures drawn at 640x400, then turned into 80x50 PC text mode."""
import math, random
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from machine import Screen

# Black, a ramp up to the app's own green (slot 8) and on to white, and the amber of the toolbar icons.
# 7, 14 and 15 are the colors the app's title screen code uses for its own lines.
PAL = ['#000000', '#031a05', '#05300a', '#074a0e', '#096a12', '#0a8c14', '#07b80c', '#7aa67a',
       '#04ec04', '#6cff58', '#beffaa', '#5c3400', '#a45a08', '#ff9a1c', '#ffd23c', '#ffffff']
RGB = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in PAL]
K, G1, G2, G3, G4, G5, G6, GRAY, NEON, LIME, PALE, UMBER, BROWN, ORANGE, AMBER, WHITE = RGB
RAMP = [K, G1, G2, G3, G4, G5, G6, NEON, LIME, PALE, WHITE]


def ramp(t):
    """0 black ... 0.7 the app's green ... 1 white, in between too (the matcher dithers it)."""
    t = max(0, min(0.9999, t)) * 10
    a, b, f = RAMP[int(t)], RAMP[int(t) + 1], t % 1
    return tuple(round(p + (q - p) * f) for p, q in zip(a, b))


class Pic:
    def __init__(self):
        self.im = Image.new('RGB', (640, 400), K)
        self.d = ImageDraw.Draw(self.im)

    def p(self, c, *pts): self.d.polygon(pts, fill=c)
    def r(self, c, x0, y0, x1, y1): self.d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=c)
    def e(self, c, x, y, rx, ry): self.d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=c)

    def l(self, c, w, *pts, round_ends=True):
        self.d.line(pts, fill=c, width=w, joint='curve')
        if round_ends:
            for x, y in (pts[0], pts[-1]):
                self.e(c, x, y, w / 2 - 0.5, w / 2 - 0.5)

    def shade(self, f, box=(0, 0, 640, 360), mask=None):
        """Colors every 4x4 square with f(x, y): a color, a ramp value or None."""
        px = mask.load() if mask else None
        for y in range(box[1], box[3], 4):
            for x in range(box[0], box[2], 4):
                if px and not px[x + 1, y + 1]:
                    continue
                c = f(x + 2, y + 2)
                if c is not None:
                    self.r(c if isinstance(c, tuple) else ramp(c), x, y, x + 4, y + 4)

    def fill(self, mask, c, dx=0, dy=0):
        if dx or dy:
            mask = shift(mask, dx, dy)
        self.im.paste(c, (0, 0), mask)

    def sprite(self, rows, x, y, k=4, colors=None, flip=False):
        cs = {'k': K, '1': G1, '2': G2, '3': G3, '4': G4, '5': G5, '6': G6, 'n': NEON, 'l': LIME, 'p': PALE,
              'w': WHITE, 'u': UMBER, 'b': BROWN, 'o': ORANGE, 'y': AMBER, 'g': GRAY, **(colors or {})}
        for j, row in enumerate(rows):
            for i, c in enumerate(row[::-1] if flip else row):
                if c in cs:
                    self.r(cs[c], x + i * k, y + j * k, x + i * k + k, y + j * k + k)


def shift(m, dx, dy):
    out = Image.new('L', m.size)
    out.paste(m, (dx, dy))
    return out


def grow(m, n):
    """The mask, n pixels fatter all round (n even)."""
    return m.filter(ImageFilter.MaxFilter(2 * n + 1)) if n > 0 else m.filter(ImageFilter.MinFilter(-2 * n + 1))


def coarse(m):
    """The mask on the 4-pixel grid that half blocks can draw."""
    return m.resize((160, 100), Image.BOX).point(lambda v: 255 if v > 127 else 0).resize((640, 400), Image.NEAREST)


# ---------------------------------------------------------------- letters: heavy, square cut, 14 units high
def _box(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


SLAB = {
    'B': (9.4, [(0, 0), (7.4, 0), (9.2, 1.8), (9.2, 5.6), (8, 7), (9.4, 8.4), (9.4, 12.2), (7.6, 14), (0, 14)], [_box(3.4, 2.9, 6, 5.5), _box(3.4, 8.4, 6.1, 11.1)]),
    'I': (3.6, _box(0, 0, 3.6, 14), []),
    'T': (10, [(0, 0), (10, 0), (10, 3.4), (6.8, 3.4), (6.8, 14), (3.2, 14), (3.2, 3.4), (0, 3.4)], []),
    'P': (9.4, [(0, 0), (7.4, 0), (9.4, 2), (9.4, 7.4), (7.4, 9.4), (3.5, 9.4), (3.5, 14), (0, 14)], [_box(3.5, 3, 6, 6.4)]),
    'A': (10, [(2.9, 0), (7.1, 0), (10, 14), (6.6, 14), (6.1, 11.2), (3.9, 11.2), (3.4, 14), (0, 14)], [[(4.8, 3.6), (5.2, 3.6), (5.8, 8.4), (4.2, 8.4)]]),
    'N': (10, [(0, 0), (3.3, 0), (6.6, 6.8), (6.6, 0), (10, 0), (10, 14), (6.8, 14), (3.4, 7.2), (3.4, 14), (0, 14)], []),
    'E': (8.2, [(0, 0), (8.2, 0), (8.2, 3.2), (3.5, 3.2), (3.5, 5.4), (7.4, 5.4), (7.4, 8.4), (3.5, 8.4), (3.5, 10.8), (8.2, 10.8), (8.2, 14), (0, 14)], []),
    'R': (9.8, [(0, 0), (7.4, 0), (9.4, 2), (9.4, 6.8), (7.8, 8.6), (9.8, 14), (6.2, 14), (4.7, 9.2), (3.5, 9.2), (3.5, 14), (0, 14)], [_box(3.5, 3, 6, 6.2)]),
}
# The same letters as the line down the middle of a stroke, for round or painted ones (10 x 14).
LINE = {
    'B': (8, [[(0, 0), (0, 14)], [(0, 0), (5, 0), (7, 1.6), (7, 4.6), (5, 6.6), (0, 6.6)], [(5, 6.6), (8, 8.6), (8, 12), (6, 14), (0, 14)]]),
    'I': (0, [[(0, 0), (0, 14)]]),
    'T': (9, [[(0, 0), (9, 0)], [(4.5, 0), (4.5, 14)]]),
    'P': (7.5, [[(0, 14), (0, 0), (5, 0), (7.5, 2), (7.5, 5.6), (5, 7.8), (0, 7.8)]]),
    'A': (9, [[(0, 14), (4.5, 0), (9, 14)], [(1.8, 9.4), (7.2, 9.4)]]),
    'N': (8, [[(0, 14), (0, 0), (8, 14), (8, 0)]]),
    'E': (7, [[(7, 0), (0, 0), (0, 14), (7, 14)], [(0, 6.8), (6, 6.8)]]),
    'R': (8, [[(0, 14), (0, 0), (5, 0), (7.5, 2), (7.5, 5), (5, 7.2), (0, 7.2)], [(4, 7.2), (8, 14)]]),
}


def _fine(poly, close=True):
    out = []
    for a, b in zip(poly, poly[1:] + (poly[:1] if close else [])):
        out += [(a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8) for i in range(8)]
    return out if close else out + [poly[-1]]


def width(word, ux, gap, letters=SLAB):
    return sum(letters[c][0] + gap for c in word) * ux - gap * ux


def slab(word, x, y, ux, uy, gap=1.2, warp=None, only=None):
    """The word as a mask. warp(x, y) moves every point, for arches and perspective."""
    m = Image.new('L', (640, 400)); d = ImageDraw.Draw(m)
    warp = warp or (lambda a, b: (a, b))
    for i, c in enumerate(word):
        w, outer, holes = SLAB[c]
        if only is None or i == only:
            for poly, v in [(outer, 255)] + [(h, 0) for h in holes]:
                d.polygon([warp(x + a * ux, y + b * uy) for a, b in _fine(poly)], fill=v)
        x += (w + gap) * ux
    return m


def bevel(pic, m, face, light, dark, n=4):
    """A cut-metal look: a lit rim above and left, a dark one below and right."""
    pic.fill(m, face) if isinstance(face, tuple) else pic.shade(face, mask=m)
    pic.fill(ImageChops.subtract(m, shift(m, -n, -n)), dark)
    pic.fill(ImageChops.subtract(m, shift(m, n, n)), light)


def bristles(pic, at, k=1.0, wet=AMBER, dark=ORANGE):
    """The toolbar's wide decorator's brush. at(u, v): u along it from the tips to the handle's end (0-200), v across (-32 to 32)."""
    q = lambda c, *uv: pic.p(c, *[at(*t) for t in uv])
    q(wet, (0, -26), (10, -31), (60, -29), (60, 29), (12, 31), (-6, 24), (6, 14), (-8, 6), (2, -4), (-6, -14))
    for v in (-18, -6, 6, 18):
        q(dark, (14, v), (56, v - 1), (56, v + 3), (14, v + 4))
    q(GRAY, (60, -31), (84, -31), (84, 31), (60, 31))
    q(WHITE, (60, -31), (84, -31), (84, -18), (60, -18))
    q(ORANGE, (84, -26), (98, -22), (112, -10), (190, -12), (200, -6), (200, 6), (190, 12), (112, 10), (98, 22), (84, 26))
    q(AMBER, (84, -26), (98, -22), (112, -10), (190, -12), (190, -6), (112, -4), (98, -14), (84, -16))
    q(K, (180, -4), (190, -4), (190, 4), (180, 4))


def turn(x, y, deg, k=1.0):
    """For bristles(): a brush whose tips are at x, y, and which points away at this angle."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return lambda u, v: (x + (u * c - v * s) * k, y + (u * s + v * c) * k)


# ---------------------------------------------------------------- from pixels to characters
COVER = [(32, (0, 0, 0, 0)), (219, (1, 1, 1, 1)), (223, (1, 1, 0, 0)), (220, (0, 0, 1, 1)), (221, (1, 0, 1, 0)), (222, (0, 1, 0, 1))]
SHADES = [(176, 0.25), (177, 0.5), (178, 0.75)]
_known = {}


def _near(c):
    return sorted(range(16), key=lambda i: sum((a - b) ** 2 for a, b in zip(RGB[i], c)))[:3]


def _cell(q):
    if q in _known:
        return _known[q]
    use = sorted({i for c in set(q) for i in (_near(c) if c not in RGB else [RGB.index(c)])})
    dist = {(i, k): sum((a - b) ** 2 for a, b in zip(RGB[i], q[k])) for i in use for k in range(4)}
    best = (1e12,)
    for f in use:
        for b in use:
            for g, cov in COVER:
                e = sum(dist[f if v else b, k] for k, v in enumerate(cov))
                if e < best[0]:
                    best = (e, g, f, b)
            if f != b and len(set(q)) == 1 and q[0] not in RGB:            # shades are for flat, in-between tones
                gap = sum((s - t) ** 2 for s, t in zip(RGB[f], RGB[b]))
                for g, v in SHADES:
                    e = 4 * sum((s * v + t * (1 - v) - w) ** 2 for s, t, w in zip(RGB[f], RGB[b], q[0])) + gap * 0.02
                    if e < best[0]:
                        best = (e, g, f, b)
    _known[q] = best[1:]
    return best[1:]


def screen(pic, smooth=True):
    """smooth: a cell whose four quarters are almost the same tone is taken as one tone, so it can be dithered."""
    s = Screen(80, 50, 'IBM CGA 8x8', 'VGA (default)', 7, 0)
    s.palette, s.palette_name = PAL[:], 'custom'
    px = pic.im.load()
    for cy in range(50):
        for cx in range(80):
            q = []
            for qy in (0, 4):
                for qx in (0, 4):
                    seen = [px[cx * 8 + qx + i, cy * 8 + qy + j] for j in range(4) for i in range(4)]
                    top = max(set(seen), key=seen.count)
                    q.append(top)
            if smooth and len(set(q)) > 1 and not all(c in RGB for c in q):
                mean = tuple(sum(c[a] for c in q) // 4 for a in range(3))
                if max(abs(c[a] - mean[a]) for c in q for a in range(3)) < 14:
                    q = [mean] * 4
            g, f, b = _cell(tuple(q))
            s.put(cx, cy, g, f, b)
    return s


def finish(s, prompt='INSERT COIN'):
    """The lines the app draws itself, as plain text in the piece."""
    s.fill_rows = None
    for y in range(45, 50):
        for x in range(80):
            s.put(x, y, 32, 7, 0)
    s.ctext(46, prompt, 14)
    s.text(2, 48, '(C) 1993 X0PTIS', 7)
    if prompt == 'INSERT COIN': s.text(69, 48, 'CREDIT 00', 7)
    return s


def preview(s, path, scale=2, prompt='INSERT COIN'):
    """The piece the way the title screen shows it: its prompt twice as large, and the sound switch."""
    im = s.image().convert('RGB'); d = ImageDraw.Draw(im)
    d.rectangle([0, 360, 639, 399], fill=K)

    def text(t, x, y, k, c):
        for i, ch in enumerate(t):
            for n, v in enumerate(s.mask(s.uni[ch])):
                if v:
                    X, Y = x + (i * 8 + n % 8) * k, y + n // 8 * k
                    d.rectangle([X, Y, X + k - 1, Y + k - 1], fill=c)
    text(prompt, 320 - len(prompt) * 8, 362, 2, AMBER)
    text('(C) 1993 X0PTIS', 16, 388, 1, GRAY); text('CREDIT 00' if prompt == 'INSERT COIN' else '', 552, 388, 1, GRAY); text('♪ SOUND ON', 280, 388, 1, WHITE)
    im.resize((640 * scale, 400 * scale), Image.NEAREST).save(path)
    return im


def big(pic, s, text, x, y, c, k=4):
    """Text in the PC's own 8x8 letters, k pixels per dot."""
    for i, ch in enumerate(text):
        for n, v in enumerate(s.mask(s.uni[ch])):
            if v:
                pic.r(c, x + (i * 8 + n % 8) * k, y + n // 8 * k, x + (i * 8 + n % 8 + 1) * k, y + (n // 8 + 1) * k)
