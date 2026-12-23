"""C64 glyphs in PC colors: the title screen of an arcade game that never was. All our own lettering:
every letter is a few pulls of a wide, half-dry decorator's brush, drawn as pixels and matched to PETSCII."""
import math
import random
from PIL import Image, ImageDraw
from machine import Screen

SHADOW, GREEN, RED, BROWN, GRAY, DGRAY, LGREEN, YELLOW, WHITE = 1, 2, 4, 6, 7, 8, 10, 14, 15
# PETSCII's graphics, plain and reversed: its thin bars and corner triangles suit slanted strokes.
_PLAIN = [32, 95, 97, 98, 99, 100, 101, 103, 105, 106, 108, 111, 116, 117, 118, 119, 120, 121, 123, 124, 126, 127, 77, 78]
SHAPES = [g ^ r for r in (0, 128) for g in _PLAIN]

# Strokes in a box 100 high, y down: just the line the middle of the brush follows.
STEM = [(12, -2), (12, 50), (11, 102)]
LETTERS = {
    'B': (70, [STEM, [(2, 12), (38, 10), (56, 28), (40, 46), (12, 50)], [(12, 50), (44, 52), (62, 70), (46, 90), (0, 91)]]),
    'I': (26, [STEM]),
    'T': (70, [[(35, 8), (34, 50), (32, 106)], [(-8, 13), (34, 10), (86, 6)]]),
    'P': (68, [[(12, -2), (12, 50), (11, 108)], [(2, 12), (42, 10), (60, 32), (44, 54), (10, 58)]]),
    'A': (72, [[(38, 2), (24, 50), (6, 105)], [(14, 72), (36, 70), (58, 70)], [(36, -2), (48, 46), (66, 104)]]),
    'N': (74, [[(12, -2), (12, 50), (11, 106)], [(62, 100), (62, 50), (63, -4)], [(14, 4), (38, 52), (60, 98)]]),
    'E': (62, [STEM, [(6, 50), (28, 49), (52, 48)], [(4, 90), (32, 90), (66, 87)], [(2, 12), (30, 11), (64, 8)]]),
    'R': (72, [STEM, [(30, 56), (46, 76), (70, 106)], [(2, 12), (42, 10), (60, 31), (44, 52), (10, 56)]]),
    'U': (72, [[(12, -2), (12, 60), (36, 90), (60, 60), (60, -2)]]),
    'O': (72, [[(40, 9), (14, 24), (12, 70), (36, 91), (60, 74), (60, 26), (30, 10)]]),
}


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


def pull(d, rnd, pts, w, rag=16, dry=0.3, color=1):
    """One pull of a flat brush: tufts of bristles side by side. Each tuft lands and lifts at its own
    moment, and some run out of paint before the end."""
    line = curve(pts)
    side = []
    for i, (x, y) in enumerate(line):
        (ax, ay), (bx, by) = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        n = math.hypot(bx - ax, by - ay) or 1
        side.append((-(by - ay) / n, (bx - ax) / n))
    far = [0]
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        far.append(far[-1] + math.hypot(bx - ax, by - ay))
    tufts = max(3, round(w / 4))
    for j in range(tufts):
        o = (j + 0.5) / tufts * w - w / 2
        start, stop = rnd.uniform(0, rag * 0.4), far[-1] - rnd.uniform(0, rag)
        skip = (stop - rnd.uniform(0.6, 1.3) * rag, stop - 0.35 * rag) if rnd.random() < dry and rag else (0, 0)
        run = []
        for (x, y), (nx, ny), f in zip(line, side, far):
            if start <= f <= stop and not skip[0] < f < skip[1]:
                run.append((x + nx * o, y + ny * o))
            else:
                if len(run) > 1:
                    d.line(run, fill=color, width=min(6, round(w)))
                run = []
        if len(run) > 1:
            d.line(run, fill=color, width=min(6, round(w)))


