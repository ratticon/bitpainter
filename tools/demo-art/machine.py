"""Art for the other machines: lib.Art with any Bitpainter font, character set and palette.

Pieces can be typed cell by cell, or drawn as pixels (Pillow, no anti-aliasing) and matched to the
machine's own glyphs with match(). No numpy needed."""
import base64, json, os, re
from PIL import Image
from lib import Art, hexcol

_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js')
_read = lambda n: open(os.path.join(_JS, n), encoding='utf-8').read()
_FONTS, _PALS = _read('fonts.js'), _read('palettes.js')
CHARSETS = json.loads(re.search(r'const CHARSETS = (\{.*\});', _read('charsets.js')).group(1))


def palette(name):
    body = re.search(r"'" + re.escape(name) + r"': \[([^\]]+)\]", _PALS).group(1)
    return re.findall(r'#[0-9a-f]{6}', body)


class Screen(Art):
    def __init__(self, w, h, font, palette_name, fg=7, bg=0):
        super().__init__(w, h, palette(palette_name), palette_name)
        self.font = font
        m = re.search('"' + re.escape(font) + r'": \{[^}]*?w: (\d+), h: (\d+), charset: "([^"]+)"[^}]*?data: "([^"]+)"', _FONTS)
        self.cw, self.chh, self.table = int(m[1]), int(m[2]), CHARSETS[m[3]]
        self.bits = base64.b64decode(m[4])
        self.uni = {c: i for i, c in enumerate(self.table)}
        self.fg = [[fg] * w for _ in range(h)]
        self.bg = [[bg] * w for _ in range(h)]
        self.paper = bg
        self.masks = {}

    def put(self, x, y, c, f=None, b=None):
        if isinstance(c, str):
            c = self.uni[c]
        super().put(x, y, c, f, b)

    def mask(self, c):
        """A glyph's pixels, row by row, as a list of 0 and 1."""
        if c not in self.masks:
            self.masks[c] = [self.bits[c * self.chh + r] >> (7 - i) & 1 for r in range(self.chh) for i in range(self.cw)]
        return self.masks[c]

    def pixels(self):
        """A blank picture of palette indices, the size of the screen, to draw on."""
        return Image.new('L', (self.w * self.cw, self.h * self.chh), 255)

    def match(self, im, glyphs, soft=False):
        """Puts the picture's cells on the screen, each as the glyph and two colors nearest to it.
        255 in the picture is the paper; all-paper cells are left alone. soft compares slightly blurred
        shapes, which suits thin lines."""
        W, H, px = self.cw, self.chh, im.load()

        def blur(m):
            if not soft:
                return m
            out = []
            for y in range(H):
                for x in range(W):
                    s = n = 0
                    for yy in range(max(0, y - 1), min(H, y + 2)):
                        for xx in range(max(0, x - 1), min(W, x + 2)):
                            s += m[yy * W + xx]; n += 1
                    out.append(s / n)
            return out
        shapes = [(g, blur(self.mask(g))) for g in glyphs]
        for cy in range(self.h):
            for cx in range(self.w):
                cell = [px[cx * W + x, cy * H + y] for y in range(H) for x in range(W)]
                if all(v == 255 for v in cell):
                    continue
                cell = [self.paper if v == 255 else v for v in cell]
                top = sorted(set(cell), key=lambda c: -cell.count(c))[:2]
                if len(top) == 1:
                    self.put(cx, cy, 32, None, top[0])
                    continue
                best = None
                for f, b in (top, top[::-1]):
                    want = blur([1 if v == f else 0 for v in cell])
                    for g, s in shapes:
                        e = sum((p - q) ** 2 for p, q in zip(want, s))
                        # On a tie, keep the paper color behind the glyph.
                        if best is None or (e, b != self.paper) < best[:2]:
                            best = (e, b != self.paper, g, f, b)
                self.put(cx, cy, *best[2:])

    def image(self):
        pal = [hexcol(c) for c in self.palette]
        im = Image.new('RGB', (self.w * self.cw, self.h * self.chh))
        px = im.load()
        for y in range(self.h):
            for x in range(self.w):
                f, b = pal[self.fg[y][x]], pal[self.bg[y][x]]
                for i, v in enumerate(self.mask(self.ch[y][x])):
                    px[x * self.cw + i % self.cw, y * self.chh + i // self.cw] = f if v else b
        return im

    def render(self, path, scale=2):
        im = self.image()
        im.resize((im.width * scale, im.height * scale), Image.NEAREST).save(path)

    def uses_ice(self):
        """Only .ans files care, and only PC and Amiga art can be saved as one."""
        return self.font.startswith('Amiga') and super().uses_ice()

    def to_bitpainter(self, title, author='ratticon', group='X0PTIS'):
        doc = super().to_bitpainter(title, author, group)
        for y, row in enumerate(doc['rows']):
            row['text'] = ''.join(' ' if c == 32 else self.table[c] for c in self.ch[y])
        doc['meta']['font'] = self.font
        return doc
