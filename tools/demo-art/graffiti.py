"""Graffiti wall demo: a bubble-letter throw-up on a brick wall with thin swishes.

The picture is drawn as smooth, anti-aliased vector art at 4x screen size, then every
8x16 text cell is matched against the block glyphs (█ ▀ ▄ ▌ ▐ ░ ▒ ▓) in every colour pair.
Clean edges come out as ▀▄▌▐ staircases and soft edges as ░▒ dither: the way hand-made
ANSI does slants and swishes. Needs Pillow, numpy and a TrueType/OpenType font; if no font
is found it falls back to the cells baked into graffiti.json."""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Art, VGA, FONT

HERE = os.path.dirname(os.path.abspath(__file__))
BAKED = os.path.join(HERE, 'graffiti.json')
FONTS = ['/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 'C:/Windows/Fonts/arialbd.ttf',
         'C:/Windows/Fonts/verdanab.ttf', '/Library/Fonts/Arial Bold.ttf']
SS = 4                     # supersampling
W, H = 640 * SS, 480 * SS  # 80x30 cells of 8x16 px


def bezier(p0, p1, p2, p3, n=120):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return out


def grow(mask, r):
    """Rounded dilation by about r screen px."""
    from PIL import ImageFilter
    if r <= 0:
        return mask
    return mask.filter(ImageFilter.GaussianBlur(r * SS / 2)).point(lambda v: 255 if v > 18 else 0)


