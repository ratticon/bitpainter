"""Atari ST: four crash bombs in a row, as on the machine (four meant an illegal instruction), and a tag."""
from machine import Screen

WHITE, RED, YELLOW, GRAY, DIM, BLACK = 0, 1, 3, 7, 8, 15
BOMB = ['................',
        '......###.......',
        '.....#...#r.....',
        '....###...rr....',
        '....###.........',
        '...#####........',
        '..#.....#.......',
        '.#..g....#......',
        '#..g......#.....',
        '#..g......#.....',
        '#.........#.....',
        '#.........#.....',
        '.#.......#......',
        '..#.....#.......',
        '...#####........']
SPARKS = [(14, 0), (11, 1), (12, 2), (14, 2), (11, 4), (13, 4)], [(12, 0), (13, 1), (12, 2), (15, 3), (12, 5), (10, 5)], \
         [(11, 0), (14, 1), (12, 3), (14, 3), (11, 5), (13, 5)], [(10, 0), (12, 1), (13, 2), (15, 1), (13, 4), (15, 5)]
# The tag's letters, one character per cell: thick strokes and open counters, so the word reads at 1x.
LETTERS = {
    'B': ['########..', '#########.', '###...###.', '###...###.', '########..',
          '########..', '###...###.', '###...###.', '#########.', '########..'],
    '0': ['.#######.', '#########', '###...###', '###...###', '###...###',
          '###...###', '###...###', '###...###', '#########', '.#######.'],
    'M': ['###.....###', '####...####', '#####.#####', '###########', '###.###.###',
          '###..#..###', '###.....###', '###.....###', '###.....###', '###.....###'],
    'E': ['########', '########', '###.....', '###.....', '#######.',
          '#######.', '###.....', '###.....', '########', '########'],
    'D': ['#######...', '#########.', '###...####', '###....###', '###....###',
          '###....###', '###....###', '###...####', '#########.', '#######...']}


def slant(s, word, x0, y0):
    """Letters leaning one cell every two rows: solid red, hatched with black slashes like marker strokes."""
    cells, left = set(), 0
    for c in word:
        rows = LETTERS[c]
        for y, row in enumerate(rows):
            cells |= {(left + x + (len(rows) - 1 - y) // 2, y) for x, p in enumerate(row) if p == '#'}
        left += len(rows[0]) + 2
    for x, y in cells:
        s.put(x0 + x, y0 + y, '/', BLACK, RED)
    for x, y in cells:                                       # the light catches the top and left edges
        if (x - 1, y) not in cells:
            s.put(x0 + x - 1, y0 + y, '/', WHITE)
        if (x, y - 1) not in cells and (x + 1, y - 1) not in cells:
            s.put(x0 + x, y0 + y - 1, '_', WHITE)


def build():
    s = Screen(80, 50, 'Atari ST 8x8', 'Atari ST', WHITE, BLACK)
    ink = {'#': WHITE, 'g': GRAY, 'y': YELLOW, 'r': RED}
    for i in range(4):
        x0, y0 = 8 + i * 17, 5
        for y, row in enumerate(BOMB):
            for x, c in enumerate(row):
                if c != '.':
                    s.put(x0 + x, y0 + y, 32, None, ink[c])
        for x, y in SPARKS[i]:
            s.put(x0 + x, y0 + y, 32, None, YELLOW)
        # Wet paint: drips off the bottom.
        for x, n in (((3, 3), (6, 1)), ((4, 2), (5, 5)), ((4, 1), (7, 3)), ((3, 4), (6, 2)))[i]:
            for k in range(n):
                s.put(x0 + x, y0 + 15 + k, '|', WHITE)
            s.put(x0 + x, y0 + 15 + n, "'", WHITE)
    slant(s, 'B0MBED', 3, 28)
    # The swish under it: a line that sinks a third of a row at a time, thrown from right to left.
    LINE = [255, ord('-'), ord('_')]                         # the ST's three line heights, top to bottom
    for i in range(66):
        sink = int((i / 65) ** 1.7 * 8)
        s.put(72 - i, 40 + sink // 3, LINE[sink % 3], RED if i < 50 else GRAY if i < 58 else DIM)
    s.text(38, 45, 'four bombs = illegal instruction', DIM)
    s.text(54, 46, 'rtc!x0ptis /1993', GRAY)
    return s
