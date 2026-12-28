"""The brand for the 80x50 title screens: the icon's b and the name in lowercase, both in whole and half PC blocks, so nothing frays."""
from titlekit import *

B = ['###....', '.##....', '.##....', '.####..', '.##.##.', '.##..##', '.##..##', '.##..##', '.##..##', '.#####.']      # tools/icons/build.py
STRIPES = (PALE, LIME, G6, G4, G2)
# the PC's own 8x16 letters, for the name at 8 pixels a dot; x-height starts at row 3
VGA = {'b': (0, B), 'i': (0, ['.##.', '.##.', '....', '###.', '.##.', '.##.', '.##.', '.##.', '.##.', '####']), 't': (0, ['...#..', '..##..', '..##..', '######', '..##..', '..##..', '..##..', '..##..', '..##.#', '...###']),
       'p': (3, ['##.###.', '.##..##', '.##..##', '.##..##', '.##..##', '.##..##', '.#####.', '.##....', '.##....', '####...']), 'a': (3, ['.####..', '....##.', '.#####.', '##..##.', '##..##.', '##..##.', '.###.##']),
       'n': (3, ['##.###.', '.##..##', '.##..##', '.##..##', '.##..##', '.##..##', '.##..##']), 'e': (3, ['.#####.', '##...##', '#######', '##.....', '##.....', '##...##', '.#####.']), 'r': (3, ['##.###.', '.###.##', '.##..##', '.##....', '.##....', '.##....', '####...'])}
# the same letters at half that size, three characters wide: every corner is one a half block can draw
SMALL = {'b': '▐█  | █▄ | █ █| █ █| █▄▀', 'i': '  █ | ▄▄ |  █ |  █ | ▄█▄', 't': '  ▄ | ▄█▄|  █ |  █ |  █▄', 'p': '    | ▄▄ | █ █| █ █| █▄▀| █  | ▀  ', 'a': '    | ▄▄ | ▄▄█| █ █| ▀▄█',
         'n': '    | ▄▄ | █ █| █ █| █ █', 'e': '    |  ▄ | █▄█| █  | ▀▄▄', 'r': '    | ▄▄ | █ ▀| █  | █  '}
PART = {'█': (0, 0, 8, 8), '▀': (0, 0, 8, 4), '▄': (0, 4, 8, 8), '▌': (0, 0, 4, 8), '▐': (4, 0, 8, 8)}


def dots(rows, x, y, k):
    m = Image.new('L', (640, 400)); d = ImageDraw.Draw(m)
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c == '#': d.rectangle([x + i * k, y + j * k, x + i * k + k - 1, y + j * k + k - 1], fill=255)
    return m


def bee(x, y, k): return dots(B, x, y, k)


def name(x, y, word='bitpainter'):
    """312 x 52 pixels, the serif of the b at x + 4. y: the top of the b (a multiple of 8)."""
    m = Image.new('L', (640, 400)); d = ImageDraw.Draw(m)
    for i, c in enumerate(word):
        for j, row in enumerate(SMALL[c].split('|')):
            for n, g in enumerate(row):
                if g in PART: a, b, u, v = PART[g]; X, Y = x - 0 + (i * 4 + n) * 8, y + j * 8; d.rectangle([X + a, Y + b, X + u - 1, Y + v - 1], fill=255)
    return m


def big_name(x, y, word='bitpainter', k=8):
    """The name in the true letters, k pixels a dot, set close: 1 dot between letters. Returns the mask and its right edge."""
    m = Image.new('L', (640, 400))
    for c in word:
        top, rows = VGA[c]; m = ImageChops.lighter(m, dots(rows, x, y + top * k, k)); x += (len(rows[0]) + 1) * k
    return m, x - k


def tile(p, x, y, k, w=15, h=15, bx=4, by=2):
    """The icon: light b, black outline, phosphor stripes that meet in a checkerboard. k: pixels per dot, 8 or more."""
    s = max(8, k // 2)
    for Y in range(0, h * k, s):
        for X in range(0, w * k, s):
            u = max(0, min(4, ((X + Y + s) / k * 2) / 59 * 5 - 0.5)); i = min(3, int(u)); f = u - i
            p.r(STRIPES[i + int(f > .7 or (f > .3 and (X // s + Y // s) % 2 == 0))], x + X, y + Y, x + X + s, y + Y + s)
    m = bee(x + bx * k, y + by * k, k); p.fill(grow(m, k), K); p.fill(m, WHITE)
    return m


def two(p, m, y, top=WHITE, low=PALE):
    """Two tones, changing on a line between characters."""
    p.shade(lambda a, b: top if b < y else low, mask=m)