def word_mask(font_path, word, box, bounce, tilt, size=300, spacing=0.06):
    """Draws a word letter by letter (each with its own bounce and tilt) as a thin skeleton,
    fitted into box=(x, y, w, h) in screen px."""
    from PIL import Image, ImageDraw, ImageFont
    font = ImageFont.truetype(font_path, size)
    pieces, x = [], 0
    for i, ch in enumerate(word):
        g = Image.new('L', (size * 2, size * 2), 0)
        ImageDraw.Draw(g).text((size // 2, size * 3 // 2), ch, font=font, fill=255, anchor='ls')
        g = g.rotate(tilt[i], resample=Image.BICUBIC, center=(size // 2, size * 3 // 2))
        pieces.append((g, x, bounce[i]))
        x += int(font.getlength(ch) * 1.0 + size * spacing)
    canvas = Image.new('L', (x + size * 2, size * 3), 0)
    for g, gx, b in pieces:
        canvas.paste(255, (gx, size // 2 + b * size // 40), g)
    canvas = canvas.crop(canvas.getbbox())
    bx, by, bw, bh = box
    canvas = canvas.resize((bw * SS, bh * SS), Image.LANCZOS)
    full = Image.new('L', (W, H), 0)
    full.paste(canvas, (bx * SS, by * SS))
    return full.point(lambda v: 255 if v > 100 else 0)


def shift(mask, dx, dy):
    from PIL import Image
    out = Image.new('L', mask.size, 0)
    out.paste(mask, (dx, dy))
    return out


def union(*ms):
    from PIL import ImageChops
    out = ms[0]
    for m in ms[1:]:
        out = ImageChops.lighter(out, m)
    return out


def taper(points, w0, w1):
    """A brush stroke whose width runs from w0 to w1 screen px along the path."""
    from PIL import Image, ImageDraw
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    n = len(points)
    for i, (x, y) in enumerate(points):
        r = (w0 + (w1 - w0) * i / max(1, n - 1)) * SS / 2
        d.ellipse((x * SS - r, y * SS - r, x * SS + r, y * SS + r), fill=255)
    return m


def picture(font_path):
    """Lettering straight on black, like the scene samples: one green ramp (dark green body,
    bright green light, white glints), grey shadow, drips, thin swashes and loose debris."""
    from PIL import Image, ImageDraw, ImageChops, ImageFilter
    img = Image.new('RGB', (W, H), VGA[0])
    d = ImageDraw.Draw(img)
    rnd = random.Random(93)

    def paint(mask, colour):
        img.paste(VGA[colour], (0, 0), mask)

    def soft(mask, r):
        return mask.filter(ImageFilter.GaussianBlur(r * SS))

    def pix(x, y, c, w=1, h=1):  # one half-block "pixel" (8x8 screen px)
        d.rectangle((x * 8 * SS, y * 8 * SS, (x + w) * 8 * SS - 1, (y + h) * 8 * SS - 1), fill=VGA[c])

    sk = word_mask(font_path, 'bit', (40, 30, 196, 156), [0, -2, 1], [6, -4, 8], spacing=0.16)
    sk = union(sk, word_mask(font_path, 'painter', (40, 186, 556, 168),
                             [0, -3, 1, -2, 2, -3, 0], [4, -5, 3, 6, -3, 5, -6]))
    body = grow(sk, 2)

    # grey shadow down-right, broken up with ░ where it fades
    shadow = ImageChops.subtract(shift(body, 10 * SS, 10 * SS), grow(body, 4))
    paint(shadow, 8)
    # loose grey debris and smears under the piece
    for _ in range(16):
        x, y = rnd.randrange(6, 74), rnd.randrange(46, 51)
        pix(x, y, rnd.choice([8, 8, 8, 7]), rnd.choice([1, 1, 2, 3]), 1)

    # drips: thin runs off the bottom of the letters, ending in a fat drop
    bm = body.resize((80, 60), Image.BOX)
    bottoms = [(x, y) for x in range(80) for y in range(59) if bm.getpixel((x, y)) > 200 and bm.getpixel((x, y + 1)) < 60]
    rnd.shuffle(bottoms)
    used = set()
    for (x, y) in bottoms:
        if len(used) >= 9 or any(abs(x - u) < 4 for u in used):
            continue
        used.add(x)
        n = rnd.randint(2, 7)
        pix(x, y + 1, 2, 1, n)
        pix(x, y + 1 + n, 10)

    # the letters: dark green body, bright green on the lit upper-left, white glints on top
    paint(body, 2)
    hi = ImageChops.subtract(body, shift(body, -7 * SS, -9 * SS))   # lower-right edge stays dark
    lightzone = ImageChops.subtract(body, hi)
    # bright green from the top of each word, fading through ▒░ to the dark body below
    grad = Image.new('L', (W, H), 0)
    gd = ImageDraw.Draw(grad)
    for (y0, y1) in [(40, 190), (200, 360)]:
        for y in range(y0 * SS, y1 * SS):
            t = (y - y0 * SS) / ((y1 - y0) * SS)
            gd.line((0, y, W, y), fill=int(255 * max(0, min(1, 1.6 - 1.9 * t))))
    paint(ImageChops.multiply(lightzone, grad), 10)
    top = ImageChops.subtract(body, shift(body, 0, 6 * SS))         # top edges catch white light
    top = ImageChops.multiply(top, ImageChops.subtract(body, shift(body, 3 * SS, 0)))
    paint(top, 15)

    # swashes: thin green strokes looping round the piece, with stray flecks
    for (p, w0, w1, col) in [(((236, 64), (330, -6), (520, 14), (604, 150)), 2, 8, 10),
                             (((30, 320), (-14, 250), (4, 110), (50, 30)), 2, 7, 2),
                             ]:
        paint(taper(bezier(*p), w0, w1), col)
    for _ in range(40):
        x, y = rnd.randrange(0, 80), rnd.randrange(2, 50)
        if bm.getpixel((x, y)) < 30:
            pix(x, y, rnd.choice([2, 2, 2, 10, 8]))
    for (x, y) in [(36, 22), (77, 13), (74, 40)]:
        for (dx, dy) in [(0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)]:
            pix(x + dx, y + dy, 15 if (dx, dy) == (0, 0) else 10)
    return img


# glyph coverage on a 4x8 grid of 2x2 px blocks
GLYPHS = [(32, 0), (219, 0), (223, 0), (220, 0), (221, 0), (222, 0), (176, 1), (177, 1), (178, 1)]


def coverage(code):
    import numpy as np
    bits = np.array([[(FONT[code * 16 + y] >> (7 - x)) & 1 for x in range(8)] for y in range(16)], float)
    return bits.reshape(8, 2, 4, 2).mean(axis=(1, 3)).reshape(32)


def to_cells(img, art, shade_penalty=60000):
    import numpy as np
    from PIL import Image
    P = np.array(VGA, float)
    # which palette colours each cell really uses (from the sharp, un-blended picture)
    idx = np.asarray(img.resize((640, 480), Image.NEAREST), int)
    ind = ((idx[..., None, :] - P[None, None]) ** 2).sum(-1).argmin(-1).reshape(30, 16, 80, 8).transpose(0, 2, 1, 3).reshape(2400, 128)
    share = np.stack([(ind == c).mean(axis=1) for c in range(16)], axis=1)   # 2400 x 16
    allowed = share >= 0.06
    a = np.asarray(img.resize((640, 480), Image.BOX), float)      # 480x640x3, anti-aliased
    blocks = a.reshape(30, 8, 2, 80, 4, 2, 3).mean(axis=(2, 5))   # 30x8x80x4x3
    T = blocks.transpose(0, 2, 1, 3, 4).reshape(30 * 80, 32, 3)
    cov = np.array([coverage(c) for c, _ in GLYPHS])              # G x 32
    pen = np.array([p * shade_penalty for _, p in GLYPHS])
    pred = cov[:, None, None, :, None] * P[None, :, None, None, :] + \
        (1 - cov)[:, None, None, :, None] * P[None, None, :8, None, :]   # bg 0-7: no iCE
    pred = pred.reshape(-1, 32, 3)
    G, F, B = np.meshgrid(range(len(GLYPHS)), range(16), range(8), indexing='ij')
    G, F, B = G.reshape(-1), F.reshape(-1), B.reshape(-1)
    for i0 in range(0, len(T), 100):
        t = T[i0:i0 + 100]
        ok = allowed[i0:i0 + 100]
        err = ((t[:, None] - pred[None]) ** 2).sum(axis=(2, 3)) + pen[G][None] \
            + 1e7 * ((~ok[:, F]).astype(float) + (~ok[:, B]).astype(float))
        for j, k in enumerate(err.argmin(axis=1)):
            y, x = divmod(i0 + j, 80)
            art.put(x, y, GLYPHS[G[k]][0], int(F[k]), int(B[k]))
    return art


def build():
    font = next((f for f in FONTS if os.path.exists(f)), None)
    try:
        if not font:
            raise RuntimeError('no font found')
        a = to_cells(picture(font), Art(80, 30))
        json.dump({'ch': a.ch, 'fg': a.fg, 'bg': a.bg}, open(BAKED, 'w'))
    except (ImportError, RuntimeError) as e:
        print('graffiti: using baked cells (' + str(e) + ')')
        data = json.load(open(BAKED))
        a = Art(80, 30)
        a.ch, a.fg, a.bg = data['ch'], data['fg'], data['bg']
    # crisp text tags on top
    a.text(52, 8, "bitpainter", 15, 0)
    a.text(62, 8, "[", 14, 0); a.text(63, 8, "93", 15, 0); a.text(65, 8, "]", 14, 0)
    a.text(2, 28, "ansi kids never die", 8, 0)
    a.text(64, 28, "greetz: sysops", 8, 0)
    return a


if __name__ == '__main__':
    import time
    t = time.time()
    if '--src' in sys.argv:
        picture(next(f for f in FONTS if os.path.exists(f))).save('/tmp/graffiti-src.png')
    art = build()
    art.render(os.path.join(HERE, 'graffiti.png'))
    print('ice', art.uses_ice(), round(time.time() - t, 1), 's')
