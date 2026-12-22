"""C64: a cracktro with a big logo, greetz and a scroller, in PETSCII."""
from machine import Screen

# Screen codes: the solid block and the four corner triangles. a b / c d in the letters below.
CODES = {'#': 160, 'a': 233, 'b': 223, 'c': 105, 'd': 95}
X = ['##b.a##',
     'd##b##c',
     '.d###c.',
     '..###..',
     '.a###b.',
     'a##c##b',
     '##c.d##',
     '#c...d#']
O = ['a####b',
     '##cd##',
     '##..##',
     '##.a##',
     '##ac##',
     '##c.##',
     '##ba##',
     'd####c']
P = ['#####b',
     '##cd##',
     '##..##',
     '##ba##',
     '#####c',
     '##c...',
     '##....',
     '#c....']
T = ['d####c',
     '.d##c.',
     '..##..',
     '..##..',
     '..##..',
     '..##..',
     '..##..',
     '..#c..']
I = ['ab',
     'dc',
     '..',
     '##',
     '##',
     '##',
     '##',
     '#c']
S = ['a####b',
     '##cd#c',
     '##b...',
     'd###b.',
     '.d###b',
     '...d##',
     'a#ba##',
     'd####c']
WHITE, CYAN, BLUE, LBLUE, DGRAY, GRAY, LGRAY = 1, 3, 6, 14, 11, 12, 15
FADE = [WHITE, WHITE, CYAN, CYAN, CYAN, LBLUE, LBLUE, BLUE]


def build():
    s = Screen(40, 25, 'C64 PETSCII unshifted', 'C64 (Pepto)', LBLUE, 0)
    x = 1
    for L in (X, O, P, T, I, S):
        for dy, row in enumerate(L):
            for dx, c in enumerate(row):
                if c != '.':
                    s.put(x + dx, 4 + dy, CODES[c], FADE[dy])
        x += len(L[0]) + 1
    # Swishes under the logo: lines that sink a pixel or two per cell. Codes for a line at each height.
    LOW = [100, 111, 82, 70, 64, 67, 68, 69, 99]          # bottom to top
    for i in range(27):
        s.put(2 + i, 13, LOW[min(8, i // 3)], [BLUE, LBLUE, CYAN, WHITE][min(3, i // 7)])
    for i in range(9):
        s.put(29 + i, 12, LOW[i], WHITE if i < 5 else CYAN)
    for x, y, c in ((5, 1, DGRAY), (17, 2, GRAY), (33, 1, DGRAY), (38, 14, DGRAY), (1, 16, DGRAY), (37, 19, GRAY), (2, 20, DGRAY)):
        s.put(x, y, 46, c)
    s.ctext(15, 'BITPAINTER +3   CRACKED BY RATTICON', LGRAY)
    for y, l, r in ((17, 'NODE 23', 'HEX PISTOLS'), (18, 'NULL MODEM', 'RASTER RATS'), (19, 'DITHER KIDS', 'ZERO BYTE CLUB')):
        s.text(6, y, l, CYAN)
        s.text(21, y, r, LBLUE)
    # The scroller, caught mid-scroll between two thin raster lines.
    for x in range(40):
        s.put(x, 21, 121, BLUE); s.put(x, 23, 120, BLUE)
    msg = 'AY ELITE! GREETZ FLY OUT TO ALL OUR FRIE'
    for x, c in enumerate(msg):
        s.put(x, 22, c, [BLUE, LBLUE, CYAN, WHITE][min(3, min(x, 39 - x) // 2)])
    return s
