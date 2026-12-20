import sys, random, math
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import Art

L = {
'B': ["un####u",
      " ##  ##",
      " ##  ##",
      " #####n",
      " ##  ##",
      " ##  ##",
      " ##  ##",
      "u#####n",
      "  n    "],
'I': ["  u#u  ",
      " n###n ",
      "  ###  ",
      "  ###  ",
      "  ###  ",
      "  ###  ",
      "  ###  ",
      " u###u ",
      "   n   "],
'T': ["u#####u",
      "n ### n",
      "  ###  ",
      "  ###  ",
      "  ###  ",
      "  ###  ",
      "  ###  ",
      " u###u ",
      "   n   "],
'P': ["un####u",
      " ##  ##",
      " ##  ##",
      " ##u##n",
      " ##nn  ",
      " ##    ",
      " ##    ",
      "u###u  ",
      "  n    "],
'A': ["  u##u ",
      " r#nn#u",
      " ##  ##",
      " ##uu##",
      " ##nn##",
      " ##  ##",
      " ##  ##",
      "u#u u#u",
      " n   n "],
'N': ["u#u  u ",
      " ##u ##",
      " ###u##",
      " ##n###",
      " ##  ##",
      " ##  ##",
      " ##  ##",
      "u#u  ##",
      "      n"],
'E': ["un####u",
      " ##   n",
      " ##  u ",
      " ####n ",
      " ##  n ",
      " ##    ",
      " ##   u",
      "u#####n",
      "  n    "],
'R': ["un####u",
      " ##  ##",
      " ##  ##",
      " ##u##n",
      " ###u  ",
      " ## ##u",
      " ##  ##",
      "u##u ##",
      "  n   n"],
}


