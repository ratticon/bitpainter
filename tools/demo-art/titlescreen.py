"""C64 glyphs in PC colors: the title screen of an arcade game that never was. All our own lettering:
every letter is a few strokes of a flat brush, drawn as pixels and matched to PETSCII."""
import random
from PIL import ImageDraw
from machine import Screen

SHADOW, GREEN, BROWN, GRAY, DGRAY, LGREEN, YELLOW, WHITE = 1, 2, 6, 7, 8, 10, 14, 15
# PETSCII's graphics, plain and reversed: its thin bars and corner triangles suit slanted strokes.
_PLAIN = [32, 95, 97, 98, 99, 100, 101, 103, 105, 106, 108, 111, 116, 117, 118, 119, 120, 121, 123, 124, 126, 127, 77, 78]
SHAPES = [g ^ r for r in (0, 128) for g in _PLAIN]

# Strokes in a box 100 high, y down: points, then the brush's width at the start, middle and end.
LETTERS = {
    'B': (62, [([(16, 2), (13, 50), (6, 104)], 17, 17, 9), ([(0, 8), (34, 0), (60, 14), (44, 40), (16, 48)], 6, 17, 7),
               ([(16, 47), (54, 52), (58, 78), (32, 96), (-6, 100)], 7, 19, 3)]),
    'I': (28, [([(17, 8), (14, 50), (6, 106)], 19, 17, 5)]),
    'T': (66, [([(-10, 16), (30, 6), (82, -4)], 5, 17, 3), ([(38, 6), (34, 50), (22, 112)], 18, 17, 3)]),
    'P': (60, [([(16, 2), (13, 50), (2, 114)], 18, 17, 3), ([(-4, 10), (36, -2), (62, 18), (46, 48), (14, 58)], 5, 18, 4)]),
    'A': (66, [([(40, -4), (26, 44), (-6, 106)], 12, 16, 3), ([(38, -2), (48, 46), (58, 102)], 14, 19, 8),
               ([(8, 68), (32, 62), (56, 60)], 5, 11, 6)]),
    'N': (68, [([(14, 2), (11, 50), (2, 108)], 17, 16, 3), ([(14, 4), (32, 50), (54, 98)], 13, 18, 10),
               ([(66, -8), (60, 44), (54, 98)], 4, 14, 13)]),
    'E': (56, [([(16, 4), (13, 50), (9, 96)], 17, 17, 14), ([(4, 12), (32, 4), (62, -2)], 9, 15, 3),
               ([(12, 50), (32, 46), (50, 43)], 9, 13, 3), ([(8, 94), (32, 92), (62, 82)], 11, 16, 3)]),
    'R': (64, [([(16, 2), (13, 50), (4, 108)], 18, 17, 4), ([(-4, 10), (36, -2), (62, 16), (46, 44), (16, 52)], 5, 18, 6),
               ([(24, 50), (44, 74), (74, 106)], 10, 17, 3)]),
}
NIB = (0.93, -0.37)                                          # the flat brush is held at this angle


def curve(pts, n=40):
    """A smooth line through the points (Catmull-Rom)."""
    p = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t
                       + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t
                       + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3) for a in (0, 1)))
    return out + [pts[-1]]


def stroke(d, pts, w0, w1, w2):
    """One pull of the brush. Mostly the flat nib, plus some thickness so strokes along it don't vanish."""
    line, last = curve(pts), None
    for i, (x, y) in enumerate(line):
        t = i / (len(line) - 1)
        w = w0 + (w1 - w0) * min(1, t / 0.4) if t < 0.4 else w1 + (w2 - w1) * ((t - 0.4) / 0.6) ** 1.6
        dx, dy, r = NIB[0] * w / 2, NIB[1] * w / 2, w * 0.27
        quad = [(x - dx, y - dy - r), (x + dx, y + dy - r), (x + dx, y + dy + r), (x - dx, y - dy + r)]
        d.polygon(quad, fill=1)
        if last:
            for a in range(4):
                b = (a + 1) % 4
                d.polygon([last[a], last[b], quad[b], quad[a]], fill=1)
        last = quad


