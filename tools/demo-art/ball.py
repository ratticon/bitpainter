"""Amiga: a red and white ball, mid-bounce. Our own drawing, all in Topaz characters on black."""
import math
from machine import Screen

RED, DARK, WHITE, GRAY, DIM = 12, 4, 15, 7, 8
CX, CY, R, TILT = 324, 212, 184, math.radians(-17)
SHADES = " .:;+*xX$#"          # dark to bright
EDGES = "/\\_|()',.-\"LJVY7TF<>dbPqvr`"


def check(x, y):
    """(square color 0 or 1, brightness 0-1) of the ball at a pixel, or None off the ball."""
    dx, dy = (x + .5 - CX) / R, (y + .5 - CY) / R
    if dx * dx + dy * dy > 1:
        return None
    z = math.sqrt(1 - dx * dx - dy * dy)
    u, v = dx * math.cos(TILT) + dy * math.sin(TILT), -dx * math.sin(TILT) + dy * math.cos(TILT)
    lat, lon = math.asin(max(-1, min(1, v))), math.atan2(u, z)
    sq = int((lat + math.pi / 2) / (math.pi / 8)) + int((lon + math.pi / 2 + .22) / (math.pi / 8))
    return sq % 2, max(0, min(1, .24 + .84 * (-.45 * dx - .55 * dy + .70 * z)))


def build():
    s = Screen(80, 30, 'Amiga Topaz 2+', 'VGA (default)')
    shapes = [(c, s.mask(ord(c))) for c in EDGES]

    def soft(m):
        out = []
        for y in range(0, 16, 2):
            for x in range(0, 8, 2):
                v = [m[yy * 8 + xx] for yy in range(max(0, y - 1), min(16, y + 3)) for xx in range(max(0, x - 1), min(8, x + 3))]
                out.append(sum(v) / len(v))
        return out
    shapes = [(c, soft(m)) for c, m in shapes]
    for cy in range(s.h):
        for cx in range(s.w):
            cell = [check(cx * 8 + x, cy * 16 + y) for y in range(16) for x in range(8)]
            on = [c for c in cell if c]
            if not on:
                continue
            red = sum(1 for c in on if c[0])
            light = sum(c[1] for c in on) / len(on)
            if red > 114:                                   # inside a red square
                s.put(cx, cy, SHADES[min(9, 3 + int(light * 7))], RED if light > .38 else DARK)
            elif red < 14 and len(on) > 114:                # inside a white one
                c = SHADES[1 + int(max(0, light - .2) / .81 * 8)]
                s.put(cx, cy, c, WHITE if light > .62 else GRAY if light > .4 else DIM)
            elif red >= len(on) / 2:                         # the edge of a red one
                want = soft([1 if c and c[0] else 0 for c in cell])
                c = min(shapes, key=lambda g: sum((p * .8 - q) ** 2 for p, q in zip(want, g[1])))[0]
                s.put(cx, cy, c, RED if light > .38 else DARK)
            else:                                           # the edge of a white one
                want = soft([1 if c and not c[0] else 0 for c in cell])
                c = min(shapes, key=lambda g: sum((p * .8 - q) ** 2 for p, q in zip(want, g[1])))[0]
                s.put(cx, cy, c, WHITE if light > .6 else GRAY if light > .3 else DIM)
    # The shadow, down and to the right, and the arc it came in on.
    for cy in range(24, 29):
        for cx in range(s.w):
            d = ((cx * 8 + 4 - 420) / 200) ** 2 + ((cy * 16 + 8 - 428) / 30) ** 2
            if d < 1 and s.ch[cy][cx] == 32:
                s.put(cx, cy, ':' if d < .35 else '.', DIM)
    for i in range(14):
        s.put(round(66 + 13 * i / 13), 2 + round(24 * (i / 13) ** 2), '.', DIM)
    s.text(2, 26, 'b0uNCE', WHITE)
    s.text(2, 27, 'rtc!x0ptis /1993', DIM)
    return s
