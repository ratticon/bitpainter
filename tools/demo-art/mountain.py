"""Atari 8-bit: a mountain in color bands. The bands follow the ridge, so it reads as rock, not a logo."""
from machine import Screen

UP, DOWN, FULL, LEFT, RIGHT = 8, 10, 160, 136, 138       # ATASCII triangles: slope up, slope down, their inverses
# Bright and dark of each hue: light falls from the left, so slopes that go down to the right are dark.
BANDS = [(15, 7), (9, 1), (11, 3), (10, 2), (14, 6), (12, 4), (13, 5)]
# The skyline, one step per column: u up, d down, - level.
SKYLINE = 'uuduuuudduuuuuuduuuuuuuuddduudddddduddud'


def ridge(path, h):
    """Heights at the cell edges, in rows above the bottom of the screen."""
    out = [h]
    for c in path:
        out.append(out[-1] + {'u': 1, 'd': -1, '-': 0}[c])
    return out


def band(s, top, bottom, light, dark):
    """Fills between two ridgelines."""
    for x in range(s.w):
        t0, t1, b0, b1 = top[x], top[x + 1], bottom[x], bottom[x + 1]
        color = dark if (t1 - t0 or b1 - b0) < 0 else light
        for y in range(s.h):
            lo = s.h - 1 - y                                 # this cell covers heights lo to lo + 1
            if max(t0, t1) <= lo or min(b0, b1) > lo:
                continue
            if t0 != t1 and min(t0, t1) == lo:
                s.put(x, y, UP if t1 > t0 else DOWN, color)
            elif b0 != b1 and min(b0, b1) == lo:
                s.put(x, y, LEFT if b1 > b0 else RIGHT, color)
            else:
                s.put(x, y, FULL, color)


def build():
    s = Screen(40, 24, 'Atari ATASCII', 'Atari 8-bit', 7, 0)
    assert len(SKYLINE) == s.w
    top = ridge(SKYLINE, 4)
    for light, dark in BANDS:
        band(s, top, [h - 2 for h in top], light, dark)
        top = [h - 3 for h in top]
    peak = min(y for y in range(s.h) if s.ch[y][23] == UP)
    s.put(24, peak - 1, 22, 7); s.put(24, peak - 2, DOWN, 12)                # a pennant on top
    s.text(1, 1, 'x0ptis', 7); s.text(1, 2, '/1993', 8)
    return s
