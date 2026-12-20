"""3D ASCII logo demo, redone crisp and cyberpunk: "RATTICON" as hollow tube letters traced
in single box-drawing lines (bright cyan), with a dark cyan copy one cell down and right for
depth. Circuit traces run off the letters to the edges, and a terminal box sits underneath.
One color ramp (dark cyan, cyan, white) plus gray on black, lots of empty space.

Letters are drawn on a pixel grid. Their outline is traced on the lattice between pixels
(marching squares): each lattice point gets the box-drawing character whose arms follow the
edges that meet there, so corners and joins always line up."""
import sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Art

HERE = os.path.dirname(os.path.abspath(__file__))

LETTERS = {
    'R': ["######",
          "##..##",
          "##..##",
          "######",
          "#####.",
          "##.###",
          "##..##"],
    'A': ["######",
          "##..##",
          "##..##",
          "######",
          "##..##",
          "##..##",
          "##..##"],
    'T': ["######",
          "..##..",
          "..##..",
          "..##..",
          "..##..",
          "..##..",
          "..##.."],
    'I': ["##"] * 7,
    'C': ["######",
          "##....",
          "##....",
          "##....",
          "##....",
          "##....",
          "######"],
    'O': ["######",
          "##..##",
          "##..##",
          "##..##",
          "##..##",
          "##..##",
          "######"],
    'N': ["##...##",
          "###..##",
          "####.##",
          "##.####",
          "##..###",
          "##...##",
          "##...##"],
}

ARMS = {  # (up, down, left, right) -> single-line box character
    (0, 0, 1, 1): '─', (1, 1, 0, 0): '│', (0, 1, 0, 1): '┌', (0, 1, 1, 0): '┐',
    (1, 0, 0, 1): '└', (1, 0, 1, 0): '┘', (1, 1, 0, 1): '├', (1, 1, 1, 0): '┤',
    (0, 1, 1, 1): '┬', (1, 0, 1, 1): '┴', (1, 1, 1, 1): '┼',
    (0, 0, 0, 1): '─', (0, 0, 1, 0): '─', (1, 0, 0, 0): '│', (0, 1, 0, 0): '│',
}

FRONT, DEPTH, GLINT, TRACE, DIM, TEXT = 11, 3, 15, 3, 8, 7


def word_pixels(word, gap=2):
    px, x, starts = set(), 0, []
    for ch in word:
        rows = LETTERS[ch]
        starts.append(x)
        for y, row in enumerate(rows):
            for dx, c in enumerate(row):
                if c == '#':
                    px.add((x + dx, y))
        x += max(len(r) for r in rows) + gap
    return px, x - gap, starts


def trace(px):
    """Lattice point (i, j) is the top-left corner of pixel (i, j). Returns point -> arms."""
    pts = {}
    xs = [p[0] for p in px]; ys = [p[1] for p in px]
    for j in range(min(ys), max(ys) + 2):
        for i in range(min(xs), max(xs) + 2):
            tl, tr = (i - 1, j - 1) in px, (i, j - 1) in px
            bl, br = (i - 1, j) in px, (i, j) in px
            arms = (int(tl != tr), int(bl != br), int(tl != bl), int(tr != br))
            if any(arms):
                pts[(i, j)] = arms
    return pts


def touches(px, i, j):
    return any(q in px for q in [(i - 1, j - 1), (i, j - 1), (i - 1, j), (i, j)])


def logo(a, word, x0, y0):
    px, w, starts = word_pixels(word)
    front = trace(px)
    back = trace({(x + 1, y + 1) for (x, y) in px})
    for (i, j), arms in back.items():
        if (i, j) not in front and not touches(px, i, j):   # hidden behind the front letters
            a.put(x0 + i, y0 + j, ARMS[arms], DEPTH)
    for (i, j), arms in front.items():
        a.put(x0 + i, y0 + j, ARMS[arms], FRONT)
    for s in starts:                                         # a white glint on each top-left corner
        a.put(x0 + s, y0, '┌', GLINT)
    return px


