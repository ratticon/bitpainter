"""Tiny toolkit for building bitpainter demo art in Python."""
import json, random, math
from PIL import Image

CTRL = '\u0000☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼'
TABLE = [CTRL[i] if i < 32 else ('⌂' if i == 0x7f else bytes([i]).decode('cp437')) for i in range(256)]
UNI = {c: i for i, c in enumerate(TABLE)}
VGA = [(0,0,0),(0,0,170),(0,170,0),(0,170,170),(170,0,0),(170,0,170),(170,85,0),(170,170,170),
       (85,85,85),(85,85,255),(85,255,85),(85,255,255),(255,85,85),(255,85,255),(255,255,85),(255,255,255)]
import base64, os, re
_HERE = os.path.dirname(os.path.abspath(__file__))
_FONTS_JS = open(os.path.join(_HERE, '..', '..', 'js', 'fonts.js'), encoding='utf-8').read()
FONT = base64.b64decode(re.search(r'"IBM VGA 8x16": \{[^}]*?data: "([^"]+)"', _FONTS_JS).group(1))

# Shorthand cell codes for hand-drawn big letters.
CODES = {'#': '█', 'u': '▄', 'n': '▀', 'l': '▌', 'r': '▐', ':': '░', '%': '▒', '$': '▓', '.': ' ', ' ': ' '}


