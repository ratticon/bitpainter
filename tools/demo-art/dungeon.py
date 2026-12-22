"""Apple II: a first-person dungeon in green wireframe, with company."""
from machine import Screen

RIGHT_EDGE, OVERBAR, LEFT_EDGE, MID, BLOCK = 26, 12, 31, 19, 160      # MouseText lines, and the inverse space
NEAR, MIDDLE, TEXT, BRIGHT, DIM = 12, 7, 12, 15, 5
RAT = [r"  __      __  ",
       r" /  \____/  \ ",
       r" \__/    \__/ ",
       r"   / @  @ \   ",
       r"--.\      /.--",
       r" --.\    /.-- ",
       r"  .-.\()/.-.  ",
       r" /   |VV|   \ ",
       r"/ /|  ''  |\ \ ",
       r"vv |      | vv",
       r"   |  /\  |   ",
       r"  (__/  \__)~~~~."]


def hline(s, x0, x1, y, c):
    """A line along the top of row y (or the bottom of the row above, where y is the last)."""
    for x in range(x0, x1):
        s.put(x, y, OVERBAR, c) if y < 18 else s.put(x, y - 1, '_', c)


def vline(s, x, y0, y1, c, left=True):
    for y in range(y0, y1):
        s.put(x if left else x - 1, y, LEFT_EDGE if left else RIGHT_EDGE, c)


def build():
    s = Screen(40, 24, 'Apple IIe', 'Green phosphor', TEXT, 0)
    W, H = 26, 18
    # The corridor: the wall corners run in from the screen's corners, then frames at each step.
    for a, b, c in ((0, 4, NEAR), (4, 7, MIDDLE)):
        for i in range(a, b):
            s.put(i, i, '\\', c); s.put(W - 1 - i, i, '/', c)
            s.put(i, H - 1 - i, '/', c); s.put(W - 1 - i, H - 1 - i, '\\', c)
    vline(s, 4, 4, H - 4, NEAR); vline(s, W - 4, 4, H - 4, NEAR, False)
    # A side passage on the left, a door on the right.
    for i in range(4):
        s.put(i, i, 32); s.put(i, H - 1 - i, 32)
        s.put(i, 4, OVERBAR, NEAR); s.put(i, H - 5, '_', NEAR)
    for y in range(6, H - 2):
        s.put(W - 3, y, LEFT_EDGE, NEAR)
    s.put(W - 2, 5, '/', NEAR); s.put(W - 3, 6, '/', NEAR)
    s.put(W - 1, 10, 'o', NEAR)
    x0 = (W - 14) // 2
    for y, row in enumerate(RAT):
        lead, body = len(row) - len(row.lstrip()), row.rstrip()
        for x in range(lead, len(body)):                     # the rat hides what's behind it
            s.put(x0 + x, 5 + y, body[x], BRIGHT if body[x] in '@V' else TEXT)
    # Stats.
    vline(s, 27, 0, 18, DIM)
    stats = [('RATTICON', BRIGHT), ('LVL 7', DIM), ('PAINTER', DIM), ('', 0), ('HP    23/40', TEXT), ('INK   16/16', TEXT),
             ('GOLD   1993', TEXT), ('CHEESE    1', TEXT), ('', 0), ('   \\ N /', DIM), ('   W + E', DIM), ('   / S \\', DIM),
             ('', 0), ('DEPTH     3', TEXT)]
    for y, (t, c) in enumerate(stats):
        s.text(28, 1 + y, t, c)
    for x in range(40):
        s.put(x, 18, MID, DIM)
    s.text(1, 19, 'A giant rat blocks the passage.', TEXT)
    s.text(1, 20, 'It has smelled your cheese.', TEXT)
    s.text(1, 22, 'F)ight  P)aint  S)hare  R)un ?', BRIGHT)
    s.put(32, 22, BLOCK, TEXT)
    s.text(33, 23, 'x0ptis', DIM)
    return s