def wire(a, pts, col=TRACE, node_end='o'):
    """Orthogonal circuit trace through the given points, with a node at the far end."""
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
        if ya == yb:
            for x in range(min(xa, xb), max(xa, xb) + 1):
                a.put(x, ya, '─', col)
        else:
            for y in range(min(ya, yb), max(ya, yb) + 1):
                a.put(xa, y, '│', col)
    for k in range(1, len(pts) - 1):                         # bends
        (xp, yp), (x, y), (xn, yn) = pts[k - 1], pts[k], pts[k + 1]
        up = yp < y or yn < y; down = yp > y or yn > y
        left = xp < x or xn < x; right = xp > x or xn > x
        a.put(x, y, ARMS[(int(up), int(down), int(left), int(right))], col)
    if node_end:
        a.put(*pts[-1], node_end, col)


def build():
    a = Art(80, 25)
    X0, Y0 = 9, 5
    px = logo(a, 'RATTICON', X0, Y0)          # 60 x 8 lattice, plus the depth copy

    # top rule: a dim status line
    for x in range(2, 78):
        a.put(x, 1, '─', DIM)
    a.put(1, 1, '┌', DIM); a.put(78, 1, '┐', DIM)
    for x, s, c in [(4, '[ node 23 ]', TEXT), (55, '[ sector 0x7F ]', TEXT)]:
        a.text(x, 1, s, c)
    a.text(6, 1, 'node', DIM); a.text(57, 1, 'sector', DIM)
    a.put(1, 2, '│', DIM); a.put(78, 2, '│', DIM)

    # circuit traces off the letters: each starts at a tee soldered onto an outline
    def pad(x, y, ch, col):
        a.put(x, y, ch, col)
    R = X0 + 60                                                # right edge of the depth copy
    pad(X0, Y0 + 3, '┤', FRONT); wire(a, [(X0 - 1, Y0 + 3), (5, Y0 + 3), (5, Y0 + 9), (2, Y0 + 9)])
    pad(X0, Y0 + 6, '┤', FRONT); wire(a, [(X0 - 1, Y0 + 6), (7, Y0 + 6), (7, Y0 + 11)], node_end=None)          # down into the chip
    pad(R, Y0 + 2, '├', DEPTH); wire(a, [(R + 1, Y0 + 2), (73, Y0 + 2), (73, Y0 - 2), (76, Y0 - 2)])
    pad(R, Y0 + 6, '├', DEPTH); wire(a, [(R + 1, Y0 + 6), (75, Y0 + 6), (75, Y0 + 10), (77, Y0 + 10)])
    pad(X0 + 20, Y0 + 8, '┬', DEPTH); wire(a, [(X0 + 20, Y0 + 9), (X0 + 20, Y0 + 11), (X0 + 31, Y0 + 11)], node_end='•')
    pad(X0 + 48, Y0 + 8, '┬', DEPTH); wire(a, [(X0 + 48, Y0 + 9), (X0 + 48, Y0 + 12), (X0 + 58, Y0 + 12)])
    pad(X0 + 27, Y0, '┴', FRONT); wire(a, [(X0 + 27, Y0 - 1), (X0 + 27, Y0 - 2), (X0 + 36, Y0 - 2)], node_end='•')

    # tagline, letter-spaced
    tag = 'b i t p a i n t e r   //   a s c i i   e n g i n e'
    a.ctext(Y0 + 14, tag, TEXT)
    x = (80 - len(tag)) // 2
    a.text(x + tag.index('//'), Y0 + 14, '//', FRONT)

    # terminal box
    bx0, bx1, by0 = 14, 65, 21
    a.box(bx0, by0, bx1, by0 + 3, 'single', DIM)
    a.text(bx0 + 2, by0, '[ ', DIM); a.text(bx0 + 4, by0, 'RATTiCON', FRONT); a.text(bx0 + 12, by0, ' ]', DIM)
    a.text(bx1 - 12, by0, '[ 14400 ]', DIM); a.text(bx1 - 10, by0, '14400', TEXT)
    a.text(bx0 + 2, by0 + 1, '>', FRONT); a.text(bx0 + 4, by0 + 1, 'carrier detect ........ link established', TEXT)
    a.text(bx0 + 2, by0 + 2, '>', FRONT); a.text(bx0 + 4, by0 + 2, 'decrypting payload .... ', TEXT)
    a.text(bx0 + 28, by0 + 2, 'ok', GLINT); a.put(bx0 + 31, by0 + 2, '█', FRONT)

    # credits tag, set into the box's bottom border
    a.text(bx1 - 19, by0 + 3, ' rtc!x0ptis /1993 ', DIM)

    detail(a, px, X0, Y0)
    return a


