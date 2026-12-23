"""The green title screens: fourteen pictures for the start of the app, which are demos too. All words, letters and characters are our own."""
from titlekit import *
from titlekit import _box

BLANK = Screen(80, 50, 'IBM CGA 8x8', 'VGA (default)', 7, 0)
CAN = ['....GG........GG....', '..GGyyyyyyyyyyyyGG..', '..Gyyyyyyyyyyyyyy6..', '..lnyynnyyynnnyn56..', '..lnynnnnynnnnyn56..', '..lnnnkknnnnnnnn56..', '..lnnnkknnnnkkkn56..',
       '..lnnnkknnnknnnn56..', '..lnnnnnnnnnnnnn56..', '..lnnkkkkkkkkknn56..', '..lnnkwwwwwwwknn56..', '..lnnnkkookkknnn56..', '..lnnnnkkkknnnnn56..', '...lnnnnnnnnnnn56...']


def hallway():
    """First person: a stone hall, a logo in wet paint on the far wall, a decorator's brush where the gun goes."""
    p, rnd = Pic(), random.Random(3)
    tone = {}
    def stone(u, v, light):
        row = math.floor(v / 0.42); u += 0.45 * (row % 2); col = math.floor(u / 0.9)
        a, b = u / 0.9 - col, v / 0.42 - row
        t = tone.setdefault((row, col, light), rnd.uniform(0.75, 1.1))
        if a < 0.05 or b < 0.1: return light * 0.25
        return light * t * (1.25 if b > 0.84 else 0.8 if a > 0.94 else 1)
    X, Y, Z = 2.35, 1.22, 2.6
    def ray(x, y):
        dx, dy = (x - 320) / 300 or 1e-6, (142 - y) / 300 or 1e-6
        z = min(X / abs(dx), Y / abs(dy), Z)
        fade = 1.25 - z / Z * 0.45
        if z == Z: return stone(dx * z + 9, dy * z + 9, 0.36)
        if z == X / abs(dx): return stone(z * 1.0 + 3, dy * z + 9, 0.22 * fade)
        gx, gz = dx * z / 0.8, z / 0.42
        if dy > 0:
            return 0.7 if abs(gx) % 2 < 0.9 and 3.5 < gz < 4.8 else 0.07 * fade
        return (0.24 if (math.floor(gx) + math.floor(gz)) % 2 else 0.13) * fade
    p.shade(ray, (0, 0, 640, 288))
    logo = ImageChops.lighter(slab('BIT', 320 - width('BIT', 6.7, 1.1) / 2, 14, 6.7, 5.8, 1.1), slab('PAINTER', 320 - width('PAINTER', 6.7, 1.1) / 2, 104, 6.7, 5.8, 1.1))
    d = ImageDraw.Draw(logo)
    for x, y, n in ((90, 183, 44), (152, 183, 22), (238, 183, 30), (292, 183, 14), (346, 183, 40), (396, 183, 20), (440, 183, 26), (536, 183, 14)):
        d.rectangle([x, y, x + 7, y + n], fill=255)
    logo = coarse(logo)
    p.fill(grow(logo, 4), K)
    p.fill(logo, K, 8, 8)
    p.shade(lambda x, y: NEON if (y % 88) > 20 else LIME, mask=logo)
    p.fill(ImageChops.subtract(logo, shift(logo, 0, 4)), WHITE)
    # the brush, in a gloved fist
    at = turn(548, 196, 112, .9)
    p.p(K, at(-14, -38), at(92, -38), at(120, -20), at(200, -20), at(200, 20), at(120, 20), at(92, 38), at(-14, 38))
    bristles(p, at)
    ox = 84
    p.p(K, (400 + ox, 288), (404 + ox, 262), (424 + ox, 250), (484 + ox, 250), (504 + ox, 262), (520 + ox, 288))
    p.p(G4, (408 + ox, 288), (412 + ox, 266), (428 + ox, 256), (480 + ox, 256), (496 + ox, 266), (512 + ox, 288))
    for i, x in enumerate((500, 520, 540, 560)):
        p.r(G6, x, 256 + (i in (0, 3)) * 4, x + 16, 280); p.r(LIME, x, 256 + (i in (0, 3)) * 4, x + 12, 260 + (i in (0, 3)) * 4)
    for x, y in ((516, 236), (528, 208), (492, 216)): p.r(AMBER, x, y, x + 8, y + 12)
    # the status bar
    p.r(G3, 0, 288, 640, 360); p.r(G5, 0, 288, 640, 292)
    for x0, x1 in ((8, 136), (144, 264), (272, 368), (376, 496), (504, 632)):
        p.r(K, x0, 296, x1, 356); p.r(G1, x0 + 4, 300, x1, 356)
    for t, x in (('100', 156), ('256', 388), ('16', 536)): big(p, BLANK, t, x, 304, NEON)
    big(p, BLANK, '1', 56, 304, NEON)
    p.sprite(CAN, 280, 300, 4, {'G': GRAY})
    p.r(G3, 272, 356, 368, 360)
    s = screen(p)
    for t, x in (('LEVEL', 6), ('PAINT %', 22), ('GLYPHS', 51), ('COLORS', 68)): s.text(x, 43, t, 9, 1)
    return s