def build():
    random.seed(666)
    a = Art(80, 30)
    # --- night sky: sparse stars
    for _ in range(45):
        x, y = random.randrange(80), random.randrange(0, 22)
        a.put(x, y, random.choice('·∙··.'), random.choice([8, 8, 7]))

    # --- crescent moon (half-block pixels)
    P = {}
    mx, my, R = 70, 30, 6   # centre in half-rows
    for hy in range(my - R - 1, my + R + 2):
        for x in range(mx - R - 1, mx + R + 2):
            d1 = (x - mx) ** 2 + (hy - my) ** 2
            d2 = (x - mx + 3) ** 2 + (hy - my + 1) ** 2
            if d1 <= R * R + 1 and d2 > R * R - 2:
                P[(x, hy)] = 15 if (x - mx) > 2 else 7
    a.halfpixels(P)

    # --- cathedral skyline at the bottom
    base = 29
    sky = {}
    def tower(x0, w, top, spire):
        for x in range(x0, x0 + w):
            for y in range(top, base + 1):
                sky[(x, y)] = '█'
        cx = x0 + w // 2
        for k in range(spire):
            y = top - 1 - k
            half = max(0, (w // 2) - k // 2 - 1)
            for x in range(cx - half, cx + half + (w % 2)):
                sky[(x, y)] = '█'
            if half == 0:
                sky[(cx, y)] = '▲' if k == spire - 1 else '█'
    tower(2, 6, 22, 5); tower(9, 4, 25, 3); tower(14, 9, 20, 7); tower(24, 5, 24, 4)
    tower(31, 3, 26, 2); tower(52, 4, 26, 3); tower(57, 8, 21, 6); tower(66, 5, 24, 4); tower(72, 7, 25, 3)
    for x in range(0, 80):
        for y in range(27, 30):
            sky[(x, y)] = '█'
    for (x, y), c in sky.items():
        a.put(x, y, c, 8, 0)
    # lit windows: pointed arches
    for (x, y) in [(4, 24), (5, 24), (17, 22), (18, 22), (19, 22), (17, 24), (19, 24), (60, 23), (61, 23), (62, 23), (75, 24), (76, 24), (11, 27), (35, 28), (45, 28), (68, 27)]:
        a.put(x, y, '█', 14 if (x * y) % 5 else 6, 0)
    # rose window on the big tower
    a.put(18, 21, '☼', 14, 0)
    a.put(61, 22, '☼', 6, 0)
    # graveyard crosses
    for x in [37, 41, 46, 49]:
        a.put(x, 25, '┼', 7, 0); a.put(x, 26, '│', 7, 0)

    # --- logo
    lx, ly = 0, 1
    on = {}
    x = lx
    for c in "BITPAINTER":
        for dy, row in enumerate(L[c]):
            for dx, ch in enumerate(row[:7]):
                if ch != ' ':
                    on[(x + dx, ly + dy)] = ch
        x += 8
    # shadow
    def in_counter(x, y):   # a hole inside a letter (B's bowls, A, P...): keep it black so the shape reads
        base = lx + (x - lx) // 8 * 8
        return any((xx, y) in on for xx in range(x + 1, base + 7)) and any((xx, y) in on for xx in range(base, x))
    for (x, y), ch in on.items():
        if (x + 1, y + 1) not in on and ch == '#' and not in_counter(x + 1, y + 1):
            a.put(x + 1, y + 1, '░', 8, 0)
    for (x, y), ch in on.items():
        r = y - ly
        if ch == '#':
            edge = (x - 1, y) not in on or on[(x - 1, y)] != '#'
            if r <= 1:
                c, f, b = ('▓', 15, 7) if edge else ('█', 15, 0)
            elif r <= 4:
                c, f, b = ('▓', 15, 7) if edge else ('█', 7, 0)
            elif r <= 6:
                c, f, b = ('▒', 7, 0) if edge else ('▓', 7, 0)
            else:
                c, f, b = ('░', 7, 0) if edge else ('▒', 7, 0)
        else:
            c = {'u': '▄', 'n': '▀', 'r': '▐', 'l': '▌'}[ch]
            f, b = (15 if r <= 1 else 7 if r <= 6 else 8), 0
        a.put(x, y, c, f, b)
    # long death-metal drips: thick at the stroke, thinning to a needle, ending in a drop.
    # They hang from the bottom of the strokes and stop short of the tagline.
    bottoms = sorted({x for (x, y), ch in on.items() if y == ly + 7 and ch == '#'})
    taken = set()
    for x0 in bottoms:
        if x0 in taken or x0 - 1 in taken or random.random() < 0.45:
            continue
        taken.add(x0)
        n = random.choice([3, 4, 5, 6, 7, 8, 9, 10])
        y0 = ly + 8
        for k in range(n):
            y = y0 + k
            if a.get(x0, y) not in (' ', '·', '∙', '.'):
                if k == 0:
                    continue
                break
            t = k / max(1, n - 1)
            if t < 0.25:
                c, f = '█', 7
            elif t < 0.5:
                c, f = ('▐' if x0 % 2 else '▌'), 7
            elif t < 0.85:
                c, f = '│', 8 if t > 0.6 else 7
            else:
                c, f = '·', 8
            a.put(x0, y, c, f, 0)
    # --- tagline in a gothic frame
    tag = "─═≡ welcome to the dark side of 80x25 ≡═─"
    a.ctext(17, tag, 8)
    a.ctext(17, "welcome to the dark side of 80x25", 7)
    a.ctext(18, "┼ bitpainter v1.0 ┼", 15)

    # --- bats
    for (x, y, f) in [(8, 13, 8), (22, 16, 7), (64, 15, 8), (44, 21, 8), (30, 12, 8), (76, 10, 7)]:
        a.text(x, y, '/^v^\\' if (x % 2) else '^v^', f)

    # --- tag + footer
    a.text(67, 29, " rtc!x0ptis ", 7, 0)
    a.text(1, 29, " bp ", 7, 0)
    return a


if __name__ == '__main__':
    art = build()
    art.render('gothic.png')
    print('ice', art.uses_ice())
