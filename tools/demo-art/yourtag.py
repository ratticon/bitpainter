"""The startup canvas, 80x25: a slanted line logo to color in, an empty box to draw in, and how to paint."""
import os
import re
from lib import Art

WHITE, GRAY, DIM, CYAN, TEAL, YELLOW = 15, 7, 8, 11, 3, 14
RED, ORANGE = 12, 6
# Letters as solid shapes; they are leaned over and only their edges get drawn, with / \ and _.
L = {
    'B': ['#####.', '######', '##..##', '#####.', '##..##', '######', '#####.'],
    'I': ['##'] * 7,
    'T': ['######', '######', '..##..', '..##..', '..##..', '..##..', '..##..'],
    'P': ['#######', '#######', '##...##', '#######', '######.', '##.....', '##.....'],
    'A': ['.######', '#######', '##...##', '#######', '#######', '##...##', '##...##'],
    'N': ['##...##', '###..##', '####.##', '#######', '##.####', '##..###', '##...##'],
    'E': ['#####', '#####', '##...', '####.', '##...', '#####', '#####'],
    'R': ['######', '######', '##..##', '######', '#####.', '##.##.', '##..##'],
}
ROWS, GAP = 7, 2


def logo(a, word, x0, y0, inks):
    """inks[i]: the (glyph, color) that letter i is colored in with."""
    left, cells = 0, {}                                      # screen cell -> letter
    for i, c in enumerate(word):
        for y, row in enumerate(L[c]):
            for x, p in enumerate(row):
                if p == '#':
                    cells[x0 + left + x + ROWS - 1 - y, y] = i
        left += len(L[c][0]) + GAP
    shade = lambda y: WHITE if y < 2 else CYAN if y < 5 else TEAL      # lit from above
    for (x, y), i in cells.items():
        a.put(x, y0 + y, *inks[i])
    for x, y in cells:
        if (x, y - 1) not in cells:
            a.put(x, y0 + y - 1, '_', shade(y - 1))
        if y == ROWS - 1:
            a.put(x, y0 + y, '_', shade(y))
    for x, y in cells:
        for side in (x - 1, x + 1):
            if (side, y) not in cells:
                a.put(side, y0 + y, '/', shade(y))


def build():
    a = Art(80, 25)
    # The first three letters are colored in, each with another character. The rest are left for you.
    logo(a, 'BITPAINTER', 1, 1, [('▓', RED), ('♥', ORANGE), ('%', YELLOW)] + [('▒', DIM)] * 7)
    a.ctext(9, "every mark on this screen is a typed character. go on, mess it up.", GRAY)

    x0, x1, y0, y1 = 2, 51, 11, 23
    a.box(x0, y0, x1, y1, 'single', TEAL)
    a.text(x0 + 2, y0, '[ ', TEAL); a.text(x0 + 4, y0, 'your tag here', WHITE); a.text(x0 + 17, y0, ' ]', TEAL)

    a.text(55, 11, '─[ ', TEAL); a.text(58, 11, 'how 2 paint', WHITE); a.text(69, 11, ' ]' + '─' * 8, TEAL)
    keys = [('click + drag', 'paint'), ('right-click', 'background'), ('F1 - F10', '░▒▓█▀▄▌▐■·'), ('T', 'type'), ('F', 'fill'), ('ctrl + Z', 'undo')]
    for i, (k, v) in enumerate(keys):
        a.text(55, 13 + i, k + ' ' + '.' * (22 - len(k) - len(v)) + ' ' + v, DIM)
        a.text(55, 13 + i, k, GRAY); a.text(79 - len(v), 13 + i, v, WHITE)
    a.text(55, 20, 'the dark letters need', GRAY); a.text(55, 21, 'color. press F + click.', GRAY)
    a.text(55, 23, 'rtc!x0ptis', DIM)
    return a


def variants():
    """The same canvas in each palette Ben picked: the app opens one at random."""
    out = []
    for name in ('Ice and ember', 'Gold and oxblood', 'Rust and verdigris', 'Pastel'):
        a = build()
        js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'palettes.js'), encoding='utf-8').read()
        a.palette_name, a.palette = name, re.findall(r'#[0-9a-f]{6}', js[js.index("'" + name + "': ["):])[:16]
        out.append(a)
    return out
