"""The still layers of the phones' title screens (js/phonetitles.js draws the rest): js/phone/<rows>.js, one per screen height.
48 columns of 8x8 PC characters, as many rows as the phone is tall; one art pixel is about one point on an iPhone. Run: python3 tools/demo-art/phone_titles.py"""
import base64, io, json, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import titlekit as T, titles as TT
from titlekit import *

W = 384
ROWS = range(68, 117, 4)                   # the same list is in js/phonetitles.js


class Tall(T.Pic):
    def __init__(self, h):
        self.h = h; self.im = Image.new('RGB', (W, h), K); self.d = ImageDraw.Draw(self.im)

    def shade(self, f, box=None, mask=None):
        super().shade(f, box or (0, 0, W, self.h), mask)

    def mask(self): return Image.new('L', (W, self.h))


def coarse(m):
    w, h = m.size
    return m.resize((w // 4, h // 4), Image.BOX).point(lambda v: 255 if v > 127 else 0).resize((w, h), Image.NEAREST)


def over(draw, h):
    """What draw(p) paints, as a see-through layer: opaque wherever black and white paper give the same."""
    out = []
    for paper in (K, WHITE):
        p = Tall(h); p.r(paper, 0, 0, W, h); draw(p); out.append(screen(p).image().convert('RGB'))
    same = ImageChops.difference(*out).convert('L').point(lambda v: 0 if v else 255); im = out[0].copy(); im.putalpha(same); return im


def kana(h, text, x, y, k, step, w):
    """Katakana down the page."""
    m = Image.new('L', (W, h)); d = ImageDraw.Draw(m)
    for i, c in enumerate(text):
        for n_, line in enumerate(TT.KANA[c]):
            f = w / 2 * (.55 if (c, n_) in (('ビ', 2), ('ビ', 3), ('ペ', 1)) else 1)
            pts = [(x + a * k, y + i * step + b * k) for a, b in line]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                n = math.hypot(bx - ax, by - ay) or 1; u, v = (bx - ax) / n, (by - ay) / n
                d.polygon([(ax - v * f, ay + u * f), (bx - v * f, by + u * f), (bx + v * f, by - u * f), (ax + v * f, ay - u * f)], fill=255)
                for a, b in ((ax, ay), (bx, by)): d.ellipse([a - f, b - f, a + f, b + f], fill=255)
    return coarse(m)


def screen(pic):
    rows = pic.h // 8
    s = Screen(48, rows, 'IBM CGA 8x8', 'VGA (default)', 7, 0)
    s.palette, s.palette_name = PAL[:], 'custom'
    px = pic.im.load()
    for cy in range(rows):
        for cx in range(48):
            q = []
            for qy in (0, 4):
                for qx in (0, 4):
                    seen = [px[cx * 8 + qx + i, cy * 8 + qy + j] for j in range(4) for i in range(4)]
                    q.append(max(set(seen), key=seen.count))
            if len(set(q)) > 1 and not all(c in RGB for c in q):
                mean = tuple(sum(c[a] for c in q) // 4 for a in range(3))
                if max(abs(c[a] - mean[a]) for c in q for a in range(3)) < 14: q = [mean] * 4
            s.put(cx, cy, *T._cell(tuple(q)))
    return s


def city_(h, wet=True, guys=True, ids=None):
    """The four agents again, at the bottom of a very tall street."""
    p, rnd, spill, wins = Tall(h), random.Random(21), random.Random(5), []; P = lambda x, y, z=0: (192 + (x - y) * 32, 96 + (x + y) * 16 - z); g = h - 200
    def quad(c, *pts): p.p(c, *[P(*q) for q in pts])
    def tower(sx, sy, n, z1, lit, paint=None):
        x, y = ((sx - 192) / 32 + (sy - 96) / 16) / 2 - n / 2, ((sy - 96) / 16 - (sx - 192) / 32) / 2 - n / 2; z1 = max(60, z1)
        quad(K, (x - .2, y - .2, z1 + 6), (x + n + .2, y - .2, z1 + 6), (x + n + .2, y + n + .2, 0), (x - .2, y + n + .2, 0)); quad(K, (x - .15, y + n + .15), (x + n + .15, y + n + .15), (x + n + .15, y + n + .15, z1 + 5), (x - .15, y + n + .15, z1 + 5))
        quad(G3, (x, y + n), (x + n, y + n), (x + n, y + n, z1), (x, y + n, z1)); quad(G2, (x + n, y), (x + n, y + n), (x + n, y + n, z1), (x + n, y, z1))
        quad(G4, (x, y, z1), (x + n, y, z1), (x + n, y + n, z1), (x, y + n, z1)); quad(G1, (x + .25, y + .25, z1), (x + n - .25, y + .25, z1), (x + n - .25, y + n - .25, z1), (x + .25, y + n - .25, z1))
        if ids:                                                                                    # 1 roof, 2 left wall, 3 right wall, 4 edge
            f = lambda c, *pts: ids.p((c, 0, 0), *[P(*v) for v in pts])
            f(0, (x - .2, y - .2, z1 + 6), (x + n + .2, y - .2, z1 + 6), (x + n + .2, y + n + .2, 0), (x - .2, y + n + .2, 0)); f(0, (x - .15, y + n + .15), (x + n + .15, y + n + .15), (x + n + .15, y + n + .15, z1 + 5), (x - .15, y + n + .15, z1 + 5))
            f(2, (x, y + n), (x + n, y + n), (x + n, y + n, z1), (x, y + n, z1)); f(3, (x + n, y), (x + n, y + n), (x + n, y + n, z1), (x + n, y, z1)); f(1, (x, y, z1), (x + n, y, z1), (x + n, y + n, z1), (x, y + n, z1))
            for q in ((P(x, y + n, z1), P(x + n, y + n, z1)), (P(x + n, y + n, z1), P(x + n, y, z1)), (P(x + n, y + n, z1), P(x + n, y + n)), (P(x, y, z1), P(x + n, y, z1)), (P(x, y, z1), P(x, y + n, z1))): ids.l((4, 0, 0), 4, *q, round_ends=False)
        for z in range(int(z1) - 28, 4, -24):
            for k in range(n * 2):
                for side in (0, 1):
                    a, b = P(x + k / 2 + .25, y + n, z) if side == 0 else P(x + n, y + k / 2 + .25, z)
                    on = rnd.random() < lit; a, b = round(a / 4) * 4 - 4, round(b / 4) * 4 - 4
                    col = (rnd.choice((NEON, NEON, LIME, PALE)) if side == 0 else G6) if on else K; p.r(col, a, b, a + 8, b + 12); wins.append((a, b, col, NEON if side == 0 else G6))
        if paint and wet:                                                                                  # a bucket went over on the roof
            quad(paint[0], (x + .25, y + .25, z1), (x + n - .1, y + .25, z1), (x + n, y + n, z1), (x + .25, y + n - .1, z1))
            for side in (0, 1):
                k = 0
                while k < n * 8:
                    w = spill.choice((1, 2, 2)); drop = spill.uniform(.08, .62) * z1; k2 = min(n * 8, k + w)
                    f = (lambda u: (x + u / 8, y + n)) if side == 0 else (lambda u: (x + n, y + u / 8))
                    quad(paint[side], (*f(k), z1), (*f(k2), z1), (*f(k2), z1 - drop), (*f(k), z1 - drop)); k = k2
        for q in ((P(x, y + n, z1), P(x + n, y + n, z1)), (P(x + n, y + n, z1), P(x + n, y, z1)), (P(x + n, y + n, z1), P(x + n, y + n)), (P(x, y, z1), P(x + n, y, z1)), (P(x, y, z1), P(x, y + n, z1))): p.l(G6 if not (paint and wet) else paint[2], 4, *q, round_ends=False)
    top = 180; up = lambda sy, n, roof: sy - n * 16 - roof                                             # height that puts the roof at that line
    p.shade(lambda x, y: .06 + .07 * max(0, y - top) / (h - top))
    for sx, sy, n, roof, pt in ((192, g - 130, 2, top + 34, None), (112, g - 96, 2, top + 70, None), (272, g - 96, 2, top + 6, (NEON, G6, LIME)), (28, g - 40, 3, top + 26, (AMBER, ORANGE, AMBER) if h > 760 else None), (356, g - 40, 3, top + 96, None), (-6, g + 40, 2, g - 190, None), (390, g + 40, 2, g - 150, None)):
        tower(sx, sy, n, up(sy, n, roof), .55, pt)
    p.p(K, (0, g + 60), (384, g + 60), (384, h), (0, h))
    if ids:
        ids.p(K, (0, g + 60), (384, g + 60), (384, h), (0, h)); [ids.e(K, x, y + 4, r + 8, r * .24 + 8) for x, y, r in ((192, g + 14, 150), (70, g + 22, 60), (320, g + 22, 56))]
    for x, y, r in ((192, g + 14, 150), (70, g + 22, 60), (320, g + 22, 56)): p.e(K, x, y + 4, r + 8, r * .24 + 8)
    for x, y, r in ((192, g + 14, 150), (70, g + 22, 60), (320, g + 22, 56)): p.e(G6, x, y, r, r * .24)
    if not guys:                                                                                   # the back pair stands further up the street
        p.p(K, (104, g - 72), (280, g - 72), (320, g), (64, g)); p.e(K, 192, g - 66, 100, 22); p.e(G6, 192, g - 68, 92, 17); p.p(G6, (150, g - 60), (234, g - 60), (250, g), (134, g)); p.e(NEON, 170, g - 62, 28, 4)
        if ids: ids.p(K, (104, g - 72), (280, g - 72), (320, g), (64, g)); ids.e(K, 192, g - 66, 100, 22)
    for x, y in ((180, g + 36), (90, g + 28), (290, g + 30)): p.e(NEON, x, y, 32, 5)
    for i, (x, y) in enumerate(((60, g - 104), (132, g - 92), (200, g - 92), (272, g - 104)) if guys else ()):
        y = y // 4 * 4; p.sprite(TT.AGENT, x // 4 * 4, y, 4, {'G': G2, 'P': GRAY}, flip=i > 1); t = turn(x + (4 if i < 2 else 52), y + 36, -112 if i < 2 else -68, .62)
        if i in (0, 3): p.p(K, t(-4, -10), t(62, -14), t(62, -36), t(108, -36), t(108, 36), t(62, 36), t(62, 14), t(-4, 10)); p.p(BROWN, t(0, -6), t(62, -6), t(62, 6), t(0, 6)); p.p(GRAY, t(62, -28), t(74, -28), t(74, 28), t(62, 28)); p.p(AMBER, t(74, -28), t(102, -28), t(102, 28), t(74, 28))
    p.r(K, 0, 0, W, top - 12); p.r(G4, 0, top - 12, W, top - 8)
    return screen(p), wins, top, g


def city(h):
    ids = Tall(h); im, wins, top, g = city_(h, False, False, ids); im = im.image().convert('RGB'); px = im.load(); q = ids.im.load(); keep = []
    for a, b, c, on in wins:                                                                       # windows nothing stands in front of
        if 0 <= a < W - 8 and top < b < g - 30 and all(px[a + i, b + j] == c for i in range(8) for j in range(12)): keep.append((a, b, int(c != K), int(on == NEON)))
    side = [''.join(str(q[x * 4 + 2, y * 4 + 2][0]) for x in range(96)) for y in range(h // 4)]
    return [im], dict(windows=keep, top=top, ground=g, side=side, agent=TT.AGENT)


SEG = {'1': 'bc', '6': 'afgedc'}


def hand(h):
    """An artificial hand, held out like the one on the famous ceiling, draws the b with light, over a street of signs. Layers: the street, the arm (its fingertip at 8, 200)."""
    p, rnd = Tall(h), random.Random(14); end = h - 210
    p.shade(lambda x, y: .02 + .09 * y / end, (0, 0, W, end))
    for x, w, top, c in ((0, 72, 130, G1), (64, 56, 60, G1), (300, 84, 90, G1), (250, 60, 20, G1), (120, 60, 190, G2), (0, 44, 250, G2), (330, 54, 210, G2), (176, 80, 250, G1)):
        p.r(K, x - 4, top - 4, x + w + 4, end); p.r(c, x, top, x + w, end); p.r(G3, x, top, x + w, top + 4)
        for a in range(x + 8, x + w - 8, 12):
            for b in range(top + 16, end - 20, 20):
                if rnd.random() < .34: p.r(rnd.choice((G3, G3, G4, G5)), a // 4 * 4, b // 4 * 4, a // 4 * 4 + 4, b // 4 * 4 + 8)
    signs = []
    for text, x, y, k, ink, bg in (('ペイント', 316, 96, 4.4, G6, G1), ('ビット', 228, 60, 3.6, ORANGE, UMBER), ('ペインター', 264, max(150, end - 330), 3.6, G5, K)):
        n, st, wide = len(text), k * 12, round(k * 15 / 4) * 4; y1 = y + st * n + 12
        if y1 > end - 16: continue
        p.r(K, x - 8, y - 12, x + wide + 8, y1 + 8); p.r(ink, x - 4, y - 8, x + wide + 4, y1 + 4); p.r(bg, x, y - 4, x + wide, y1); p.fill(kana(h, text, x + k * 2.4, y + 4, k, st, 4.6), ink); signs.append([x - 4, y - 8, wide + 8, int(y1 - y + 12)])
    for a, b, d in ((0, 384, 40), (0, 260, 70), (120, 384, 24)):                                       # cables across the street
        for x in range(a, b, 4): p.r(K, x, int(36 + d * math.sin((x - a) / (b - a) * 3.14)) // 4 * 4, x + 4, int(36 + d * math.sin((x - a) / (b - a) * 3.14)) // 4 * 4 + 4)
    p.r(K, 0, end, W, h); street = screen(p)
    def arm(p):
        def limb(a, b, w0, w1, face, lit, dark):                                                       # a tapered plate with a lit top edge
            n = math.hypot(b[0] - a[0], b[1] - a[1]); u, v = (b[0] - a[0]) / n, (b[1] - a[1]) / n; o = lambda q, w: (q[0] - v * w, q[1] + u * w)
            if v * 0 + u < 0: u, v = u, v
            sg = 1 if u >= 0 else -1; q = lambda w0_, w1_: (o(a, w0_ * sg), o(b, w1_ * sg))
            p.p(K, *q(-w0 - 5, -w1 - 5), *q(w0 + 5, w1 + 5)[::-1]); p.p(face, *q(-w0, -w1), *q(w0, w1)[::-1]); p.p(lit, *q(-w0, -w1), *q(-w0 * .35, -w1 * .35)[::-1]); p.p(dark, *q(w0 * .45, w1 * .45), *q(w0, w1)[::-1])
        def joint(x, y, r, c=GRAY):
            p.e(K, x, y, r + 5, r + 5); p.e(c, x, y, r, r); p.e(K, x, y, r * .5, r * .5); p.e(AMBER, x, y, r * .28, r * .28)
        # the pose of the painted ceiling: a level arm, the first finger held out, the others hanging. Fingertip at 8, 200
        for dy, c in ((0, ORANGE), (11, G5), (21, BROWN)): p.l(K, 12, (214, 200 + dy * .7), (300, 214 + dy), (384, 206 + dy)); p.l(c, 6, (214, 200 + dy * .7), (300, 214 + dy), (384, 206 + dy))
        limb((226, 172), (400, 146), 21, 32, GRAY, WHITE, G4)
        for x, yy in ((272, 165), (322, 158), (334, 156)): p.p(K, (x, yy - 30), (x + 5, yy - 30), (x + 9, yy + 30), (x + 4, yy + 30))
        joint(222, 176, 25)
        def finger(pts, ws, face, lit, dark, tip=True):                                               # one outline around all its joints
            segs = list(zip(pts, pts[1:], ws, ws[1:]))
            def body(c, g):
                for (ax, ay), (bx, by), wa, wb in segs:
                    n = math.hypot(bx - ax, by - ay); u, v = (bx - ax) / n, (by - ay) / n
                    p.p(c, (ax - v * (wa + g), ay + u * (wa + g)), (bx - v * (wb + g), by + u * (wb + g)), (bx + v * (wb + g), by - u * (wb + g)), (ax + v * (wa + g), ay - u * (wa + g)))
                for (x, y), w in list(zip(pts, ws))[0 if g else 1:]: p.e(c, x, y, w + g, w + g)
            body(K, 5); body(dark, 0)
            for (ax, ay), (bx, by), wa, wb in segs:                                                    # light falls from the upper left
                n = math.hypot(bx - ax, by - ay); u, v = (bx - ax) / n, (by - ay) / n; sg = 1 if (v * -.5 - u * -.86) < 0 else -1; o = lambda x, y, w: (x - v * w * sg, y + u * w * sg)
                p.p(face, o(ax, ay, wa), o(bx, by, wb), o(bx, by, -wb * .3), o(ax, ay, -wa * .3)); p.p(lit, o(ax, ay, wa), o(bx, by, wb), o(bx, by, wb * .45), o(ax, ay, wa * .45))
            for (x, y), w in list(zip(pts, ws))[1:-1]: p.e(K, x, y, 5, 5)
        # the little, ring and middle finger, one behind the other, each hanging a little lower
        finger([(176, 206), (158, 244), (170, 270)], (11, 10, 7), G4, G5, G2); finger([(156, 204), (126, 236), (128, 266)], (12, 11, 8), G5, G6, G3); finger([(140, 196), (94, 216), (76, 246)], (13, 12, 8), G6, NEON, G4)
        # back of the hand
        p.p(K, (120, 154), (152, 140), (214, 146), (222, 208), (190, 226), (140, 214)); p.p(GRAY, (126, 160), (153, 146), (209, 152), (216, 204), (188, 219), (142, 208)); p.p(WHITE, (126, 160), (153, 146), (209, 152), (210, 160), (154, 156), (130, 170)); p.p(G4, (142, 208), (188, 219), (216, 204), (214, 190), (184, 205), (144, 196))
        p.r(K, 164, 168, 196, 172); p.r(K, 172, 180, 196, 184)
        # the thumb, in front, loose; and the finger that points, with a lens in its tip
        finger([(190, 206), (152, 226), (116, 222)], (13, 12, 8), GRAY, WHITE, G4)
        finger([(138, 172), (82, 178), (44, 190), (20, 198)], (15, 13, 11, 9), GRAY, WHITE, G4); joint(138, 172, 14)
        p.r(K, 4, 188, 20, 212); p.r(NEON, 8, 192, 16, 208); p.r(LIME, 8, 196, 16, 204)
    return [street.image(), over(arm, h)], dict(end=end, name=h - 196, signs=signs)


def bake(rows):
    out = {}
    for f in (hand, city):
        layers, meta = f(rows * 8); sheet = Image.new('RGBA', (W * len(layers), rows * 8)); b = io.BytesIO()
        for k, l in enumerate(layers): sheet.paste(l.convert('RGBA'), (k * W, 0))
        sheet.save(b, 'PNG', optimize=True); out[f.__name__] = dict(meta, png=base64.b64encode(b.getvalue()).decode())
    with open(os.path.join(HERE, '..', '..', 'js', 'phone', f'{rows}.js'), 'w', encoding='utf8', newline='\n') as o:
        o.write('// generated by tools/demo-art/phone_titles.py\nBP_PHONE.layers[%d] = %s;\n' % (rows, json.dumps(out)))


if __name__ == '__main__':
    from multiprocessing import Pool
    os.makedirs(os.path.join(HERE, '..', '..', 'js', 'phone'), exist_ok=True)
    with Pool(4) as pool: pool.map(bake, ROWS)