def word(im, rnd, text, x, y, size, w, slope=0.05, lean=0.14, gap=6, rag=20, fade=True):
    """Letters from right to left, so each one lies over the next and drops its shadow on it."""
    k, places = size / 100, []
    for c in text:
        places.append((c, x))
        x += (LETTERS[c][0] + gap) * k
    hair = [rnd.uniform(-9, 9) for _ in range(im.width)]     # uneven brush hairs where two colors meet
    out = im.load()
    for c, x in reversed(places):
        ink = Image.new('L', im.size)
        d = ImageDraw.Draw(ink)
        for pts in LETTERS[c][1]:
            pull(d, rnd, [(x + (px + (100 - py) * lean) * k, y + py * k - (x + px * k) * slope) for px, py in pts], w, rag)
        src = ink.load()
        spots = [(i, j) for j in range(im.height - 8) for i in range(im.width - 8) if src[i, j]]
        if fade:
            for i, j in spots:
                out[i + 8, j + 8] = SHADOW
        for i, j in spots:
            t = (j - y + i * slope + hair[(i + j // 4) // 4]) / size
            out[i, j] = WHITE if t < 0.3 or not fade else LGREEN if t < 0.68 else GREEN


def build():
    s = Screen(80, 50, 'C64 PETSCII unshifted', 'VGA (default)', GRAY, 0)
    im = s.pixels()
    rnd = random.Random(16)
    word(im, rnd, 'BIT', 96, 23, 102, 21, gap=14, rag=13)
    word(im, rnd, 'PAINTER', 22, 137, 114, 21, gap=10, rag=13)
    # One wide pull under the name, loaded with paint, and its drips. First the shadow, then the paint.
    for off, color in ((8, SHADOW), (0, GREEN)):
        d, rnd = ImageDraw.Draw(im), random.Random(4)
        pull(d, rnd, [(x + off, y + off) for x, y in ((470, 275), (240, 288), (40, 297))], 46, 26, 0, color)
        for x, n in ((88, 14), (136, 30), (152, 12), (232, 22), (312, 34), (328, 16), (400, 24)):
            y = 316 - (x - 44) * 0.05
            d.rectangle([x + off, y - 6 + off, x + off + 3, y + n + off], fill=color)
    word(im, rnd, 'TURBO', 118, 281, 36, 5, gap=30, rag=0, fade=False)
    d = ImageDraw.Draw(im)
    # The decorator's brush from the toolbar, at the end of its pull: bristles, collar, handle with a hole.
    at = lambda u, v: (448 + u + v * 0.05, 276 - u * 0.05 + v)      # along and across the brush
    part = lambda color, *uv: d.polygon([at(*q) for q in uv], fill=color)
    part(LGREEN, (-14, -20), (4, -28), (48, -26), (48, 26), (6, 30), (-22, 22), (-4, 12), (-18, 2), (-2, -8))
    for v in (-16, -4, 8, 18):
        part(GREEN, (2, v), (44, v - 1), (44, v + 2), (2, v + 3))
    part(GRAY, (48, -28), (72, -28), (72, 28), (48, 28))
    part(WHITE, (48, -28), (72, -28), (72, -20), (48, -20))
    part(DGRAY, (48, 20), (72, 20), (72, 28), (48, 28))
    part(BROWN, (72, -22), (84, -20), (98, -9), (160, -11), (168, -6), (168, 6), (160, 11), (98, 9), (84, 20), (72, 22))
    part(YELLOW, (72, -22), (84, -20), (98, -9), (160, -11), (160, -7), (98, -5), (84, -14), (72, -16))
    part(0, (150, -3), (160, -3), (160, 4), (150, 4))
    s.match(im, SHAPES)
    for x, y, c in ((51, 40, 81), (54, 41, 46), (56, 39, 81), (58, 41, 81), (59, 39, 46), (61, 40, 46), (50, 42, 46)):
        s.put(x, y, c, LGREEN)                               # paint sloshing off it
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
    s.put(69, 48, 160, RED + 8)                              # the light by the turbo button
    s.text(71, 48, '66 MHZ', GRAY)
    return s
