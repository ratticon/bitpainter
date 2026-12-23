"""Fifteen characters of our own from the BBS scene, for the title screen's background.
Each is drawn in a 128x120 panel out of flat shapes. The colors are palette slots the logo leaves free."""
from PIL import Image, ImageDraw

BLACK, SKIN, SHADE, RED, BLUE, TEAL, GOLD, PALE = 0, 3, 4, 5, 9, 11, 12, 13


class Panel:
    wall = None                                              # one background for every panel, or None for their own

    def __init__(self, back=BLUE):
        self.im = Image.new('L', (128, 120), back if Panel.wall is None else Panel.wall)
        self.d = ImageDraw.Draw(self.im)

    def p(self, c, *pts): self.d.polygon(pts, fill=c)
    def e(self, c, x, y, rx, ry): self.d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=c)
    def r(self, c, x0, y0, x1, y1): self.d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=c)
    def l(self, c, w, *pts): self.d.line(pts, fill=c, width=w)
    def m(self, c, *pts):                                    # a shape and its mirror image
        self.p(c, *pts); self.p(c, *[(127 - x, y) for x, y in pts])

    def head(self, top=24, jaw=104, w=32, skin=SKIN, shade=SHADE, neck=True, ears=True):
        if neck:
            self.p(shade, (46, 84), (82, 84), (86, 120), (42, 120))
        if ears:
            self.e(shade, 64 - w - 1, 62, 6, 10); self.e(shade, 64 + w, 62, 6, 10)
        self.p(skin, (64 - w + 4, top), (64 + w - 4, top), (64 + w, 46), (64 + w - 2, 74), (64 + 16, jaw), (64 - 16, jaw), (64 - w + 2, 74), (64 - w, 46))
        self.p(shade, (64 + w - 4, top), (64 + w, 46), (64 + w - 2, 74), (80, jaw), (68, jaw), (82, 76), (84, 50), (80, top))

    def eyes(self, y=58, white=PALE, angry=5, gap=15):
        for s in (-1, 1):
            x = 64 + s * gap
            self.p(white, (x - 8, y - 2), (x + 8, y - 2), (x + 6, y + 5), (x - 6, y + 5))
            self.r(BLACK, x - 2 - s, y - 2, x + 3 - s, y + 5)
            self.p(BLACK, (x - 11 * s, y - 4 + angry), (x + 12 * s, y - 6 - angry), (x + 12 * s, y - 1 - angry), (x - 11 * s, y + 1 + angry // 2))

    def nose(self, y=76, c=SHADE):
        self.p(c, (64, y - 18), (72, y), (58, y), (58, y - 4))

    def mouth(self, y=88, w=12, teeth=False):
        self.r(BLACK, 64 - w, y, 64 + w, y + (8 if teeth else 4))
        if teeth:
            self.r(PALE, 64 - w + 3, y + 1, 64 + w - 3, y + 5)


def sysop():
    a = Panel()
    a.p(TEAL, (10, 120), (28, 102), (100, 102), (118, 120))
    a.head(20)
    a.p(GOLD, (30, 60), (40, 76), (88, 76), (98, 60), (94, 96), (78, 116), (50, 116), (34, 96))
    a.p(GOLD, (30, 20), (38, 14), (36, 44), (30, 52)); a.p(GOLD, (98, 20), (90, 14), (92, 44), (98, 52))
    a.nose(78); a.mouth(88, 12, True)
    for x in (47, 81):
        a.r(BLACK, x - 15, 46, x + 15, 68); a.r(PALE, x - 11, 50, x + 11, 64); a.r(BLACK, x - 2, 54, x + 4, 62)
    a.r(BLACK, 60, 52, 68, 57)
    a.d.arc([24, 4, 104, 90], 180, 360, fill=BLACK, width=6)
    a.r(BLACK, 18, 48, 30, 76); a.r(RED, 20, 52, 28, 72); a.r(BLACK, 98, 48, 110, 76); a.r(RED, 100, 52, 108, 72)
    a.l(BLACK, 4, (24, 76), (30, 98), (50, 100)); a.e(RED, 52, 100, 5, 4)
    return a


def cracker():
    a = Panel(RED)
    a.p(BLACK, (4, 120), (20, 92), (22, 40), (42, 10), (64, 2), (86, 10), (106, 40), (108, 92), (124, 120))
    a.p(BLUE, (12, 120), (28, 92), (30, 42), (46, 18), (64, 8), (70, 10), (48, 26), (38, 50), (38, 86), (56, 120))
    a.p(BLUE, (112, 120), (100, 96), (98, 60), (92, 88), (74, 120))
    for s in (-1, 1):
        x = 64 + s * 13
        a.p(TEAL, (x - 9 * s, 62), (x + 10 * s, 54), (x + 8 * s, 64), (x - 5 * s, 68))
    a.p(SHADE, (48, 80), (80, 80), (74, 98), (54, 98)); a.r(BLACK, 54, 86, 74, 90)
    a.l(PALE, 3, (46, 98), (44, 118)); a.l(PALE, 3, (82, 98), (84, 114))
    return a


def rat():
    a = Panel(TEAL)
    for x in (28, 100):
        a.e(BLACK, x, 32, 24, 24); a.e(PALE, x, 32, 20, 20); a.e(RED, x, 34, 12, 13)
    a.p(PALE, (34, 40), (50, 24), (78, 24), (94, 40), (98, 66), (78, 98), (64, 104), (50, 98), (30, 66))
    a.p(BLUE, (78, 24), (94, 40), (98, 66), (78, 98), (68, 102), (82, 66))
    for s in (-1, 1):
        x = 64 + s * 17
        a.p(BLACK, (x - 11 * s, 58), (x + 12 * s, 44), (x + 11 * s, 58), (x - 2 * s, 64)); a.r(RED, x - 2, 53, x + 4, 59)
        for k in (0, 7, 14):
            a.l(BLACK, 2, (64 + s * 18, 80 + k // 3), (64 + s * 54, 72 + k * 1.6))
    a.e(BLACK, 64, 76, 9, 7); a.r(BLACK, 50, 90, 78, 95)
    a.r(GOLD, 56, 92, 63, 108); a.r(GOLD, 65, 92, 72, 108)
    a.p(RED, (24, 120), (44, 104), (84, 104), (104, 120)); a.r(BLACK, 40, 111, 88, 114)
    return a


def punk():
    a = Panel()
    a.p(BLACK, (18, 120), (38, 104), (90, 104), (110, 120))
    a.head(26, 104, 29)
    a.p(TEAL, (52, 34), (44, 2), (54, 8), (60, 0), (66, 8), (76, 0), (78, 10), (88, 6), (78, 34))
    a.p(BLACK, (35, 30), (50, 26), (48, 40), (36, 50)); a.p(BLACK, (93, 30), (79, 26), (81, 40), (92, 50))
    a.eyes(60, angry=4, gap=14)
    a.p(RED, (38, 68), (56, 66), (46, 72)); a.p(RED, (90, 68), (72, 66), (82, 72))
    a.nose(78); a.p(RED, (52, 88), (64, 85), (76, 88), (64, 95))
    a.l(PALE, 3, (66, 78), (66, 83)); a.e(PALE, 31, 74, 4, 4); a.e(PALE, 97, 74, 4, 4)
    a.r(BLACK, 42, 106, 86, 114)
    for x in (48, 60, 72, 82):
        a.p(PALE, (x - 3, 113), (x, 105), (x + 3, 113))
    return a


def wizard():
    a = Panel(BLACK)
    a.head(40, 100, 30, neck=False)
    a.p(PALE, (32, 66), (46, 80), (64, 76), (82, 80), (96, 66), (100, 100), (88, 120), (40, 120), (28, 100))
    a.p(BLUE, (84, 84), (96, 68), (100, 100), (88, 120), (74, 120))
    a.eyes(58, angry=2, gap=14); a.nose(76)
    a.p(PALE, (38, 50), (58, 54), (58, 59), (36, 58)); a.p(PALE, (90, 50), (70, 54), (70, 59), (92, 58))
    a.p(BLACK, (52, 88), (76, 88), (70, 93), (58, 93))
    a.p(TEAL, (34, 42), (56, 8), (84, 0), (74, 14), (94, 42)); a.p(BLUE, (74, 14), (94, 42), (78, 42), (68, 12))
    a.p(TEAL, (12, 48), (34, 38), (94, 38), (116, 48), (94, 50), (34, 50)); a.r(GOLD, 36, 36, 92, 42)
    a.p(GOLD, (60, 14), (63, 21), (70, 21), (65, 26), (67, 33), (60, 29), (54, 33), (56, 26), (51, 21), (57, 21))
    return a


def phreaker():
    a = Panel(TEAL)
    a.p(GOLD, (8, 120), (32, 102), (96, 102), (120, 120)); a.p(BLACK, (48, 102), (80, 102), (64, 118))
    a.head(28)
    a.p(BLACK, (28, 50), (26, 26), (44, 8), (84, 8), (102, 26), (100, 50), (90, 34), (72, 28), (52, 34), (38, 32))
    a.p(BLACK, (30, 54), (98, 54), (94, 70), (74, 72), (66, 60), (62, 60), (54, 72), (34, 70))
    a.p(PALE, (38, 58), (48, 58), (42, 66)); a.p(PALE, (76, 58), (86, 58), (80, 66))
    a.nose(82); a.p(BLACK, (52, 90), (78, 86), (78, 91), (54, 95))
    a.p(BLACK, (92, 36), (114, 36), (118, 54), (108, 56), (108, 84), (116, 86), (112, 106), (88, 104), (90, 90), (98, 84), (98, 56), (90, 54))
    a.p(RED, (95, 40), (111, 40), (114, 50), (104, 52), (104, 88), (112, 90), (109, 102), (92, 100), (94, 93), (101, 86), (101, 52), (94, 50))
    a.p(SKIN, (96, 64), (116, 62), (120, 84), (96, 82)); a.l(SHADE, 3, (98, 70), (116, 69)); a.l(SHADE, 3, (98, 76), (117, 76))
    return a


def tube():
    a = Panel(BLACK)
    a.p(BLUE, (24, 120), (44, 100), (84, 100), (104, 120)); a.r(SHADE, 52, 92, 76, 106)
    a.p(PALE, (14, 16), (22, 10), (106, 10), (114, 16), (114, 88), (106, 94), (22, 94), (14, 88))
    a.p(SHADE, (106, 10), (114, 16), (114, 88), (106, 94), (22, 94), (18, 88), (106, 86))
    a.r(BLACK, 22, 18, 100, 78); a.r(TEAL, 26, 22, 96, 74)
    a.p(BLACK, (34, 32), (54, 42), (54, 50), (36, 48)); a.p(BLACK, (88, 32), (68, 42), (68, 50), (86, 48))
    a.p(BLACK, (36, 56), (86, 56), (80, 68), (42, 68))
    for x in range(42, 82, 8):
        a.r(PALE, x, 57, x + 5, 62)
    a.r(RED, 88, 82, 96, 87)
    a.l(PALE, 3, (52, 10), (36, 0)); a.l(PALE, 3, (72, 10), (90, 0))
    return a


def skull():
    a = Panel(RED)
    a.p(PALE, (26, 50), (32, 22), (50, 8), (78, 8), (96, 22), (102, 50), (94, 74), (86, 80), (84, 108), (44, 108), (42, 80), (34, 74))
    a.p(SHADE, (78, 8), (96, 22), (102, 50), (94, 74), (86, 80), (84, 108), (74, 108), (80, 72), (88, 48))
    a.m(BLACK, (34, 48), (58, 54), (56, 70), (42, 72)); a.r(TEAL, 46, 58, 52, 64); a.r(TEAL, 76, 58, 82, 64)
    a.p(BLACK, (64, 66), (71, 80), (57, 80)); a.r(BLACK, 46, 88, 82, 92)
    for x in (48, 56, 64, 72, 80):
        a.r(BLACK, x - 1, 84, x + 2, 104)
    a.l(BLACK, 3, (56, 8), (50, 22), (58, 30), (54, 42))
    return a


def whiz():
    a = Panel(TEAL)
    a.p(RED, (14, 120), (34, 104), (94, 104), (114, 120)); a.p(PALE, (46, 104), (82, 104), (64, 120))
    a.head(28, 102)
    a.p(GOLD, (24, 66), (22, 30), (40, 10), (64, 6), (88, 10), (106, 30), (104, 66), (96, 66), (94, 42), (34, 42), (32, 66))
    a.p(SHADE, (88, 10), (106, 30), (104, 66), (96, 66), (94, 42), (84, 42))
    for x in (47, 81):
        a.e(BLACK, x, 60, 17, 15); a.e(PALE, x, 60, 13, 11); a.e(BLACK, x + 2, 61, 5, 5)
    a.nose(80); a.p(BLACK, (44, 84), (84, 84), (76, 98), (52, 98))
    a.r(PALE, 49, 85, 79, 91); a.l(BLUE, 2, (49, 88), (79, 88))
    return a


def synth():
    a = Panel(RED)
    a.p(BLACK, (18, 120), (18, 40), (36, 12), (64, 4), (92, 12), (110, 40), (110, 120))
    a.p(BLUE, (24, 116), (24, 44), (40, 18), (46, 18), (32, 48), (34, 116))
    a.head(24, 104, 27, ears=False)
    a.p(BLACK, (36, 54), (38, 22), (90, 22), (92, 54), (82, 38), (54, 30), (44, 40))
    a.p(BLACK, (36, 52), (92, 52), (90, 68), (38, 68)); a.r(TEAL, 41, 56, 87, 61); a.r(PALE, 45, 56, 57, 61)
    a.nose(82); a.p(RED, (54, 90), (64, 87), (74, 90), (64, 96))
    a.d.arc([22, 2, 106, 96], 180, 360, fill=GOLD, width=6)
    a.r(GOLD, 18, 46, 34, 78); a.r(BLACK, 22, 52, 30, 72); a.r(GOLD, 94, 46, 110, 78); a.r(BLACK, 98, 52, 106, 72)
    return a


def cyborg():
    a = Panel(BLACK)
    a.p(TEAL, (10, 120), (34, 100), (94, 100), (118, 120))
    a.head(16)
    a.p(PALE, (64, 16), (92, 16), (96, 46), (94, 74), (80, 104), (64, 104), (70, 80), (62, 62), (68, 40))
    a.p(BLUE, (84, 16), (92, 16), (96, 46), (94, 74), (80, 104), (74, 104), (86, 72), (88, 44))
    a.p(PALE, (40, 58), (57, 60), (54, 66), (42, 65)); a.r(BLACK, 47, 59, 53, 66); a.p(BLACK, (34, 48), (58, 56), (58, 61), (34, 54))
    a.r(BLACK, 66, 48, 96, 72); a.r(GOLD, 70, 52, 92, 68); a.r(BLACK, 76, 52, 78, 68); a.r(BLACK, 84, 52, 86, 68)
    a.nose(78); a.r(BLACK, 48, 88, 82, 92)
    for x, y in ((74, 26), (84, 34), (76, 80), (72, 96)):
        a.r(BLACK, x, y, x + 4, y + 4)
    a.r(BLACK, 96, 48, 104, 72); a.l(PALE, 3, (100, 48), (106, 14)); a.e(RED, 106, 12, 5, 5)
    a.p(BLACK, (36, 16), (64, 16), (60, 24), (34, 34))
    return a


def tagger():
    a = Panel(BLUE)
    a.p(RED, (6, 120), (24, 98), (104, 98), (122, 120))
    a.head(24)
    a.p(GOLD, (26, 44), (28, 20), (46, 4), (82, 4), (100, 20), (102, 44)); a.p(SHADE, (82, 4), (100, 20), (102, 44), (88, 44))
    a.r(BLACK, 24, 38, 104, 48)
    a.eyes(60, angry=4)
    a.p(BLACK, (30, 72), (50, 68), (78, 68), (98, 72), (86, 108), (42, 108))
    a.p(TEAL, (50, 72), (78, 72), (82, 98), (64, 106), (46, 98))
    for x in (38, 90):
        a.e(PALE, x, 92, 13, 13); a.e(BLACK, x, 92, 9, 9); a.e(SHADE, x, 92, 5, 5)
    a.r(BLACK, 56, 82, 72, 85); a.r(BLACK, 56, 89, 72, 92)
    return a


def cat():
    a = Panel(GOLD)
    a.p(BLACK, (24, 60), (22, 6), (48, 28), (80, 28), (92, 16), (96, 22), (102, 10), (106, 60), (94, 92), (72, 106), (56, 106), (34, 92))
    a.p(BLACK, (28, 120), (42, 96), (86, 96), (100, 120))
    a.p(RED, (29, 38), (29, 18), (41, 30))
    for s in (-1, 1):
        x = 64 + s * 19
        a.p(TEAL, (x - 12 * s, 64), (x - 4 * s, 52), (x + 13 * s, 48), (x + 8 * s, 63), (x - 2 * s, 68)); a.p(BLACK, (x, 48), (x + 4, 58), (x, 68), (x - 3, 58))
        for k in (0, 6, 12):
            a.l(PALE, 2, (64 + s * 16, 80 + k // 3), (64 + s * 50, 74 + k * 1.5))
    a.p(RED, (57, 74), (71, 74), (64, 82)); a.l(PALE, 3, (64, 82), (54, 90), (46, 86)); a.l(PALE, 3, (64, 82), (74, 90), (82, 86))
    a.p(PALE, (54, 90), (60, 88), (57, 98)); a.p(PALE, (74, 90), (68, 88), (71, 98))
    a.r(RED, 40, 106, 88, 112); a.e(PALE, 64, 113, 6, 6)
    return a


def newbie():
    a = Panel(TEAL)
    a.p(PALE, (16, 120), (38, 104), (90, 104), (112, 120))
    a.head(26, 106, 33)
    a.p(BLUE, (28, 40), (32, 16), (50, 6), (80, 6), (96, 18), (100, 40)); a.p(BLACK, (92, 30), (124, 38), (122, 47), (90, 42)); a.p(BLACK, (28, 38), (100, 38), (100, 43), (28, 43))
    a.p(GOLD, (54, 6), (68, 6), (72, 36), (52, 36))
    a.e(PALE, 48, 58, 10, 9); a.e(PALE, 80, 58, 10, 9); a.e(BLACK, 52, 59, 4, 5); a.e(BLACK, 76, 59, 4, 5)
    a.p(BLACK, (42, 78), (86, 78), (80, 98), (64, 104), (48, 98)); a.r(PALE, 48, 79, 80, 85); a.r(BLACK, 62, 79, 67, 86)
    a.p(RED, (54, 97), (74, 97), (64, 103)); a.nose(74)
    for x, y in ((38, 72), (42, 77), (88, 72), (84, 77)):
        a.r(SHADE, x, y, x + 3, y + 3)
    return a


def daemon():
    a = Panel(BLACK)
    a.p(GOLD, (36, 34), (14, 22), (12, 0), (26, 12), (50, 20)); a.p(GOLD, (92, 34), (114, 22), (116, 0), (102, 12), (78, 20))
    a.p(RED, (30, 56), (8, 46), (28, 76)); a.p(RED, (98, 56), (120, 46), (100, 76))
    a.head(20, 108, 33, RED, SHADE, ears=False)
    a.eyes(58, white=GOLD, angry=8)
    a.p(BLACK, (64, 64), (72, 76), (56, 76)); a.p(BLACK, (38, 80), (90, 80), (80, 96), (48, 96))
    for x in range(44, 86, 9):
        a.p(PALE, (x - 4, 81), (x + 4, 81), (x, 90))
    a.p(BLACK, (56, 98), (72, 98), (64, 118)); a.p(BLACK, (52, 20), (64, 34), (76, 20))
    return a


CAST = [synth, sysop, cat, punk, rat,
        wizard, cracker, tagger, skull, daemon,
        phreaker, tube, whiz, newbie, cyborg]


def sheet(wall=None, frame=4):
    """Five across and three down, each in a black frame."""
    Panel.wall = wall
    im = Image.new('L', (640, 360), BLACK)
    for i, draw in enumerate(CAST):
        a = draw().im.crop((frame, frame, 128 - frame, 120 - frame))
        im.paste(a, (i % 5 * 128 + frame, i // 5 * 120 + frame))
    return im
