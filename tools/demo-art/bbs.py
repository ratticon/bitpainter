import sys, random
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import Art
from tiny import pixels

AMBER = ['#000000', '#2a1600', '#442400', '#5e3200', '#784000', '#924e00', '#ac5c00', '#ffb000',
         '#140a00', '#3a2300', '#5c3a00', '#7e5200', '#c88400', '#ffc433', '#ffd666', '#ffe8a6']


def build():
    random.seed(14400)
    a = Art(80, 30, AMBER, 'Amber phosphor')
    DIM, MID, TXT, HI = 5, 12, 7, 15
    y = 0
    for line, f in [("ATZ", MID), ("OK", TXT), ("ATDT 555-0137", MID), ("CONNECT 14400/ARQ/V42BIS", HI)]:
        a.text(0, y, line, f); y += 1
    # line noise
    noise = ''.join(random.choice('~{}#@!$%^&*ÿ±÷≈°∙·¿¡«»░▒│┤╡╢╖╕') for _ in range(37))
    a.text(0, y, noise, DIM)
    a.text(37, y, "  <- the phone line is fine, mom", 4)
    y += 2

    # logo
    pts, w = pixels("BITPAINTER", sx=2, sy=1)
    x0 = (80 - w) // 2
    shade = [HI, 13, TXT, 12, 6]
    for (px, py) in pts:
        a.put(x0 + px, y + py, '█', shade[py], 0)
        if (px + 1, py + 1) not in pts:
            a.put(x0 + px + 1, y + py + 1, '░', 3, 0)
    y += 6
    a.ctext(y, "-=[  B U L L E T I N   B O A R D   S Y S T E M  ]=-", MID)
    a.ctext(y + 1, "est. 1993  ·  2 nodes  ·  24hrs  ·  ANSi & ASCii only  ·  no lamers", DIM)
    y += 3

    # node list
    a.box(2, y, 77, y + 6, 'double', MID)
    a.text(5, y, "[ who's online ]", HI)
    a.text(4, y + 1, "node  handle          location          doing                     baud", 6)
    a.text(4, y + 2, "─" * 72, 3)
    rows = [("1", "ratticon", "the sysop chair", "painting an ansi", "local"),
            ("2", "nullbyte", "somewhere, nj", "downloading BP10.ZIP", "14400"),
            ("3", "-- waiting for caller --", "", "", "")]
    for i, (n, h, loc, doing, baud) in enumerate(rows):
        yy = y + 3 + i
        a.text(5, yy, n, HI); a.text(10, yy, h, TXT if i < 2 else DIM)
        a.text(26, yy, loc, MID); a.text(44, yy, doing, TXT); a.text(70, yy, baud, MID)
    y += 8

    a.text(2, y, "sysop: ratticon", MID); a.text(30, y, "files: 2,104", MID); a.text(55, y, "msgs: 31,337", MID)
    y += 2
    a.text(2, y, "Enter your handle (NEW to apply): ", TXT)
    a.text(36, y, "lord_ansi", HI)
    a.put(45, y, '█', HI)
    y += 1
    a.text(2, y, "Password: ", TXT); a.text(12, y, "********", MID)

    # terminal program status bar (inverse)
    a.fill(0, 29, 79, 29, ' ', 0, 7)
    a.text(1, 29, "Alt-Z help │ ANSI-BBS │ 14400 N81 │ FDX │ LOG OPEN │ ONLINE 00:13:37", 0, 7)
    return a


if __name__ == '__main__':
    art = build()
    art.render('bbs.png')
    print('ice', art.uses_ice())
