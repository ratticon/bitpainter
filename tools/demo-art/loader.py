"""ZX Spectrum: a game loading from tape. Striped borders, and colors that clash because each 8x8 cell only
has two. The colors arrive last, top to bottom, so the lower third is still black and white."""
import random
from PIL import Image, ImageDraw
from machine import Screen

BLACK, BLUE, RED, MAGENTA, GREEN, CYAN, YELLOW, WHITE = 0, 9, 10, 11, 12, 13, 14, 15
QUAD = 128                                       # + 1 top right, 2 top left, 4 bottom right, 8 bottom left
BX, BY = 4, 3


def build():
    s = Screen(40, 30, 'ZX Spectrum', 'ZX Spectrum', WHITE, BLACK)
    rnd = random.Random(48)
    # The border: blue and yellow bands, in half rows, never the same width for long.
    line, c = [], 1
    while len(line) < 60:
        line += [c] * rnd.choice((1, 1, 1, 2, 2, 3)); c = 7 - c
    for y in range(30):
        for x in range(40):
            if not (BX <= x < 36 and BY <= y < 27):
                s.put(x, y, QUAD + 3, line[2 * y], line[2 * y + 1])
    # The picture, 64 x 48 quarter cells, one bit each; who owns a cell decides its color.
    im = Image.new('1', (64, 48)); d = ImageDraw.Draw(im)
    own = [[WHITE] * 32 for _ in range(24)]

    def paint(x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                own[y][x] = c
    d.ellipse((36, 13, 58, 35), fill=1)                                             # the moon
    d.ellipse((43, 17, 47, 21), fill=0); d.ellipse((50, 25, 55, 30), fill=0); d.ellipse((52, 17, 54, 19), fill=0)
    paint(17, 6, 29, 17, CYAN)
    ship = [(30, 9), (36, 17), (37, 32), (23, 32), (24, 17)]
    d.polygon([(x + (2 if x > 30 else -2 if x < 30 else 0), y - (2 if y == 9 else 0)) for x, y in ship], fill=0)
    d.polygon(ship, fill=1)
    d.polygon([(23, 24), (16, 34), (16, 38), (23, 33)], fill=1); d.polygon([(37, 24), (44, 34), (44, 38), (37, 33)], fill=1)
    d.ellipse((25, 15, 35, 25), fill=0)                                             # the window, and the pilot
    for box in ((27, 17, 28, 18), (32, 17, 33, 18), (28, 19, 32, 22), (29, 23, 31, 23)):
        d.rectangle(box, fill=1)
    im.putpixel((29, 20), 0); im.putpixel((31, 20), 0)
    paint(11, 4, 18, 16, YELLOW); paint(8, 12, 11, 19, RED); paint(18, 12, 22, 19, RED)
    d.polygon([(25, 34), (35, 34), (33, 41), (30, 47), (27, 41)], fill=1)
    d.polygon([(28, 34), (32, 34), (30, 40)], fill=0)
    for _ in range(26):
        x, y = rnd.randrange(1, 63), rnd.randrange(8, 46)
        if (y < 42 or x > 32) and not im.crop((max(0, x - 2), y - 2, x + 3, y + 3)).getbbox():
            im.putpixel((x, y), 1)
    for y in range(24):
        for x in range(32):
            q = [im.getpixel((2 * x + i, 2 * y + j)) and 1 for i, j in ((1, 0), (0, 0), (1, 1), (0, 1))]
            code = QUAD + sum(b << k for k, b in enumerate(q))       # the ROM's order: TR, TL, BR, BL
            s.put(BX + x, BY + y, 32 if code == QUAD else code, own[y][x] if y < 16 else 7, BLACK)
    s.text(BX + 1, BY + 1, 'C0SMiC RAT', YELLOW)
    s.text(BX + 1, BY + 22, '\u00a9 1986 X0PTIS', 7)
    return s
