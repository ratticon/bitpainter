"""The startup canvas, 80x25: a slanted line logo to color in, an empty box to draw in, and how to paint.
Phones held upright get their own, phone()."""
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


# The b of the home screen icon, big.
B = ['.########.............',
     '.########.............',
     '...######.............',
     '...######.............',
     '...######.............',
     '...##############.....',
     '...#################..',
     '...##################.',
     '...#######.....#######',
     '...######.......######',
     '...######.......######',
     '...#######.....#######',
     '...##################.',
     '...#################..',
     '...##############.....']


def frame(a, x0, y0, x1, y1, title):
    a.box(x0, y0, x1, y1, 'single', TEAL)
    a.text(x0 + 2, y0, '[ ', TEAL); a.text(x0 + 4, y0, title, WHITE); a.text(x0 + 4 + len(title), y0, ' ]', TEAL)


def hints(a, x0, x1, y0, rows):
    for i, (k, v) in enumerate(rows):
        a.text(x0, y0 + i, '.' * (x1 - x0 + 1), DIM)
        a.text(x0, y0 + i, k + ' ', GRAY); a.text(x1 - len(v), y0 + i, ' ' + v, WHITE)


def phone():
    """The startup canvas for a phone held upright, 46x28: the b cut into stripes that each wait for a color, and a box
    to draw in. 46 columns fill the width of most phones; the last one stays empty, because some cut it off. A phone's
    browser shows about 20 rows with the controls open."""
    a = Art(46, 28)
    cells = {(2 + x, 1 + y) for y, r in enumerate(B) for x, c in enumerate(r) if c == '#'}
    shade = lambda y: WHITE if y < 5 else CYAN if y < 11 else TEAL
    edge = {(x + i, y + j) for x, y in cells for i in (-1, 0, 1) for j in (-1, 0, 1)} - cells
    for x, y in edge:                                         # a thin line all the way round, inside and out
        at = lambda i, j: (x + i, y + j) in cells
        n, s, w, e = at(0, -1), at(0, 1), at(-1, 0), at(1, 0)
        c = ('┘' if s and e else '└' if s and w else '┐' if n and e else '┌' if n and w else '─' if n or s else '│' if w or e
             else '┌' if at(1, 1) else '┐' if at(-1, 1) else '└' if at(1, -1) else '┘')
        a.put(x, y, c, shade(y))
    inks = [('▓', RED), ('♥', ORANGE)] + [('▒', DIM)] * 9
    for x, y in cells:                                        # stripes, with a slash between each and the next
        k, r = divmod(x + y - 2, 7)
        a.put(x, y, *(('/', shade(y)) if r == 6 else inks[k]))
    x = 27
    a.text(x, 1, 'the dark stripes', GRAY); a.text(x, 2, 'need color.', GRAY)
    a.text(x, 4, '1', YELLOW); a.text(x + 2, 4, 'pick a color', WHITE)
    a.text(x, 5, '2', YELLOW); a.text(x + 2, 5, 'pick FILL', WHITE)
    a.text(x, 6, '3', YELLOW); a.text(x + 2, 6, 'tap a stripe', WHITE)
    hints(a, x, 43, 9, [('drag', 'paint'), ('pinch', 'zoom'), ('TEXT', 'type'), ('MORE', 'glyphs'), ('fold', 'more room')])
    frame(a, 1, 17, 44, 26, 'your tag here')
    a.text(1, 27, 'every mark here is a character.', GRAY); a.text(35, 27, 'rtc!x0ptis', DIM)
    a.palette_name, a.palette = 'Ice and ember', palette('Ice and ember')
    return a


def palette(name):
    js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'palettes.js'), encoding='utf-8').read()
    return re.findall(r'#[0-9a-f]{6}', js[js.index("'" + name + "': ["):])[:16]


def variants():
    """The same canvas in each palette Ben picked: the app opens one at random."""
    out = []
    for name in ('Ice and ember', 'Gold and oxblood', 'Rust and verdigris', 'Pastel'):
        a = build()
        a.palette_name, a.palette = name, palette(name)
        out.append(a)
    return out
