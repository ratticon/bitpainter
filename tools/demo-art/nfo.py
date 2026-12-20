import sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import Art
from tiny import pixels


def build():
    a = Art(80, 47)
    W, G, D, A = 15, 7, 8, 3
    y = 1
    # logo with downward fade
    pts, w = pixels("BITPAINTER", sx=2, sy=1)
    x0 = (80 - w) // 2
    rows = [('█', W, 0), ('█', G, 0), ('▓', G, 0), ('▒', G, 0), ('░', G, 0)]
    for (px, py) in pts:
        if (px + 1, py + 1) not in pts:
            a.put(x0 + px + 1, y + py + 1, '░', D, 0)
    for (px, py) in pts:
        c, f, b = rows[py]
        a.put(x0 + px, y + py, c, f, b)
    # ▄▀ crown line over the logo
    for x in range(x0 - 2, x0 + w + 2):
        a.put(x, 0, '▄' if x % 2 else ' ', D)
    y += 6
    a.ctext(y, "▀▄▀▄▀▄  x 0 p t i s   p r e s e n t s  ▄▀▄▀▄▀", D)
    pres = "x 0 p t i s   p r e s e n t s"
    a.ctext(y, pres, W)
    a.text((80 - len(pres)) // 2, y, "x 0 p t i s", A)
    y += 2

    # release info box
    a.box(9, y, 70, y + 8, 'double', D)
    a.text(12, y, "[ release info ]", W)
    info = [("title", "bitpainter v0.8"), ("type", "ansi/ascii paint program"), ("date", "12/1993"),
            ("size", "1 disk  (it's a web page)"), ("protection", "none. art wants to be free."),
            ("requires", "any browser with a pulse"), ("cracked by", "nobody, it was never locked")]
    for i, (k, v) in enumerate(info):
        a.text(13, y + 1 + i, k + ' ' + '.' * (14 - len(k)), D)
        a.text(29, y + 1 + i, v, W if i == 0 else G)
    y += 10

    def section(title, lines):
        nonlocal y
        a.text(4, y, "┌─[", D); a.text(7, y, f" {title} ", A); a.text(9 + len(title), y, "]" + "─" * (66 - len(title)) + "┐", D)
        y += 1
        for l in lines:
            a.put(4, y, '│', D); a.put(76, y, '│', D)
            a.text(7, y, l, G)
            y += 1
        a.text(4, y, "└" + "─" * 71 + "┘", D)
        y += 2

    section("release notes", [
        "paint ANSI with your mouse and keyboard, right in the browser.",
        "real VGA font. 16 colours. half-blocks. F1-F10 for ░▒▓█▀▄▌▐■·",
        "exports .ans with SAUCE, .html, .png and plain text.",
    ])
    section("install", [
        "1. unzip    2. open index.html    3. paint    4. there is no step 4",
    ])
    section("greetz", [
        "dead pixel society · the 437 club · null modem cartel",
        "ansi liberation front · cp437 militia · the carrier detect crew",
        "and every sysop who left the light on at 3am",
    ])
    section("call our boards", [
        "the painted byte ....... 555-0137 ....... 14.4k ....... whq",
        "null terminal .......... 555-0199 ....... 28.8k ....... ushq",
        "carrier lost ........... 555-0142 ....... 2400 ........ dist",
    ])
    # colour accents on the board list numbers
    a.ctext(y, "──────────────── nfo by rtc!x0ptis · 80 columns forever ────────────────", D)
    a.ctext(y, "nfo by rtc!x0ptis · 80 columns forever", G)
    a.crop(y + 2)
    return a


if __name__ == '__main__':
    art = build()
    art.render('nfo.png', scale=1)
    print('ice', art.uses_ice(), art.h)