def word(d, text, x, y, size, slope, lean=0.2, gap=9):
    """Letters leaning right, each a step higher than the one before."""
    k = size / 100
    for c in text:
        width, strokes = LETTERS[c]
        for pts, *w in strokes:
            stroke(d, [(x + (px + (100 - py) * lean) * k, y + py * k - (x + px * k) * slope) for px, py in pts], *(v * k for v in w))
        x += (width + gap) * k


def build():
    s = Screen(80, 50, 'C64 PETSCII unshifted', 'VGA (default)', GRAY, 0)
    im = s.pixels()
    ink = im.point(lambda v: 0)
    d = ImageDraw.Draw(ink)
    word(d, 'BIT', 60, 34, 92, 0.07, gap=16)
    word(d, 'PAINTER', 36, 160, 112, 0.07, gap=13)
    # The last stroke: a long pull under the name, still wet.
    stroke(d, [(60, 296), (250, 282), (430, 262), (560, 243)], 2, 13, 8)
    for x, y, n in ((264, 282, 21), (360, 270, 41), (384, 268, 19), (480, 256, 31)):
        d.rectangle([x, y, x + 3, y + n], fill=1)
    W, H = im.size
    src, out = ink.load(), im.load()
    rnd = random.Random(16)
    hair = [rnd.uniform(-9, 9) for _ in range(W)]            # uneven brush hairs where two colors meet
    for y in range(H - 8):
        for x in range(W - 8):
            if src[x, y]:
                out[x + 8, y + 8] = SHADOW
    for y in range(H):
        for x in range(W):
            if src[x, y]:
                top, size = (38 - x * 0.07, 92) if y < 142 - x * 0.07 else (160 - x * 0.07, 112)
                t = (y - top + hair[(x + y // 4) // 4 % W]) / size
                out[x, y] = WHITE if t < 0.3 else LGREEN if t < 0.66 else GREEN
    # The brush that did it, lying beside BIT: wet bristles, a metal collar and a wooden handle.
    d = ImageDraw.Draw(im)
    at = lambda u, v: (330 + u * 0.95 - v * 0.3, 92 - u * 0.3 - v * 0.95)      # along and across the brush
    part = lambda color, *uv: d.polygon([at(*q) for q in uv], fill=color)
    part(BROWN, (92, 9), (150, 11), (270, 4), (276, 0), (270, -4), (150, -11), (92, -9))
    part(YELLOW, (92, 9), (150, 11), (270, 4), (270, 1), (150, 5), (92, 3))
    part(GRAY, (62, 15), (92, 10), (92, -10), (62, -15))
    part(WHITE, (62, 15), (92, 10), (92, 4), (62, 6))
    part(LGREEN, (-6, -9), (14, 9), (36, 17), (62, 15), (62, -15), (30, -16))
    part(GREEN, (-6, -9), (30, -5), (62, -4), (62, -15), (30, -16))
    s.match(im, SHAPES)
    s.ctext(40, 'N O   U N D O   E D I T I O N', YELLOW)
    # The character select screen: sixteen fighters, one per color.
    s.ctext(43, 'SELECT YOUR COLOR', WHITE)
    for c in range(16):
        x = 17 + c * 3
        for y in (45, 46):
            for i in (0, 1):
                s.put(x + i, y, 102 if c == 0 else 160, DGRAY if c == 0 else c)
    for x in (47, 48):                                       # player one's cursor, on light green
        s.put(x, 44, 100, WHITE)
        s.put(x, 47, 99, WHITE)
    s.text(47, 48, '1P', WHITE)
    s.text(2, 48, '(C) 1993 X0PTIS', GRAY)
    s.text(69, 48, 'CREDIT 16', GRAY)
    return s
