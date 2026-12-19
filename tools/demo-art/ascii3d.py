"""3D ASCII logo demo, in the oldschool "ascii group" style: hollow letters outlined with
plain _ / \\ | characters, shaded sides in blue, inside a striped grey frame with dirt and
a credits bar. Letters are drawn on a block grid, then slanted: vertical edges become '/',
horizontal edges '_', and a blue hatched copy pushed down the slant gives the 3D sides."""
import sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Art

HERE = os.path.dirname(os.path.abspath(__file__))
# chunky lowercase letters on the unslanted grid: 9 rows (2 for ascenders), strokes 3 wide
LETTERS = {
    'r': ["", "", "######", "######", "###.##", "###", "###", "###", "###"],
    'a': ["", "", "########", ".....###", "########", "###..###", "###..###", "###..###", "########"],
    't': ["###", "###", "######", "###", "###", "###", "###", "###", "######"],
    'i': ["###", "", "###", "###", "###", "###", "###", "###", "###"],
    'c': ["", "", "#######", "###", "###", "###", "###", "###", "#######"],
    'o': ["", "", "########", "###..###", "###..###", "###..###", "###..###", "###..###", "########"],
    'n': ["", "", "########", "###..###", "###..###", "###..###", "###..###", "###..###", "###..###"],
}


def word_cells(word, gap=1):
    filled, x = set(), 0
    for ch in word:
        rows = LETTERS[ch]
        for y, row in enumerate(rows):
            for dx, c in enumerate(row):
                if c == '#':
                    filled.add((x + dx, y))
        x += max(len(r) for r in rows) + gap
    return filled, x - gap


def outline(filled, rows):
    """Slanted outline: vertical edges become '/', horizontal edges '_'. Row y is shifted
    right by (rows - 1 - y) columns so the letters lean like italics."""
    out = {}
    s = lambda y: rows - 1 - y
    for (x, y) in filled:
        X = x + s(y)
        out.setdefault((X, y), ' ')
        if (x - 1, y) not in filled:
            out[(X, y)] = '/'
        if (x + 1, y) not in filled:
            out[(X + 1, y)] = '/'
        if (x, y + 1) not in filled and out.get((X, y)) == ' ':
            out[(X, y)] = '_'
    for (x, y) in filled:
        if (x, y - 1) not in filled:
            p = (x + s(y) + 1, y - 1)
            if out.get(p, ' ') == ' ' and (x, y - 1) not in filled:
                out[p] = '_'
    return out


def logo(a, word, x0, y0, rows=9, depth=1, dx=-1, face=None, hatch='\\', hcol=1):
    filled, w = word_cells(word)
    sh = lambda x, y: x + rows - 1 - y
    front = outline(filled, rows)
    covered = set(front) | {(sh(x, y), y) for (x, y) in filled}
    # 3D side: the shape pushed down the slant, shown only where the front doesn't cover it,
    # hatched with blue '\\' and closed off with a blue outline
    for k in range(depth, 0, -1):
        moved = {(x + dx * k, y + k) for (x, y) in filled}
        back = outline(moved, rows)
        inside = {(sh(x, y), y) for (x, y) in moved}
        for p in inside | set(back):
            if p in covered:
                continue
            ch = back.get(p, ' ')
            if ch == ' ':
                a.put(x0 + p[0], y0 + p[1], hatch, hcol)
            else:
                a.put(x0 + p[0], y0 + p[1], ch, 9)
    if face:
        for (x, y) in filled:
            a.put(x0 + sh(x, y), y0 + y, face[0], face[1], 0)
    for (X, y), ch in front.items():
        if ch != ' ':
            a.put(x0 + X, y0 + y, ch, 15, 0)
    return front


def frame(a):
    G, D = 7, 8
    w, h = a.w, a.h
    for x in range(w):
        a.put(x, 0, '▄', D); a.put(x, 1, '▀', G)
        a.put(x, h - 2, '▄', G); a.put(x, h - 1, '▀', D)
    for y in range(2, h - 2):
        for x, c in [(0, '▐'), (1, '█'), (w - 2, '█'), (w - 1, '▌')]:
            a.put(x, y, c, G if y % 2 else D)
        a.put(2, y, '▌', D); a.put(w - 3, y, '▐', D)
    for x in range(6, w - 6):
        a.put(x, 2, '▀', D)
    for (x, y) in [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)]:
        a.put(x, y, '█', D)


def build():
    a = Art(80, 25)
    frame(a)
    rnd = random.Random(1940)
    logo(a, 'ratticon', 7, 4, face=('░', 7))

    # dirt: $ . : ' ° around the logo, drippy $$$, under the baseline
    def free(x, y):
        return a.get(x, y) == ' '
    for _ in range(46):
        x, y = rnd.randrange(4, 76), rnd.choice([3, 3, 4, 4, 14, 15, 16])
        if free(x, y):
            a.put(x, y, rnd.choice(list("$$.:'°,`")), rnd.choice([7, 8, 8, 15]))
    for x0 in (8, 27, 41, 61):
        for i, s in enumerate(['$$$,', ' $$.', "  $'", '   .']):
            for j, c in enumerate(s):
                if c != ' ' and free(x0 + j, 14 + i):
                    a.put(x0 + j, 14 + i, c, 7 if i == 0 else 8)

    # credits bar
    y = 18
    for x in range(5, 75):
        a.put(x, y, '▄', 8); a.put(x, y + 1, '▀', 7)
        a.put(x, y + 2, '▄', 1); a.put(x, y + 3, '─' if x % 4 else '═', 8)
    for x in range(8, 72, 7):
        a.put(x, y + 2, '▄', 9)
    a.put(5, y, '▐', 7); a.put(74, y, '▌', 7)
    for x, s in [(6, '/RATTiCON'), (31, 'BiTPAiNTER!ASCii'), (68, '/1993')]:
        a.put(x - 1, y + 3, ' ', 0)
        a.text(x, y + 3, s, 15, 0)
        a.put(x + len(s), y + 3, ' ', 0)
    a.text(70, 3, '°9', 7); a.text(5, 4, '!', 15)
    return a


if __name__ == '__main__':
    art = build()
    art.render(os.path.join(HERE, 'ascii3d.png'))
    print('ice', art.uses_ice())