def detail(a, px, X0, Y0):
    """Sparks and grit: arcs where the traces solder on, worn metal inside the strokes,
    scanline tears beside the logo, a chip and a resistor on the traces, dust underneath."""
    rnd = random.Random(23)
    free = lambda x, y: a.get(x, y) == ' '

    def put_free(x, y, c, f):
        if free(x, y) and 2 <= y < Y0 + 14:                   # keep the tagline and box clean
            a.put(x, y, c, f)

    # worn metal: sparse grit inside the letter strokes (lattice points with pixels all round)
    for j in range(1, 8):
        for i in range(0, 61):
            if all(q in px for q in [(i - 1, j - 1), (i, j - 1), (i - 1, j), (i, j)]) and rnd.random() < 0.33:
                put_free(X0 + i, Y0 + j, rnd.choice('.·:.,`'), rnd.choice([DEPTH, DIM, DIM]))

    # sparks: a hot white core, cyan sparks, gray embers flying off
    def spark(x, y, size=2):
        a.put(x, y, '*', GLINT)
        arms = [(-1, -1, '\\'), (0, -1, '|'), (1, -1, '/'), (-1, 0, '-'), (1, 0, '-'),
                (-1, 1, '/'), (0, 1, '|'), (1, 1, '\\')]
        for dx, dy, c in rnd.sample(arms, 4 + size):
            put_free(x + dx, y + dy, c, FRONT)
        for _ in range(size * 5):                              # embers thrown out
            ang = rnd.random() * 6.283
            r = 1.6 + rnd.random() * (1.5 + size)
            dx, dy = round(r * 2 * __import__('math').cos(ang)), round(r * __import__('math').sin(ang))
            put_free(x + dx, y + dy, rnd.choice(".'`,·"), rnd.choice([GLINT, FRONT, TEXT, DIM, DIM]))
    for x, y, n in [(X0 - 2, Y0 + 3, 2), (X0 + 62, Y0 + 6, 2), (X0 + 36, Y0 - 2, 1), (76, Y0 - 2, 1),
                    (X0 + 31, Y0 + 11, 1), (2, Y0 + 9, 1)]:
        spark(x, y, n)
    # an arc jumping a broken trace: cut the O trace and bridge it with a zigzag
    ya = Y0 + 12
    for k, c in enumerate('/\\/'):
        a.put(X0 + 51 + k, ya, c, GLINT if k % 2 else FRONT)

    # a resistor and a chip on the traces
    a.text(X0 + 23, Y0 + 11, '┤▐█▌├', DEPTH); a.put(X0 + 25, Y0 + 11, '█', FRONT)
    cx, cy = 5, Y0 + 12
    a.text(cx, cy, '┌┴┴┴┐', DIM); a.put(cx + 2, cy, '┴', TRACE)
    a.text(cx, cy + 1, '┤', DIM); a.text(cx + 1, cy + 1, 'IC7', DEPTH); a.text(cx + 4, cy + 1, '├', DIM)
    a.text(cx, cy + 2, '└┬┬┬┘', DIM)

    # scanline tears: short dashes left and right of the logo, as if the signal slipped a line
    for y, x0, s in [(Y0 + 1, 2, '── ─  -'), (Y0 + 4, 64, '-  ─ ──'), (Y0 + 7, 66, '─ -'), (Y0 + 5, 1, '- ─')]:
        for k, c in enumerate(s):
            if c != ' ':
                put_free(x0 + k, y, c, DIM)

    # dust and debris under the letters, thinning out toward the tagline
    for _ in range(50):
        y = Y0 + 9 + int(rnd.random() ** 1.8 * 5)
        x = rnd.randint(X0 - 4, X0 + 64)
        put_free(x, y, rnd.choice("..,`'·:"), rnd.choice([DIM, DIM, DIM, DEPTH, TEXT]))
    # a few stars of static in the empty top band
    for _ in range(14):
        put_free(rnd.randint(3, 76), rnd.randint(2, 3), rnd.choice('.·`'), DIM)


if __name__ == '__main__':
    art = build()
    art.render(os.path.join(HERE, 'ascii3d.png'))
    print('ice', art.uses_ice())