def hexcol(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


class Art:
    def __init__(self, w=80, h=30, palette=None, palette_name='VGA (default)'):
        self.w, self.h = w, h
        self.ch = [[32] * w for _ in range(h)]
        self.fg = [[7] * w for _ in range(h)]
        self.bg = [[0] * w for _ in range(h)]
        self.palette = palette
        self.palette_name = palette_name

    def put(self, x, y, c, f=None, b=None):
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        if isinstance(c, str):
            c = UNI[c]
        self.ch[y][x] = c
        if f is not None: self.fg[y][x] = f
        if b is not None: self.bg[y][x] = b

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return TABLE[self.ch[y][x]]
        return None

    def text(self, x, y, s, f=7, b=None):
        for i, c in enumerate(s):
            self.put(x + i, y, c, f, b)

    def ctext(self, y, s, f=7, b=None):
        self.text((self.w - len(s)) // 2, y, s, f, b)

    def fill(self, x0, y0, x1, y1, c=' ', f=7, b=0):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, c, f, b)

    def box(self, x0, y0, x1, y1, style='double', f=7, b=None, clear=True):
        s = {'double': '╔╗╚╝═║', 'single': '┌┐└┘─│', 'mixed': '╓╖╙╜─║', 'heavy': '▄▄▀▀▄█'}[style]
        if clear:
            self.fill(x0 + 1, y0 + 1, x1 - 1, y1 - 1, ' ', 7, b if b is not None else 0)
        for x in range(x0 + 1, x1):
            self.put(x, y0, s[4], f, b); self.put(x, y1, s[4] if style != 'heavy' else '▀', f, b)
        for y in range(y0 + 1, y1):
            self.put(x0, y, s[5], f, b); self.put(x1, y, s[5], f, b)
        self.put(x0, y0, s[0], f, b); self.put(x1, y0, s[1], f, b)
        self.put(x0, y1, s[2], f, b); self.put(x1, y1, s[3], f, b)

    def glyphs(self, x, y, rows, colorfn, transparent=True):
        """Draw hand-drawn rows using CODES. colorfn(dx, dy, char) -> (fg, bg)."""
        for dy, row in enumerate(rows):
            for dx, c in enumerate(row):
                u = CODES.get(c, c)
                if u == ' ' and transparent:
                    continue
                f, b = colorfn(dx, dy, u)
                self.put(x + dx, y + dy, u, f, b)

    def halfpixels(self, P, bgcol=0):
        """P: dict (x, halfrow) -> colour. Encodes with ▀▄█ avoiding bright backgrounds."""
        cells = set((x, hy // 2) for (x, hy) in P)
        for (x, y) in cells:
            top, bot = P.get((x, 2 * y)), P.get((x, 2 * y + 1))
            if top is not None and bot is not None:
                if top == bot: self.put(x, y, '█', top, bgcol)
                elif top <= 7: self.put(x, y, '▄', bot, top)
                elif bot <= 7: self.put(x, y, '▀', top, bot)
                else: self.put(x, y, '▀', top, bgcol)
            elif top is not None:
                self.put(x, y, '▀', top, bgcol)
            else:
                self.put(x, y, '▄', bot, bgcol)

    def render(self, path, scale=2):
        pal = [hexcol(c) for c in self.palette] if self.palette else VGA
        im = Image.new('RGB', (self.w * 8, self.h * 16))
        px = im.load()
        for y in range(self.h):
            for x in range(self.w):
                c, f, b = self.ch[y][x], pal[self.fg[y][x]], pal[self.bg[y][x]]
                for r in range(16):
                    bits = FONT[c * 16 + r]
                    for i in range(8):
                        px[x * 8 + i, y * 16 + r] = f if bits & (0x80 >> i) else b
        im.resize((im.width * scale, im.height * scale), Image.NEAREST).save(path)

    def to_bitpainter(self, title, author='ratticon', group='X0PTIS'):
        hexd = '0123456789abcdef'
        rows = []
        for y in range(self.h):
            t = ''.join(' ' if self.ch[y][x] == 0 else TABLE[self.ch[y][x]] for x in range(self.w))
            rows.append({'text': t, 'fg': ''.join(hexd[v] for v in self.fg[y]), 'bg': ''.join(hexd[v] for v in self.bg[y])})
        meta = {'title': title, 'author': author, 'group': group, 'font': 'IBM VGA 8x16', 'paletteName': self.palette_name,
                'palette': self.palette or ['#%02x%02x%02x' % c for c in VGA]}
        return {'format': 'bitpainter', 'version': 2, 'width': self.w, 'height': self.h, 'meta': meta, 'rows': rows}

    def crop(self, h):
        self.h = h
        self.ch, self.fg, self.bg = self.ch[:h], self.fg[:h], self.bg[:h]

    def uses_ice(self):
        return any(v > 7 for row in self.bg for v in row)


# ---------------------------------------------------------------- image -> ANSI
# Each cell is split into 4 quadrants (4x8 px each). Every candidate glyph is a known
# mix of fg/bg per quadrant; we pick the glyph + fg + bg with the least colour error.
# Half blocks (▀▄▌▐) give crisp slanted/curved edges; shades (░▒▓) give anti-aliasing.
CANDIDATES = [  # glyph, fg weight per quadrant (TL, TR, BL, BR), penalty
    (' ', (0, 0, 0, 0), 0), ('█', (1, 1, 1, 1), 0),
    ('▀', (1, 1, 0, 0), 0), ('▄', (0, 0, 1, 1), 0), ('▌', (1, 0, 1, 0), 0), ('▐', (0, 1, 0, 1), 0),
    ('░', (.25,) * 4, 2500), ('▒', (.5,) * 4, 3500), ('▓', (.75,) * 4, 2500),
]


def image_to_art(img, art, x0=0, y0=0, mask=None, max_bg=7):
    """Converts a PIL RGB image (cols*8 x rows*16 px) into cells of `art` at (x0, y0).
    mask(cx, cy) -> False skips a cell (leaves art untouched)."""
    import numpy as np
    pal = np.array([hexcol(c) for c in art.palette] if art.palette else VGA, dtype=float)
    a = np.asarray(img.convert('RGB'), dtype=float)
    rows, cols = a.shape[0] // 16, a.shape[1] // 8
    q = a.reshape(rows, 2, 8, cols, 2, 4, 3).mean(axis=(2, 5))       # rows, qy, cols, qx, rgb
    q = q.transpose(0, 2, 1, 3, 4).reshape(rows, cols, 4, 3)          # rows, cols, quad, rgb
    W = np.array([c[1] for c in CANDIDATES])                          # P, 4
    pen = np.array([c[2] for c in CANDIDATES], dtype=float)
    fg = pal                                                          # 16
    bg = pal[:max_bg + 1]                                             # 8
    # pred[P, F, B, 4, 3]
    pred = W[:, None, None, :, None] * fg[None, :, None, None, :] + (1 - W[:, None, None, :, None]) * bg[None, None, :, None, :]
    wts = np.array([0.30, 0.59, 0.11]) * 3
    best = None
    flat = q.reshape(-1, 4, 3)
    out = []
    for i in range(0, flat.shape[0], 256):
        chunk = flat[i:i + 256]                                        # N, 4, 3
        d = ((chunk[:, None, None, None, :, :] - pred[None]) ** 2 * wts).sum(axis=(4, 5))  # N,P,F,B
        d = d + pen[None, :, None, None]
        idx = d.reshape(d.shape[0], -1).argmin(axis=1)
        out.append(idx)
    idx = np.concatenate(out)
    P, F, B = len(CANDIDATES), len(fg), len(bg)
    for n, k in enumerate(idx):
        p, rem = divmod(int(k), F * B)
        f, b = divmod(rem, B)
        cy, cx = divmod(n, cols)
        if mask and not mask(cx, cy):
            continue
        ch = CANDIDATES[p][0]
        if ch == ' ':
            f = 7
        art.put(x0 + cx, y0 + cy, ch, f, b)