def tubewar():
    """Two teams of very small paint tubes on a very large rock."""
    p, rnd = Pic(), random.Random(11)
    p.shade(lambda x, y: .03 + max(0, y - 90) / 1300)
    # jagged mountains, lit from the left
    for base, col, lit, seed in ((236, G1, G3, 3), (262, G1, G4, 8)):
        r2 = random.Random(seed); x = -40
        while x < 660:
            w, h = r2.randrange(80, 140), r2.randrange(50, 104)
            p.p(col, (x, base + 60), (x + w / 2, base - h), (x + w, base + 60)); p.p(lit, (x + w * .12, base + 30), (x + w / 2, base - h), (x + w * .46, base - h * .4), (x + w * .3, base - h * .1))
            x += w * .6
    land = Image.new('L', (640, 400)); d = ImageDraw.Draw(land)
    hill = lambda x: 246 - 44 * math.exp(-((x - 150) / 90) ** 2) - 58 * math.exp(-((x - 500) / 70) ** 2) + 5 * math.sin(x / 13) + 4 * math.sin(x / 29)
    d.polygon([(24, 336), (12, 300), (30, 262)] + [(x, hill(x)) for x in range(40, 604, 4)] + [(622, 268), (632, 300), (616, 336)], fill=255)
    for x, y, r in ((322, 236, 36), (396, 262, 20), (604, 306, 26), (30, 316, 20), (246, 318, 26), (282, 326, 22)): d.ellipse([x - r, y - r, x + r, y + r], fill=0)
    land = coarse(land)
    stones = [(rnd.randrange(0, 640), rnd.randrange(180, 340)) for _ in range(230)]
    def rock(x, y):
        a, b = sorted((math.hypot(x - u, (y - v) * 1.3), i) for i, (u, v) in enumerate(stones))[:2]
        if b[0] - a[0] < 3: return G1
        u, v = stones[a[1]]; t = (u - x) + (v - y) * 1.3
        return G6 if t > 9 else G4 if t > -2 else G3 if t > -10 else G2
    p.shade(rock, (0, 160, 640, 340), land)
    p.fill(ImageChops.subtract(land, shift(land, 0, 8)), NEON); p.fill(ImageChops.subtract(land, shift(land, 0, 4)), LIME)
    L = land.load(); ground = lambda x: next(y for y in range(150, 336) if L[x, y]) // 4 * 4
    names = []; hit = (344, 236)
    for x, n, hp, team, f in ((88, 'MAGENTA', 100, 0, 0), (152, 'COBALT', 64, 0, 0), (232, 'TEAL', 91, 0, 0), (416, 'OCHRE', 12, 1, 1), (496, 'UMBER', 87, 1, 1), (568, 'SIENNA', 55, 1, 1)):
        y = round(ground(x + 8) / 8) * 8; names.append((x, y, n, hp, team, f)); p.r(K, x - 4, y - 28, x + 20, y); p.r(NEON, x, y, x + 16, y + 4)
    for r, c in ((30, G6), (22, NEON), (12, PALE)): p.e(c, *hit, r, r * .85)
    for i in range(26): a, r = rnd.uniform(-3.3, .1), rnd.uniform(32, 54); a, b = hit[0] + math.cos(a) * r, hit[1] + math.sin(a) * r; p.r(NEON, a // 4 * 4, b // 4 * 4, a // 4 * 4 + 4, b // 4 * 4 + 4)
    # fat round letters that can't sit still
    m, x = [], 34
    for i, c in enumerate('BIT PAINTER'):
        if c == ' ': x += 22; continue
        w, lines = LINE[c]; a = (-7, 6, -5, 0, 6, -6, 5, -7, 6, -5, 7)[i]; dy = (0, 8, -2, 0, 6, -2, 8, 0, 7, -2, 5)[i]
        im = Image.new('L', (640, 400)); dr = Pic(); dr.im = im; dr.d = ImageDraw.Draw(im)
        k = 4.0; cs, sn = math.cos(math.radians(a)), math.sin(math.radians(a))
        for line in lines:
            pts = [((u - w / 2) * k, (v - 7) * 4.5) for u, v in line]
            pts = [(x + w * k / 2 + u * cs - v * sn, 84 + dy + u * sn + v * cs) for u, v in pts]
            dr.l(255, 18, *pts)
            for q in pts: dr.e(255, *q, 8.5, 8.5)
        m.append(im); x += w * k + 32
    for im in m:
        im = coarse(im); p.fill(coarse(grow(im, 6)), K, 4, 8); p.fill(coarse(grow(im, 6)), G2); p.fill(coarse(grow(im, 4)), K)
        p.shade(lambda x, y: NEON if y < 94 else G6, mask=im)
        p.fill(ImageChops.subtract(im, shift(im, 0, 8)), LIME); p.fill(ImageChops.subtract(im, shift(im, 0, 4)), WHITE)
    # the health bars, draining toward the outside
    for x0, x1, part, c, hi in ((24, 288, .74, NEON, PALE), (352, 616, .45, ORANGE, AMBER)):
        p.r(WHITE, x0 - 4, 4, x1 + 4, 24); p.r(UMBER, x0, 8, x1, 20); w = int((x1 - x0) * part) // 4 * 4
        a, b = (x1 - w, x1) if x0 < 320 else (x0, x0 + w); p.r(c, a, 8, b, 20); p.r(hi, a, 8, b, 12)
    p.r(WHITE, 292, 0, 348, 28); p.r(K, 296, 0, 344, 28)
    p.r(G2, 0, 336, 640, 360); p.r(G5, 0, 336, 640, 340); p.r(K, 440, 344, 628, 356); p.r(NEON, 536, 344, 588, 356)
    s = screen(p)
    s.text(38, 1, 'K.O.', 14, 0); s.text(3, 3, 'GR33NZ', 9, 0); s.text(69, 3, 'EARTHTONE', 14, 0)
    for x, y, n, hp, team, f in names:
        cx, cy = x // 8, y // 8; body = 13 if team else 8
        for k in (0, 1):
            s.put(cx + k, cy - 4, '▄', 14, 0); s.put(cx + k, cy - 3, '•', 0, body); s.put(cx + k, cy - 2, ('─', 'o')[k ^ f] if n in ('COBALT', 'OCHRE') else '_', 0, body); s.put(cx + k, cy - 1, '▀', 7, 0)
        for t, r in ((n, cy - 6), (str(hp), cy - 5)): s.text(cx + 1 - (len(t) + 1) // 2, r, t, 14 if team else 10, 0)
        if n == 'COBALT':                                              # spray can on the shoulder, just used
            s.put(cx + 2, cy - 2, '▬', 15, 0); s.put(cx + 3, cy - 2, '►', 14, 0)
            for i in range(1, 11): t = i / 11; s.put(int((x + 34 + t * 140) / 8), int((y - 14 - 110 * t + 156 * t * t) / 8), '·' if i % 2 else '•', 15, 0)
    s.text(2, 43, 'SPRAY CAN (2)', 15, 2); s.text(24, 43, '0:45', 14, 2); s.text(49, 43, 'WIND', 10, 2)
    return s


def advert():
    """A cheerful ad from a tomorrow that never came, on a test card."""
    p = Pic()
    p.shade(lambda x, y: (G2 if y // 4 % 2 else G1))
    for x in range(0, 641, 40): p.r(G3, x - x % 4, 0, x - x % 4 + 4, 360)
    for y in range(20, 360, 40): p.r(G3, 0, y - y % 4, 640, y - y % 4 + 4)
    p.e(G5, 470, 178, 172, 172); p.e(K, 470, 178, 164, 164); p.shade(lambda x, y: 0.5 if (int(math.degrees(math.atan2(y - 178, x - 470)) + 366) // 12) % 2 else 0.36, mask=_disc(470, 178, 158))
    # the mascot: a paint can with a lot of confidence
    back, p = p, Pic(); p.r((255, 0, 255), 0, 0, 640, 400)
    cx = 470
    p.l(K, 26, (412, 196), (376, 236), (372, 206)); p.l(NEON, 16, (412, 196), (376, 236), (372, 206))              # thumb up
    p.e(K, 372, 192, 24, 22); p.l(K, 22, (370, 184), (366, 158)); p.e(PALE, 372, 194, 17, 15); p.l(PALE, 12, (370, 184), (366, 160))
    for yy in (188, 198): p.r(G5, 372, yy, 388, yy + 4)
    p.l(K, 26, (528, 200), (566, 222), (556, 250)); p.l(NEON, 16, (528, 200), (566, 222), (550, 250))
    for x in (444, 496):
        p.l(K, 28, (x, 268), (x, 318)); p.l(NEON, 16, (x, 268), (x, 318)); f = -1 if x < cx else 1
        p.p(K, (x - 14, 306), (x + 14, 306), (x + 14 + 18 * (f > 0), 334), (x - 14 - 18 * (f < 0), 334)); p.p(AMBER, (x - 8, 312), (x + 8, 312), (x + 10 + 16 * (f > 0), 328), (x - 10 - 16 * (f < 0), 328))
    p.r(K, 400, 104, 540, 284); p.e(K, cx, 284, 70, 18); p.r(NEON, 408, 104, 532, 280); p.e(NEON, cx, 280, 62, 14)
    p.r(G5, 512, 104, 532, 284); p.r(LIME, 412, 110, 424, 270)
    p.e(K, cx, 104, 74, 24); p.e(GRAY, cx, 102, 66, 18); p.e(AMBER, cx, 102, 56, 13)
    for x, y in ((420, 142), (440, 130), (500, 150), (520, 134)): p.r(AMBER, x, 106, x + 12, y); p.e(AMBER, x + 5.5, y, 6, 6)
    p.d.arc([404, 22, 536, 176], 188, 352, fill=GRAY, width=6)
    p.e(K, 446, 178, 13, 19); p.r(WHITE, 448, 168, 456, 176)                                                       # one eye, one wink
    p.d.arc([482, 168, 514, 196], 190, 350, fill=K, width=7)
    p.p(K, (432, 210), (508, 206), (502, 236), (484, 250), (460, 250), (440, 236)); p.p(WHITE, (438, 214), (502, 211), (498, 222), (442, 224)); p.p(ORANGE, (454, 242), (470, 234), (488, 240), (480, 246), (462, 246))
    # bend it: lean, a belly and a waist, row by row
    src = p.im; p = back
    for y in range(0, 360, 4):
        v = (y - 60) / 260; wide = 1.10 - .16 * math.sin(math.pi * min(1, max(0, v)) * 1.25); dx = 15 * math.sin((v - .1) * 3.4) - 6
        row = src.crop((0, y, 640, y + 4)).transform((640, 4), Image.AFFINE, (1 / wide, 0, cx - (cx + dx) / wide, 0, 1, 0), Image.NEAREST)
        p.im.paste(row, (0, y), Image.composite(Image.new('L', (640, 4)), Image.new('L', (640, 4), 255), ImageChops.multiply(ImageChops.multiply(row.getchannel('R').point(lambda q: 255 * (q == 255)), row.getchannel('G').point(lambda q: 255 * (q == 0))), row.getchannel('B').point(lambda q: 255 * (q == 255)))))
    # the name on plates, like a motel sign
    def plate(c, x, y, w, h, a, face, ink, k):
        t = turn(x, y, a); q = lambda s, *u: p.p(s, *[t(*v) for v in u])
        q(K, (-w / 2 - 6, -h / 2 - 2), (w / 2 + 6, -h / 2 - 6), (w / 2 + 2, h / 2 + 8), (-w / 2 - 2, h / 2 + 10))
        q(face, (-w / 2, -h / 2 + 4), (w / 2, -h / 2), (w / 2 - 4, h / 2), (-w / 2 + 4, h / 2 + 4))
        lw = SLAB[c][0] * k; m = slab(c, x - lw / 2, y - 7 * k * 1.12, k, k * 1.12, warp=lambda u, v: t(u - x, v - y)); p.fill(m, ink)
    for i, c in enumerate('BIT'): plate(c, 84 + i * 84, 66 + (i % 2) * 8, 70, 88, (-6, 4, -4)[i], (NEON, AMBER, NEON)[i], K, 4.4)
    skew = lambda x, y: (x, y - (x - 176) * 0.07)
    q = lambda c, *u: p.p(c, *[skew(*v) for v in u])
    q(K, (4, 126), (352, 126), (340, 172), (352, 220), (4, 220), (16, 172)); q(PALE, (12, 132), (344, 132), (332, 172), (344, 212), (12, 212), (24, 172))
    p.fill(coarse(slab('PAINTER', 178 - width('PAINTER', 3.95, 1.3) / 2, 143, 3.95, 4.3, 1.3, skew)), K)
    # a burst with the hard facts
    pts = [(590 + math.cos(i / 24 * 6.283) * (44 if i % 2 else 33), 312 + math.sin(i / 24 * 6.283) * (44 if i % 2 else 33)) for i in range(24)]
    p.p(K, *[(590 + (x - 590) * 1.14, 312 + (y - 312) * 1.14) for x, y in pts]); p.p(ORANGE, *pts)
    s = screen(p)
    s.text(73, 38, '16', 0, 13); s.text(71, 39, 'COLORS', 0, 13)
    for y in range(30, 43):
        for x in range(2, 39): s.put(x, y, 32, 8, 0)
    for x in range(2, 39): s.put(x, 30, '═', 6); s.put(x, 42, '═', 6)
    for y, t, c in ((32, 'THE PAINT OF TOMORROW, TODAY', 10), (34, '√ 256 characters in every can', 8), (35, '√ Dries instantly on glass', 8), (36, '√ Safe near most monitors', 8), (38, 'Ask for it by name at your', 6), (39, 'nearest X0PTIS HOME CENTER', 6), (40, '█', 9)): s.text(4, y, t, c, 0)
    return s


def _disc(x, y, r):
    m = Image.new('L', (640, 400)); ImageDraw.Draw(m).ellipse([x - r, y - r, x + r, y + r], fill=255); return m


AGENT = ['.....kkkk.....', '....kGGGGk....', '...kGGGGGGk...', '...kpppppPk...', '...kkykkykk...', '...kppppPPk...', '....kpPPPk....', '...kk6PP4kk...', '..k66k66k44k..', '.k6nn6kk5544k.',
         'k6nn66kk55444k', 'k6nk66kk55k44k', 'k6nk66kk55k44k', 'k6nk66kk55k44k', 'k6nk66kk55k44k', 'kppk66kk55kPPk', '.kkk66kk55kkk.', '..k666kk5544k.', '..k666kk5544k.', '.k6n66kk5554k.', '.k6n66kk55544k',
         '.k6n66kk55544k', 'k6nn6kkkk5544k', 'k6nn6kkkk5554k', 'kkkkkkkkkkkkkk', '...kGGkkGGk...', '..kkkkkkkkkk..']


def city():
    """Four agents in long coats and a city that needs a coat of paint. Night, rain, seen from a corner office."""
    p, rnd = Pic(), random.Random(21)
    P = lambda x, y, z=0: (320 + (x - y) * 32, 96 + (x + y) * 16 - z)
    def quad(c, *pts): p.p(c, *[P(*q) for q in pts])
    def tower(sx, sy, n, h, lit):
        """n x n tiles, the middle of its foot at sx, sy."""
        x, y = ((sx - 320) / 32 + (sy - 96) / 16) / 2 - n / 2, ((sy - 96) / 16 - (sx - 320) / 32) / 2 - n / 2
        quad(K, (x - .3, y - .3, h + 8), (x + n + .3, y - .3, h + 8), (x + n + .3, y + n + .3, h + 8), (x - .3, y + n + .3, h + 8))
        quad(G3, (x, y + n), (x + n, y + n), (x + n, y + n, h), (x, y + n, h)); quad(G2, (x + n, y), (x + n, y + n), (x + n, y + n, h), (x + n, y, h))
        quad(G4, (x, y, h), (x + n, y, h), (x + n, y + n, h), (x, y + n, h)); quad(G1, (x + .3, y + .3, h), (x + n - .3, y + .3, h), (x + n - .3, y + n - .3, h), (x + .3, y + n - .3, h))
        for q in ((P(x, y + n, h), P(x + n, y + n, h)), (P(x + n, y + n, h), P(x + n, y, h)), (P(x + n, y + n, h), P(x + n, y + n)), (P(x, y + n, h), P(x, y, h)), (P(x, y, h), P(x + n, y, h))): p.l(G6, 4, *q, round_ends=False)
        for z in range(h - 28, 4, -24):
            for k in range(n * 2):
                for side in (0, 1):
                    a, b = P(x + k / 2 + .25, y + n, z) if side == 0 else P(x + n, y + k / 2 + .25, z)
                    on = rnd.random() < lit; a, b = round(a / 4) * 4 - 4, round(b / 4) * 4 - 4
                    p.r((rnd.choice((NEON, NEON, LIME, PALE)) if side == 0 else G6) if on else K, a, b, a + 8, b + 12)
    p.shade(lambda x, y: .10 + .05 * (y - 104) / 250)
    for sx, sy, n, h in ((60, 150, 2, 90), (320, 140, 2, 60), (580, 150, 2, 90), (190, 180, 2, 96), (450, 180, 2, 96), (70, 262, 3, 100), (570, 262, 3, 100)): tower(sx, sy, n, h, .62)
    # paint on the street, and the four of them walking through it
    for x, y, r in ((320, 322, 126), (222, 334, 54), (420, 334, 50), (384, 306, 60)): p.e(K, x, y + 3, r + 6, r * .26 + 6)
    for x, y, r in ((320, 322, 126), (222, 334, 54), (420, 334, 50), (384, 306, 60)): p.e(G6, x, y, r, r * .26)
    for x, y in ((300, 340), (236, 336), (392, 338)): p.e(NEON, x, y, 30, 5)
    for i, (x, y) in enumerate(((204, 214), (268, 226), (332, 226), (396, 214))):
        p.sprite(AGENT, x, y // 4 * 4, 4, {'G': G2, 'P': GRAY}, flip=i > 1)
        t = turn(x + (4 if i < 2 else 52), y + 36, -112 if i < 2 else -68, .5)      # a wide brush over the shoulder
        if i in (0, 3): p.p(K, t(-4, -10), t(62, -14), t(62, -36), t(108, -36), t(108, 36), t(62, 36), t(62, 14), t(-4, 10)); p.p(BROWN, t(0, -6), t(62, -6), t(62, 6), t(0, 6)); p.p(GRAY, t(62, -28), t(74, -28), t(74, 28), t(62, 28)); p.p(AMBER, t(74, -28), t(102, -28), t(102, 28), t(74, 28))
    for _ in range(60):                                                # rain
        x, y = rnd.randrange(160) * 4, rnd.randrange(27, 80) * 4; p.r(G5, x, y, x + 4, y + 8)
    # cold, wide company lettering with a slot cut through it
    ux = 5.3; m = ImageChops.lighter(slab('BIT', 0, 24, ux, 4, 1.4), Image.new('L', (640, 400)))
    total = width('BIT', ux, 1.4) + 30 + width('PAINTER', ux, 1.4); x0 = 320 - total / 2
    m = coarse(ImageChops.lighter(slab('BIT', x0, 24, ux, 4.3, 1.4), slab('PAINTER', x0 + width('BIT', ux, 1.4) + 30, 24, ux, 4.3, 1.4)))
    p.r(K, 0, 0, 640, 104); p.r(G4, 0, 104, 640, 108)
    p.shade(lambda x, y: WHITE if y < 36 else PALE if y < 48 else NEON if y < 72 else G6, mask=m)
    p.r(K, 0, 56, 640, 60)
    s = screen(p)
    s.ctext(11, 'A   X 0 P T I S   A C Q U I S I T I O N', 8)
    for y, t in ((36, '┌─ AGENTS ───────┐'), (37, '│ 1 BRUSH  ■■■■· │'), (38, '│ 2 SPRAY  ■■■·· │'), (39, '│ 3 FILL   ■■■■■ │'), (40, '│ 4 PICK   ■■··· │'), (41, '└────────────────┘')): s.text(1, y, t, 8, 0)
    for y, t, c in ((36, '┌─ ORDERS ─────────┐', 8), (37, '│ Paint the town.  │', 10), (38, '│ All of it.       │', 10), (39, '│ Leave no blank   │', 10), (40, '│ cells.           │', 10), (41, '└──────────────────┘', 8)): s.text(59, y, t, c, 0)
    return s


SERIF = {
    'B': (10, [_box(1, 0, 4.2, 14), _box(0, 0, 5, 1), _box(0, 13, 5, 14)], [([(4, 0), (7.6, 0), (9.2, 1.6), (9.2, 5), (7.6, 7), (4, 7)], [(4.2, 1.1), (5.6, 1.1), (6.2, 2), (6.2, 5), (5.6, 5.9), (4.2, 5.9)]), ([(4, 5.9), (8, 5.9), (10, 8), (10, 12), (8, 14), (4, 14)], [(4.2, 7), (6, 7), (6.8, 8.2), (6.8, 11.8), (6, 12.9), (4.2, 12.9)])]),
    'I': (5.2, [_box(1, 0, 4.2, 14), _box(0, 0, 5.2, 1), _box(0, 13, 5.2, 14)], []),
    'T': (10, [_box(0, 0, 10, 1.1), _box(3.4, 0, 6.6, 14), [(0, 0), (1.8, 0), (0, 4.2)], [(10, 0), (8.2, 0), (10, 4.2)], _box(2.2, 13, 7.8, 14)], []),
    'P': (9.4, [_box(1, 0, 4.2, 14), _box(0, 0, 5, 1), _box(0, 13, 5.4, 14)], [([(4, 0), (7.6, 0), (9.4, 2), (9.4, 6), (7.6, 8), (4, 8)], [(4.2, 1.1), (5.6, 1.1), (6.2, 2.2), (6.2, 5.8), (5.6, 6.9), (4.2, 6.9)])]),
    'A': (11, [[(4.4, 0), (6.4, 0), (10.2, 13.4), (6.7, 13.4)], [(4.4, 0), (5.2, 2.2), (2.2, 13.4), (1, 13.4)], _box(2.8, 8.6, 7.6, 9.7), _box(0, 13, 3.4, 14), _box(5.6, 13, 11, 14)], []),
    'N': (10.4, [_box(1.2, 0, 2.4, 14), [(0.2, 0), (4.4, 0), (9.6, 11), (9.6, 14), (8.4, 14)], _box(8.4, 0, 9.6, 14), _box(0, 13, 3.6, 14), _box(7.2, 0, 10.8, 1)], []),
    'E': (9, [_box(1, 0, 4.2, 14), _box(0, 0, 9, 1.1), _box(0, 12.9, 9, 14), _box(4, 6.4, 7.2, 7.5), [(9, 0), (9, 4), (7, 0)], [(9, 14), (9, 9.8), (7, 14)], _box(6.6, 4.8, 7.6, 9)], []),
    'R': (10.6, [_box(1, 0, 4.2, 14), _box(0, 0, 5, 1), _box(0, 13, 5.2, 14), [(4.6, 6.6), (7.6, 6.6), (10.8, 14), (7.2, 14)]], [([(4, 0), (7.6, 0), (9.2, 1.8), (9.2, 5.4), (7.6, 7.4), (4, 7.4)], [(4.2, 1.1), (5.6, 1.1), (6.1, 2), (6.1, 5.4), (5.6, 6.3), (4.2, 6.3)])]),
}
# the name in katakana, as strokes in a 10x10 box
KANA = {'ビ': [[(1.5, .5), (1.5, 9), (8.5, 9)], [(1.5, 4.6), (7, 3)], [(6.8, .2), (7.6, 1.9)], [(8.8, -.2), (9.6, 1.5)]], 'ッ': [[(2, 4), (3, 6)], [(5, 3.6), (5.8, 5.6)], [(8.6, 4), (7.6, 7.4), (4.4, 9.6)]],
        'ト': [[(3.4, .5), (3.4, 9.6)], [(3.4, 4), (8, 6)]], 'ペ': [[(.5, 6.4), (3.6, 3), (9.5, 8.4)], [(6.9, -.2), (9.5, -.2), (9.5, 2.4), (6.9, 2.4), (6.9, -.2)]], 'イ': [[(8, .6), (5.4, 3.6), (1.4, 5.8)], [(5.6, 3.6), (5.6, 9.8)]],
        'ン': [[(1.4, 1.6), (4, 3.2)], [(1.6, 9), (5.6, 7.6), (9, 2.4)]], 'タ': [[(4, .4), (3, 3), (.8, 5.2)], [(3.4, 2), (8.6, 2), (7.6, 6), (5, 8.6), (2, 9.8)], [(3.2, 4.4), (7, 6.6)]], 'ー': [[(5, .6), (5, 9.4)]]}


def serif(word, x, y, ux, uy, gap=.6):
    """A word in the heavy serif as a mask. Every word on a card uses the same ux:uy, or it looks stretched."""
    m = Image.new('L', (640, 400)); d = ImageDraw.Draw(m)
    for c in word:
        wide, solid, bowls = SERIF[c]; q = lambda poly: [(x + a * ux, y + b * uy) for a, b in poly]
        for outer, hole in bowls: d.polygon(q(outer), fill=255); d.polygon(q(hole), fill=0)
        for poly in solid: d.polygon(q(poly), fill=255)
        x += (wide + gap) * ux
    return m


def serif_width(word, ux, gap=.6): return (sum(SERIF[c][0] + gap for c in word) - gap) * ux


def katakana(text, x, y, k, step, w, down=False, thin=1.0):
    """Katakana as a mask, k pixels per tenth. thin: how fat level strokes are next to upright ones."""
    m = Image.new('L', (640, 400)); d = ImageDraw.Draw(m)
    for i, c in enumerate(text):
        ox, oy = (x, y + i * step) if down else (x + i * step, y)
        for n_, line in enumerate(KANA[c]):
            fine = .55 if (c, n_) in (('ビ', 2), ('ビ', 3), ('ペ', 1)) else 1
            pts = [(b, a) for a, b in line] if c == 'ー' and not down else line
            pts = [(ox + a * k, oy + b * k) for a, b in pts]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                n = math.hypot(bx - ax, by - ay) or 1; f = w * fine / 2 * (thin + (1 - thin) * abs(by - ay) / n); u, v = (bx - ax) / n, (by - ay) / n
                d.polygon([(ax - v * f, ay + u * f), (bx - v * f, by + u * f), (bx + v * f, by - u * f), (ax + v * f, ay - u * f)], fill=255)
                for a, b in ((ax, ay), (bx, by)): d.ellipse([a - f, b - f, a + f, b + f], fill=255)
    return coarse(m)


def glow(p, m, c=WHITE, k=.5):
    """The type, and a little light leaking from it."""
    haze, ink = m.filter(ImageFilter.GaussianBlur(9)).load(), m.load()
    p.shade(lambda x, y: None if ink[x, y] else haze[x, y] / 255 * k); p.fill(m, c)


def card():
    """An episode card: enormous serif type, wedged into the corners, and nothing else."""
    p = Pic()
    glow(p, coarse(ImageChops.lighter(serif('BIT', 24, 16, 8.35, 11), serif('PAINTER', 24, 196, 8.35, 11))))
    p.fill(katakana('ビット', 276, 20, 8.6, 116, 15), NEON); p.fill(katakana('ペインター', 276, 116, 4.6, 68, 9), NEON)
    s = screen(p)
    s.text(51, 21, 'FILE:16  ' + 'The canvas is empty,', 15, 0) if False else None
    for i, t in enumerate(('FILE:16', 'The canvas is empty, and so are you.')): s.text(35, 21 + i, t, 15, 0)
    return s


def green():
    """The same type in black on a wall of green."""
    p = Pic(); p.r(NEON, 0, 0, 640, 360)
    p.fill(coarse(ImageChops.lighter(serif('PAINTER', 24, 20, 8.35, 11), serif('BIT', 616 - serif_width('BIT', 8.35), 188, 8.35, 11))), K)
    p.fill(katakana('ビットペインター', 32, 208, 3.6, 43, 8), K)
    s = screen(p)
    for i, t in enumerate(('FILE:02', 'Paint dries. You had one job.', '', 'NEXT: The Fill Tool Spills')): s.text(4, 34 + i * 2, t, 0, 8)
    return s


def kana():
    """The Japanese title takes over. The other one sits in the corner."""
    p = Pic()
    glow(p, ImageChops.lighter(katakana('ビット', 40, 24, 14, 150, 30, thin=.5), katakana('ペインター', 36, 196, 11, 118, 24, thin=.5)))
    m = coarse(ImageChops.lighter(serif('BIT', 476, 24, 3.6, 4.6, .9), serif('PAINTER', 476, 100, 1.75, 2.2))) if False else None
    s = screen(p)
    for i, (t, c) in enumerate((('BIT PAINTER', 8), ('', 0), ('FILE:08', 15), ('Sixteen colors.', 15), ('No way out.', 15))): s.text(60, 5 + i * 2, t, c, 0)
    return s


def cross():
    """Two words, one T."""
    p = Pic(); ux, uy = 6.0, 7.9; gap = .6
    x0 = 200; tx = x0 + sum(SERIF[c][0] + gap for c in 'PAIN') * ux + 5 * ux                 # the middle of the T
    m = serif('PAINTER', x0, 240, ux, uy, gap)
    for i, c in enumerate('BI'): m = ImageChops.lighter(m, serif(c, tx - SERIF[c][0] * ux / 2, 8 + i * 116, ux, uy))
    m = coarse(m); glow(p, m)
    p.fill(coarse(serif('T', tx - 5 * ux, 240, ux, uy)), NEON)
    p.fill(katakana('ビット', 32, 20, 7.2, 92, 13, down=True), NEON); p.fill(katakana('ペインター', 126, 20, 4.4, 57, 9, down=True), NEON)
    s = screen(p)
    for i, t in enumerate(('FILE:04', 'Two words.', 'One brush.', 'Nobody rinsed it.')): s.text(26, 21 + i * 2, t, 15, 0)
    return s


def metal():
    """Riveted plate, chrome letters and someone who sprays for a living."""
    p, rnd = Pic(), random.Random(2)
    p.shade(lambda x, y: .20 + .10 * math.sin(x / 90 + y / 60) + (rnd.random() - .5) * .03)
    for y in (0, 120, 240):                                           # plates
        for x in range(-80 * (y // 120 % 2), 640, 160):
            p.r(K, x, y, x + 4, y + 120); p.r(G5, x + 4, y + 4, x + 160, y + 8); p.r(G5, x + 4, y + 4, x + 8, y + 120); p.r(G1, x + 8, y + 112, x + 160, y + 116); p.r(K, x, y + 116, x + 160, y + 120)
            for rx in (20, 76, 136):
                for ry in (18, 98): p.e(K, x + rx + 2, y + ry + 3, 7, 7); p.e(G5, x + rx, y + ry, 6, 6); p.r(PALE, x + rx - 4, y + ry - 4, x + rx, y + ry)
    M = lambda c, *q: (p.p(c, *q), p.p(c, *[(639 - x, y) for x, y in q]))
    # hood and shoulders, light from the upper left
    M(K, (320, 0), (262, 4), (206, 44), (180, 120), (176, 214), (110, 246), (62, 300), (50, 360), (320, 360))
    M(G3, (320, 8), (266, 12), (214, 50), (190, 122), (186, 220), (118, 254), (72, 304), (60, 360), (320, 360))
    p.p(G5, (320, 8), (266, 12), (214, 50), (190, 122), (186, 220), (200, 214), (206, 130), (228, 66), (272, 32), (320, 26)); p.p(NEON, (300, 9), (266, 13), (222, 46), (232, 48), (270, 24), (300, 18))
    p.p(G4, (186, 220), (118, 254), (72, 304), (64, 340), (120, 280), (196, 240)); p.p(G2, (452, 122), (454, 220), (522, 254), (568, 304), (580, 360), (480, 360), (440, 250))
    for x, y in ((150, 262), (132, 300), (500, 270)): p.l(G2, 5, (x, y), (x + 16, y + 60), round_ends=False)
    M(K, (320, 34), (276, 42), (238, 74), (222, 130), (226, 214), (270, 262), (320, 262))
    # the face: half of it in the light
    M(G2, (320, 52), (282, 58), (250, 88), (240, 136), (250, 190), (320, 200)); p.p(G5, (312, 58), (284, 62), (256, 90), (246, 136), (254, 176), (300, 176), (312, 110)); p.p(G6, (300, 64), (284, 68), (262, 94), (280, 100), (304, 92))
    p.p(G4, (328, 60), (350, 64), (372, 84), (344, 96), (330, 92))
    M(K, (308, 118), (290, 104), (250, 96), (248, 108), (264, 132), (300, 134))                         # deep eye sockets under a frown
    for x in (278, 361): p.p(WHITE, (x - 16, 120), (x + 14, 120), (x + 10, 130), (x - 10, 130)); p.r(AMBER, x - 4, 118, x + 6, 130); p.r(K, x, 122, x + 4, 128)
    p.p(LIME, (246, 100), (252, 92), (290, 100), (306, 114), (290, 110)); p.p(G5, (394, 100), (388, 92), (350, 100), (334, 114), (350, 110))
    p.p(G6, (312, 112), (320, 112), (320, 156), (304, 156)); p.p(LIME, (262, 144), (290, 146), (284, 154), (262, 152))
    # a respirator with two filters
    M(K, (320, 146), (296, 152), (268, 176), (244, 172), (238, 184), (262, 200), (282, 262), (320, 266))
    p.p(GRAY, (320, 154), (300, 158), (276, 182), (290, 252), (320, 256)); p.p(G4, (320, 154), (340, 158), (364, 182), (350, 252), (320, 256)); p.p(WHITE, (312, 158), (300, 162), (284, 180), (290, 190), (308, 172))
    p.e(K, 320, 206, 22, 22); p.e(G5, 320, 206, 16, 16)
    for y in (196, 204, 212): p.r(K, 308, y, 332, y + 4)
    for x in (250, 390):
        p.e(K, x, 214, 42, 40); p.e(GRAY if x < 320 else G5, x, 214, 35, 33); p.e(K, x, 214, 27, 25); p.e(ORANGE, x, 214, 22, 20); p.e(AMBER, x - 4, 210, 14, 12)
        for i in range(-1, 2): p.r(K, x - 16, 212 + i * 8, x + 16, 216 + i * 8)
    p.p(WHITE, (222, 206), (228, 194), (240, 184), (246, 188), (234, 196), (228, 208))
    # chrome
    ux = 6.1; total = width('BIT', ux, 1.1); y1, y2 = 160, 264
    skew = lambda x, y: (x + (300 - y) * .16 - 16, y)
    m = coarse(ImageChops.lighter(slab('BIT', 34, 172, 7.4, 5.6, 1.0, skew), slab('PAINTER', 320 - width('PAINTER', 8.3, 1.0) / 2, 260, 8.3, 6.2, 1.0, skew)))
    body = m
    for i in (4, 8): body = ImageChops.lighter(body, shift(m, i, i))
    p.fill(grow(body, 4), K); p.fill(body, G2)
    def chrome(x, y):
        t = (y - 172) / 78 if y < 254 else (y - 260) / 87
        return WHITE if t < .1 else PALE if t < .24 else LIME if t < .38 else NEON if t < .5 else G1 if t < .57 + .03 * math.sin(x / 19) else G4 if t < .7 else G6 if t < .84 else PALE
    p.shade(chrome, mask=m); p.fill(ImageChops.subtract(m, shift(m, 4, 4)), WHITE)
    s = screen(p)
    return s


def machine():
    """What a machine sees when it looks at a painter."""
    p, rnd = Pic(), random.Random(9)
    body = Image.new('L', (640, 400)); d = ImageDraw.Draw(body)
    d.ellipse([376, 112, 444, 200], fill=255); d.rectangle([396, 180, 424, 226], fill=255)
    d.polygon([(322, 236), (394, 210), (426, 210), (498, 236), (510, 360), (310, 360)], fill=235)
    for a in ([(486, 246), (540, 262), (548, 190)], [(328, 246), (292, 310), (300, 370)]): d.line(a, fill=225, width=36, joint='curve')
    d.ellipse([528, 160, 570, 204], fill=255)
    a, b = body.filter(ImageFilter.GaussianBlur(5)).load(), body.filter(ImageFilter.GaussianBlur(26)).load()
    bands = [None, G2, G3, G4, G5, G6, NEON, LIME, AMBER, ORANGE]
    leaf = [(rnd.randrange(640), rnd.randrange(360), rnd.uniform(0, 6)) for _ in range(60)]
    for x, y, q in leaf: p.p(G1, (x, y), (x + math.cos(q) * 60, y + math.sin(q) * 60), (x + math.cos(q + .4) * 34, y + math.sin(q + .4) * 34))
    def heat(x, y):
        v = (a[x, y] * .62 + b[x, y] * .38) / 255 + math.sin(x / 13 + math.sin(y / 17) * 2) * .035
        return bands[min(9, int(v * 10.6))] if v > .1 else None
    p.shade(heat)
    t = turn(540, 50, 84, .95)
    for c, u0, u1, v in ((G5, 0, 58, 29), (G3, 58, 84, 31), (G4, 84, 98, 24), (G4, 98, 128, 10)): p.p(c, t(u0, -v), t(u1, -v), t(u1, v), t(u0, v))
    for v in (-16, 0, 16): p.p(G2, t(14, v), t(54, v), t(54, v + 4), t(14, v + 4))
    for x, y in ((396, 150), (426, 150)): p.e(WHITE, x, y, 7, 5)
    # brackets and a crosshair
    def bracket(x0, y0, x1, y1, c, n=24):
        for x, sx in ((x0, 1), (x1, -1)):
            for y, sy in ((y0, 1), (y1, -1)):
                p.r(c, min(x, x + n * sx), min(y, y + 4 * sy), max(x, x + n * sx), max(y, y + 4 * sy)); p.r(c, min(x, x + 4 * sx), min(y, y + n * sy), max(x, x + 4 * sx), max(y, y + n * sy))
    bracket(360, 100, 464, 212, WHITE); bracket(500, 36, 588, 144, AMBER, 16); bracket(8, 8, 632, 352, G5, 40)
    p.r(WHITE, 412, 84, 416, 100); p.r(WHITE, 412, 212, 416, 228); p.r(WHITE, 340, 156, 360, 160); p.r(WHITE, 464, 156, 484, 160)
    m = coarse(ImageChops.lighter(slab('BIT', 32, 28, 3.8, 5.7, 2.1), slab('PAINTER', 32, 124, 3.8, 5.7, 2.1)))
    p.fill(grow(m, 4), K); p.fill(m, G1); p.fill(ImageChops.subtract(m, grow(m, -4)), NEON)
    s = screen(p)
    for x, y in ((45, 9),): s.text(x, y, 'PAINT ON NOSE', 15, 0)
    s.text(63, 19, 'BRUSH, WIDE', 14, 0)
    for i, (k, v, c) in enumerate((('SUBJECT', 'HUMAN', 10), ('TOOL', 'BRUSH, WIDE, LOADED', 14), ('TEMP', '36.9 C', 10), ('CANVAS', 'UNPROTECTED', 10), ('UNDO', 'AVAILABLE', 10), ('INTENT', 'ART', 14))):
        s.text(4, 28 + i, k, 6, 0); s.text(12, 28 + i, v, c, 0)
    for i, (t, c) in enumerate((('SUGGESTED RESPONSE:', 6), ('> STAND STILL', 8), ('> OFFER A BLANK WALL', 8), ('■ ASK FOR A PORTRAIT', 15))): s.text(4, 36 + i, t, c, 0)
    for i in range(9): s.text(70, 28 + i, ''.join(rnd.choice('0123456789ABCDEF') for _ in range(7)), 5, 0)
    return s


def rain():
    """Characters falling in the dark. Some of them know where they are going."""
    s, rnd = Screen(80, 50, 'IBM CGA 8x8', 'VGA (default)', 7, 0), random.Random(16)
    s.palette, s.palette_name = PAL[:], 'custom'
    m = Image.new('L', (640, 400))
    for word, cx, y in (('BIT', 3, 24), ('PAINTER', 3, 198)):
        for c in word: m = ImageChops.lighter(m, slab(c, cx * 8, y, 8, 10.4)); cx += math.ceil(SLAB[c][0] - .3) + 2
    m = m.resize((80, 50), Image.BOX).load()
    thin = '01<>[]{}=+*?!$%&/\\|;:¿¡«»≡±≥≤⌠⌡÷≈°∙√ⁿ²■αßΓπΣσµτΦΘΩδ∞φε∩'; fat = '#@%&$8BRWMNQDOGASEXΣΩΦΘ¥£Æ█▓▒'
    for x in range(80):
        y = -rnd.randrange(40)
        while y < 46:
            n = rnd.randrange(8, 30)
            for i in range(n):
                if 0 <= y + i < 45: s.put(x, y + i, rnd.choice(thin), 1 if i < n * .3 else 2 if i < n * .6 else 3 if i < n * .85 else 4 if i < n - 1 else 6, 0)
            y += n + rnd.randrange(2, 14)
    for x in range(80):
        light = rnd.randrange(0, 18)
        for y in range(45):
            if m[x, y] > 120:
                k = (y + light) % 18; s.put(x, y, rnd.choice(fat[:-3]), 15 if k == 17 else 10 if k > 14 else 9 if k > 9 else 8, 3)
            elif m[x, max(0, y - 1)] > 120 and rnd.random() < .5:                  # letters that run, like wet paint
                for i in range(rnd.randrange(1, 6)):
                    if y + i < 45 and m[x, y + i] <= 120: s.put(x, y + i, rnd.choice(thin), 6 if i < 2 else 5, 0)
    for i, t in enumerate(("the wall", "is blank.", "fix that.")): s.text(44, 8 + i * 2, ' ' + t + ' ', 15, 0)
    s.put(54, 12, '☻', 14, 0)
    return s


def spline(*pts):
    """A smooth height for every x, through these points."""
    def at(x):
        i = max(0, min(len(pts) - 2, next((k for k in range(len(pts) - 1) if x < pts[k + 1][0]), len(pts) - 2)))
        a, b = pts[i], pts[i + 1]; before, after = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 2)]
        ma, mb = (b[1] - before[1]) / (b[0] - before[0]), (after[1] - a[1]) / (after[0] - a[0]); h = b[0] - a[0]; t = max(0, min(1, (x - a[0]) / h))
        return (2 * t ** 3 - 3 * t * t + 1) * a[1] + (t ** 3 - 2 * t * t + t) * h * ma + (3 * t * t - 2 * t ** 3) * b[1] + (t ** 3 - t * t) * h * mb
    return at


def desert():
    """Dunes, pyramids and too many planets. Somebody has started painting the big one."""
    p, rnd = Pic(), random.Random(4)
    p.shade(lambda x, y: .02 + max(0, y - 90) / 620)
    for _ in range(90): x, y = rnd.randrange(160) * 4, rnd.randrange(50) * 4; p.r(rnd.choice((G3, G4, G6, PALE)), x, y, x + 4, y + 4)
    def planet(cx, cy, r, dim=1.0):                                   # lit from the upper left, the rest lost in the dark
        def ball(x, y):
            u, v = (x - cx) / r, (y - cy) / r
            if u * u + v * v > 1: return None
            z = math.sqrt(1 - u * u - v * v); light = -.62 * u - .5 * v + .45 * z
            t = light * .78 * dim + .035 * math.sin(v * 9 + math.sin(u * 5) * 1.4)
            return t if t > .02 + max(0, y - 90) / 620 else None             # the night side is just sky
        p.shade(ball)
    ring = lambda a0, a1: [(500 + math.cos(a / 60 * 6.283) * 118, 166 + math.sin(a / 60 * 6.283) * 20 - math.cos(a / 60 * 6.283) * 32) for a in range(a0, a1 + 1)]
    for half in (0, 1):                                                # the far half of the ring, the planet, the near half
        for w, c in ((9, G6), (4, PALE)): p.d.line(ring(30, 60) if not half else ring(0, 30), fill=c, width=w)
        if not half: planet(500, 166, 68)
    planet(108, 160, 26, .9); planet(188, 128, 11, .8)
    # pyramids: one side in the light, one in the dark, courses of stone
    def pyramid(x, y, w, h, light=.6, painted=False):
        split = x + w * .16
        def side(u, v):
            t = (v - (y - h)) / h
            if not 0 <= t <= 1 or abs(u - x) > w * t: return None
            edge = x + (split - x) * t
            course = .05 * (int(v) // 4 % 3 == 0) + .05 * (((int(u) // 4 * 7 + int(v) // 4 * 13) % 11) == 0)
            return light - course - t * .08 if u < edge else .13 - course * .5
        p.shade(side)
        if painted:                                                    # amber from the top, still running
            cap = lambda u: y - h * .60 + 9 * math.sin(u / 7) + 14 * (int(u) // 8 % 3 == 0) + 12 * (int(u) // 8 % 5 == 1)
            p.shade(lambda u, v: (None if v > cap(u) or abs(u - x) > w * (v - (y - h)) / h or v < y - h else AMBER if u < x + (split - x) * (v - y + h) / h else BROWN))
    pyramid(96, 292, 84, 74, .42); pyramid(560, 300, 100, 92, .48); pyramid(318, 306, 166, 158, .66, True)
    # dunes, near ones darker, each with a lit crest and a slip face
    for ridge, a, crest in ((spline((-20, 286), (110, 270), (250, 296), (400, 282), (520, 296), (660, 276)), .40, .62), (spline((-20, 300), (90, 316), (230, 296), (380, 322), (540, 300), (660, 318)), .30, .62), (spline((-20, 338), (120, 318), (300, 344), (470, 324), (660, 348)), .20, .5)):
        p.shade(lambda x, y: None if y < ridge(x) else crest if y - ridge(x) < 5 else a * (.87 + max(-.27, min(.27, (ridge(x) - ridge(x + 8)) * .16))) - (y - ridge(x)) / 500 + (.03 if math.sin(y / 4.2 + x / 30 + math.sin(x / 50)) > .7 else 0), (0, 250, 640, 360))
    for i, x in enumerate((432, 460, 488, 516)):                      # a painting party on its way, with a ladder
        y = int(spline((-20, 300), (90, 316), (230, 296), (380, 322), (540, 300), (660, 318))(x)) // 4 * 4 + 4
        p.r(K, x, y - 20, x + 8, y); p.r(K, x - 4, y - 8, x + 12, y); p.r(AMBER if i == 0 else PALE, x, y - 24, x + 8, y - 20)
    ux = 4.7; x0 = 320 - (serif_width('BIT', ux, 1.6) + 30 + serif_width('PAINTER', ux, 1.6)) / 2
    m = coarse(ImageChops.lighter(serif('BIT', x0, 20, ux, 4.2, 1.6), serif('PAINTER', x0 + serif_width('BIT', ux, 1.6) + 30, 20, ux, 4.2, 1.6)))
    p.fill(coarse(grow(m, 4)), K); p.shade(lambda x, y: WHITE if y < 48 else PALE, mask=m)
    s = screen(p)
    return s


def eye():
    """A wet eye, a wet city, and a window with nothing painted on it yet."""
    p, rnd = Pic(), random.Random(6)
    cx, cy = 330, 160
    # the lids: tear duct low on the left, highest point left of the middle, outer corner a little higher
    top = spline((22, 220), (48, 202), (90, 152), (150, 104), (230, 72), (310, 64), (400, 80), (490, 118), (560, 160), (612, 192))
    bot = spline((22, 220), (60, 228), (110, 236), (190, 258), (290, 274), (380, 276), (470, 262), (550, 230), (612, 192))
    crease = spline((40, 168), (100, 104), (180, 58), (290, 32), (400, 42), (500, 78), (580, 128), (630, 168))
    def look(x, y):
        a, b = top(x), bot(x); r, q = math.hypot(x - cx, y - cy), math.atan2(y - cy, x - cx)
        if not a < y < b or not 22 < x < 612:                          # skin: a lid with a crease over it, a soft bag below
            t = .36 - math.hypot((x - 300) / 640, (y - 150) / 420) * .42 + .015 * math.sin(x / 23 + y / 11)
            if y <= a or (x > 612 and y < 192):
                g = crease(x) - y
                if 0 <= g < 7: return .12
                t += .07 * math.exp(-((g + 4) / 26) ** 2) - (.05 if g > 7 else 0) if g < 60 else 0
            else:
                g = y - b; t += .13 if g < 6 else -.07 if 26 < g < 33 else 0
            return max(.03, t)
        shadow = min(1, .25 + (y - a) / 44)
        if x < 62 and r > 100: return (.62 + .1 * math.sin(y / 3)) * shadow                                 # tear duct
        if r < 40: return K
        if r < 104:
            ray = math.sin(q * 34 + math.sin(q * 7) * 3) * .5 + math.sin(q * 61) * .5
            if r < 54 + ray * 6: return AMBER if shadow > .8 else ORANGE
            if r < 66 + ray * 8: return ORANGE if shadow > .8 else BROWN
            return (G2 if r > 97 else NEON if ray > .35 else G6 if ray > -.3 else G4) if shadow > .7 else G3 if ray > 0 else G2
        if r < 110: return G1
        ball = .93 - ((x - cx) / 330) ** 2 * .42 - max(0, 16 - (b - y)) / 60
        vein = abs(y - (196 + 9 * math.sin(x / 19) + (x - cx) * .05)) < 2.5 and (x < 130 or x > 530) or abs(y - (214 + 6 * math.sin(x / 13) - (x - cx) * .08)) < 2.5 and (x < 110 or 520 < x < 575)
        return (ball - .2 * vein) * shadow
    p.shade(look)
    for x, h, w in ((264, 44, 12), (280, 68, 16), (300, 52, 12), (352, 60, 12), (366, 82, 16), (386, 48, 12)):
        p.r(G1, x, 220 - h, x + w, 224)
        for _ in range(5): a, b = x + rnd.randrange(w // 4) * 4, 220 - rnd.randrange(1, h // 4) * 4; p.r(PALE, a, b, a + 4, b + 4)
    p.p(WHITE, (280, 104), (320, 96), (320, 132), (280, 138)); p.r(WHITE, 284, 144, 296, 152)
    # lashes: they grow from the edge of the lid, fan out, curl up and come in uneven clumps
    p.d.line([(x, top(x) + 2) for x in range(24, 613, 4)], fill=K, width=9)
    def lash(x, y, dx, dy, w):
        last = None
        for i in range(9):
            t = i / 8; q = (x + dx * t, y + dy * (t ** 1.6 if dy < 0 else t))
            if last: p.l(K, max(3, round(w * (1 - t * .75))), last, q, round_ends=False)
            last = q
    # a thick line along the lid, and lashes only where they show: sweeping out past the corner
    for i in range(3): p.d.line([(x, top(x) - 2 * i) for x in range(150 + 60 * i, 606, 4)], fill=K, width=7)
    for x, dx, dy in ((470, 40, -58), (506, 54, -56), (540, 62, -48), (570, 62, -36), (596, 52, -20)): lash(x, top(x), dx, dy, 15)
    for x in (430, 474, 512, 548, 580): lash(x, bot(x) + 2, 8 + (x - 430) / 12, 13, 6)
    m = Image.new('L', (640, 400)); d = ImageDraw.Draw(m); x = 24
    p.r(K, 0, 296, 640, 360)
    for c in 'BIT PAINTER':                                            # narrow letters across the bottom, like credits
        if c == ' ': x += 34; continue
        for line in LINE[c][1]: d.line([(x + 5 + a * 4.4, 308 + b * 2.9) for a, b in line], fill=255, width=10, joint='curve')
        x += LINE[c][0] * 4.4 + 27
    m = m.transform(m.size, Image.AFFINE, (1, 0, -(640 - x + 3) / 2, 0, 1, 0)); m = coarse(m)
    p.shade(lambda x, y: PALE if y < 324 else NEON, mask=m)
    s = screen(p)
    return s


# Heavy slab letters with feet, for slugfest() only: width, outline, holes, 14 units high.
FEET = {
    'A': (11.6, [(2.2, 0), (7.6, 0), (10.4, 10.8), (11.6, 10.8), (11.6, 14), (6, 14), (6, 11), (6.9, 11), (6.6, 9.7), (4.2, 9.7), (3.9, 11), (4.8, 11), (4.8, 14), (0, 14), (0, 10.8), (.7, 10.8), (3, 3), (2.2, 3)], [[(5.1, 4), (5.7, 4), (6.3, 7), (4.6, 7)]]),
    'S': (10, [(0, 2), (2, 0), (9.6, 0), (9.6, 4.8), (6.8, 4.8), (6.2, 3.2), (3.8, 3.2), (3.8, 5.2), (8, 5.2), (10, 7.2), (10, 12), (8, 14), (.2, 14), (.2, 9.2), (3, 9.2), (3.6, 10.8), (6.2, 10.8), (6.2, 8.6), (2, 8.6), (0, 6.6)], []),
    'C': (9.8, [(2.4, 0), (9.8, 0), (9.8, 5.2), (7, 5.2), (6.4, 3.4), (3.9, 3.4), (3.9, 10.6), (6.4, 10.6), (7, 8.8), (9.8, 8.8), (9.8, 12), (7.8, 14), (2.4, 14), (0, 11.6), (0, 2.4)], []),
    'I': (6, [(0, 0), (6, 0), (6, 3), (4.9, 3), (4.9, 11), (6, 11), (6, 14), (0, 14), (0, 11), (1.1, 11), (1.1, 3), (0, 3)], []),
    'R': (10.8, [(0, 0), (7.6, 0), (9.8, 2.2), (9.8, 6.4), (8.2, 8.2), (9.2, 11), (10.8, 11), (10.8, 14), (7, 14), (5, 9), (4.8, 9), (4.8, 11), (5.8, 11), (5.8, 14), (0, 14), (0, 11), (1.1, 11), (1.1, 3), (0, 3)], [_box(4.8, 3, 6.4, 6.2)]),
    'T': (11, [(0, 0), (11, 0), (11, 5.4), (8.4, 5.4), (7.8, 3.4), (7.4, 3.4), (7.4, 11), (8.6, 11), (8.6, 14), (2.4, 14), (2.4, 11), (3.6, 11), (3.6, 3.4), (3.2, 3.4), (2.6, 5.4), (0, 5.4)], []),
}
# The top line's letters: whole characters wide and half characters high, so blocks draw them without a flaw.
DOTS = {'S': '### ### #.. ### ### ..# ### ###', 'U': '#.# #.# #.# #.# #.# #.# ### ###', 'P': '### ### #.# #.# ### ### #.. #..', 'E': '### ### #.. ##. ##. #.. ### ###', 'R': '### ### #.# #.# ##. ##. #.# #.#',
        'M': '#...# ##.## ##### #.#.# #...# #...# #...# #...#', 'A': '### ### #.# #.# ### ### #.# #.#', 'C': '### ### #.. #.. #.. #.. ### ###', 'H': '#.# #.# #.# ### ### #.# #.# #.#', 'I': '# # # # # # # #', 'N': '#..# ##.# ##.# #### #### #.## #.## #..#'}


def slugfest():
    """The attract screen of a run-and-gun: SUPER MACHINE, and ASCII ART in cracked slabs on a wall something came through."""
    p, rnd = Pic(), random.Random(7)
    grain = [rnd.uniform(-.025, .025) for _ in range(100)]
    p.shade(lambda x, y: .34 - math.hypot((x - 320) / 640, (y - 180) / 400) * .32 + grain[y // 4])
    # the hole, with the wall peeled back round it and wet paint inside
    def star(cx, cy, r, thin, n, seed):
        q = random.Random(seed); return [(cx + math.cos(i / n * 6.283) * r * (q.uniform(.85, 1.15) if i % 2 else .55), cy + math.sin(i / n * 6.283) * r * thin * (q.uniform(.85, 1.15) if i % 2 else .55)) for i in range(n)]
    p.p(G2, *star(334, 246, 262, .52, 34, 3)); p.p(G6, *star(330, 240, 246, .52, 34, 3)); p.p(K, *star(332, 244, 222, .52, 34, 3))
    for x, y in ((40, 120), (606, 140), (590, 330), (60, 320), (130, 60)):                    # cracks running out of it
        a, b = 334, 204; q = [(a, b)]
        for i in range(1, 7): t = i / 6 * 1.35; q.append((a + (x - a) * t / 1.35 + rnd.uniform(-9, 9), b + (y - b) * t / 1.35 + rnd.uniform(-9, 9)))
        p.l(K, 5, *q, round_ends=False)
    def letters(word, x, y, u, first=1.0, gap=.7):
        """Every letter keeps the same proportions; first makes the initial bigger, growing upward."""
        out = []
        for i, c in enumerate(word):
            w, outer, holes = FEET[c]; k = u * (first if i == 0 else 1); m = Image.new('L', (640, 400)); d = ImageDraw.Draw(m); top = y + 14 * u * .92 - 14 * k * .92
            for poly, v in [(outer, 255)] + [(h, 0) for h in holes]: d.polygon([(x + a * k, top + b * k * .92) for a, b in poly], fill=v)
            out.append(coarse(m)); x += w * k + gap * u
        return out
    size = lambda word, u, first=1.0: sum(FEET[c][0] * u * (first if i == 0 else 1) + .7 * u for i, c in enumerate(word)) - .7 * u
    U = 9.4
    lines = [(letters('ASCII', 322 - size('ASCII', U, 1.36) / 2, 88, U, 1.36), 88), (letters('ART', 322 - size('ART', U) / 2, 222, U), 222)]
    for ms, y0 in lines:
        whole = ms[0]
        for m in ms[1:]: whole = ImageChops.lighter(whole, m)
        thick = whole
        for i in (4, 8, 12): thick = ImageChops.lighter(thick, shift(whole, -i // 2 // 4 * 4, i))
        p.fill(coarse(grow(thick, 6)), K); p.fill(thick, G2)
        p.shade(lambda x, y: .83 - max(0, y - y0 + 10) / 121 * .47 + .03 * math.sin(x / 9 + y / 5), mask=whole)
        p.fill(ImageChops.subtract(whole, shift(whole, 4, 4)), PALE); p.fill(ImageChops.subtract(whole, shift(whole, -4, -4)), G4)
        # cracks in the slabs: a dark line with a lit lip under it, only where there is letter
        crack, lip = Image.new('L', (640, 400)), Image.new('L', (640, 400)); dc, dl = ImageDraw.Draw(crack), ImageDraw.Draw(lip)
        for m in ms:
            x0, t0, x1, b0 = m.getbbox()
            for _ in range(3):
                side = rnd.random() < .5; x, y = (x0 if side else x1), rnd.uniform(t0 + 10, b0 - 14); q = [(x, y)]
                for _ in range(rnd.randrange(3, 5)): x += (1 if side else -1) * rnd.uniform(7, 14); y += rnd.choice((-1, 1)) * rnd.uniform(3, 12); q.append((x, y))
                dc.line(q, fill=255, width=4); dl.line([(a, b + 4) for a, b in q], fill=255, width=4)
        p.fill(ImageChops.multiply(coarse(lip), whole), LIME); p.fill(ImageChops.multiply(coarse(crack), whole), G1)
    # the top line, dot by dot, over the wall and beside the big A
    x, m = 224, Image.new('L', (640, 400)); d = ImageDraw.Draw(m)
    for c in 'SUPER MACHINE':
        if c == ' ': x += 8; continue
        rows = DOTS[c].split()
        for n_, row in enumerate(rows):
            for i, v in enumerate(row):
                if v == '#': d.rectangle([x + i * 8, 40 + n_ * 4, x + i * 8 + 7, 43 + n_ * 4], fill=255)
        x += len(rows[0]) * 8 + 8
    p.r(K, 216, 32, x, 80); p.shade(lambda x, y: WHITE if y < 56 else PALE, mask=m)
    # paint thrown out through the hole
    solid = Image.new('L', (640, 400))
    for ms, _ in lines:
        for q in ms: solid = ImageChops.lighter(solid, q)
    solid = grow(solid, 16).load()
    for _ in range(90):
        a, r = rnd.uniform(0, 6.283), rnd.uniform(170, 330); x, y = 334 + math.cos(a) * r, 236 + math.sin(a) * r * .5
        if 84 < y < 332 and 8 < x < 624 and not solid[int(x), int(y)]: n = rnd.choice((4, 4, 8)); p.r(rnd.choice((AMBER, ORANGE)), x // 4 * 4, y // 4 * 4, x // 4 * 4 + n, y // 4 * 4 + n)
    s = screen(p)
    s.text(37, 43, 'TIME 30', 14, 0); s.text(2, 43, 'BIT PAINTER', 10, 0); s.text(71, 43, 'LEVEL-4', 10, 0)
    return s


# Name in the menu, drawing.
TITLES = [
    ('Paint the town', city), ('Wet eye', eye), ('Painted desert', desert), ('Fumes', metal), ('Episode 16', card),
    ('Subject: human', machine), ('Green rain', rain), ('Hallway', hallway), ('Paint of tomorrow', advert), ('Tube war', tubewar),
    ('Paint dries', green), ('Katakana', kana), ('Two words, one T', cross), ('Super machine', slugfest),
]
