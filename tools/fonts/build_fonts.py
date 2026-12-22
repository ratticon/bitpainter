"""Builds js/charsets.js, js/glyphnames.js, js/fonts.js and js/webfont.js from the original bitmap fonts.

Usage: python3 tools/fonts/build_fonts.py <vga-text-mode-fonts> <libansilove> <petmate> <hoard-of-bitfonts> <bitpainter root>
  vga-text-mode-fonts: https://github.com/viler-int10h/vga-text-mode-fonts
  libansilove:         https://github.com/ansilove/libansilove (src/fonts/font_amiga_*.h)
  petmate:             https://github.com/nurpax/petmate (assets/system-charset*.bin)
  hoard-of-bitfonts:   https://github.com/robhagemans/hoard-of-bitfonts (atari, sinclair, apple/ii)
Needs fontTools (pip install fonttools brotli).
"""
import base64, json, re, sys, unicodedata
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

VTM, ANSILOVE, PETMATE, HOARD, OUT = sys.argv[1:6]

# ------------------------------------------------------------------ charsets
# Each charset maps a byte (0-255) to one Unicode character. Every entry is unique, so text
# (the .json project format, the webfont, the .html export) round-trips byte for byte.
# Glyphs with no Unicode equivalent use the Private Use Area (U+E000 + byte for Amiga,
# U+E100 + code for C64 reverse video, U+E200 Atari ST, U+E300 ZX Spectrum, U+E400 Apple IIe,
# U+E500 Atari 8-bit, U+E600 Apple II) and show as their nearest plain character in .txt.
def pua(base, i): return chr(base + i)

ctrl = '\u0000☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼'
cp437 = [ctrl[i] if i < 32 else ('⌂' if i == 0x7f else bytes([i]).decode('cp437')) for i in range(256)]

# Amiga: ISO-8859-1. The Amiga fonts draw 0x00-0x1F and 0x80-0x9F as reverse-video copies
# of 0x40-0x5F and 0xA0-0xBF, and 0x7F as a hatch.
latin1 = []
for i in range(256):
    if i < 0x20 or 0x80 <= i < 0xa0: latin1.append(pua(0xE000, i))
    elif i == 0x7f: latin1.append('▒')
    else: latin1.append(bytes([i]).decode('latin-1'))

# C64 screen codes (the order of the character ROM), not PETSCII byte codes.
# 0-127 normal, 128-255 the same glyphs in reverse video.
ascii_part = '@ABCDEFGHIJKLMNOPQRSTUVWXYZ[£]↑← !"#$%&\'()*+,-./0123456789:;<=>?'
graphics = {  # 64-127 in the unshifted (upper case + graphics) set
    64: '─', 65: '♠', 66: '│', 67: '🭸', 68: '🭷', 69: '🭶', 70: '🭺', 71: '🭱', 72: '🭴', 73: '╮',
    74: '╰', 75: '╯', 76: '🭼', 77: '╲', 78: '╱', 79: '🭽', 80: '🭾', 81: '●', 82: '🭻', 83: '♥',
    84: '🭰', 85: '╭', 86: '╳', 87: '○', 88: '♣', 89: '🭵', 90: '♦', 91: '┼', 92: '🮌', 93: '┃',
    94: 'π', 95: '◥', 96: '\u00a0', 97: '▌', 98: '▄', 99: '▔', 100: '▁', 101: '▏', 102: '▒',
    103: '▕', 104: '🮏', 105: '◤', 106: '🮇', 107: '├', 108: '▗', 109: '└', 110: '┐', 111: '▂',
    112: '┌', 113: '┴', 114: '┬', 115: '┤', 116: '▎', 117: '▍', 118: '🮈', 119: '🮂', 120: '🮃',
    121: '▃', 122: '🭿', 123: '▖', 124: '▝', 125: '┘', 126: '▘', 127: '▚'}
inverse = {' ': '█', '\u00a0': '🮋', '▌': '▐', '▄': '▀', '▖': '▜', '▗': '▛', '▘': '▟', '▝': '▙', '▚': '▞',
           '▒': '🮐', '▁': '▇', '▂': '▆', '▃': '▅', '▔': '🮆', '▏': '🮋', '▕': '▉', '▎': '🮊', '▍': '🮉',
           '◤': '◢', '◥': '◣', '●': '◘', '○': '◙', '•': '◘', '◢': '◤', '◣': '◥', '🮂': '▆', '🮇': '▊'}
def petscii(lower):
    t = list(ascii_part) + [graphics[i] for i in range(64, 128)]
    if lower:
        for i in range(1, 27): t[i] = chr(ord('a') + i - 1)
        for i in range(65, 91): t[i] = chr(ord('A') + i - 65)
        t[94] = '🮕'; t[95] = '🮘'; t[105] = '🮙'; t[122] = '✓'
    used = set(t)
    for i in range(128):
        inv = inverse.get(t[i])
        if inv and inv not in used: t.append(inv); used.add(inv)
        else: t.append(pua(0xE100, i))
    return t

# Fonts from the hoard of bitfonts are text: labels (0x41: or u+0041: or 'A':), then rows of . and @.
def yaff(name):
    glyphs, labels, rows = {}, [], []
    def flush():
        if rows: glyphs.update({l: rows[:] for l in labels}); labels.clear(); rows.clear()
    for line in open(f'{HOARD}/{name}.yaff', encoding='utf-8'):
        s = line.strip()
        if line[0].isspace() and s and set(s) <= {'.', '@'}: rows.append(s)
        elif s.endswith(':') and not line[0].isspace(): flush(); labels.append(s[:-1])
    flush()
    return glyphs
def rom(name, codes):  # packs the glyphs for these codes, one byte per row; None is a blank glyph
    y = yaff(name); h = len(y['0x21'])
    return b''.join(bytes(int(r.replace('.', '0').replace('@', '1').ljust(8, '0'), 2) for r in y[f'0x{c:02x}'])
                    if c is not None else bytes(h) for c in codes)
def flip(d, w=8):  # reverse video
    return bytes(b ^ (0xff00 >> w & 0xff) for b in d)
def with_inverse(base, t, start=0):  # adds 128-255: codes from start up are 0-127 in reverse video, the rest blank
    t = list(t); used = set(t)
    for i in range(128):
        inv = inverse.get(t[i]) if i >= start else None
        if inv and inv not in used: t.append(inv); used.add(inv)
        else: t.append(pua(base, i + 128))
    return t

# Atari ST: the first half of CP437's idea, then its own accents, Hebrew and math. 0x0E-0x0F are the
# Atari logo and 0x1C-0x1F a portrait of a man with a pipe, both split over neighboring cells.
ST_ART = {0x0e: 'atari logo, left half', 0x0f: 'atari logo, right half', 0x1c: 'man with pipe, top left',
          0x1d: 'man with pipe, top right', 0x1e: 'man with pipe, bottom left', 0x1f: 'man with pipe, bottom right'}
def st_table():
    t = [None] * 256; code = None
    for line in open(f'{HOARD}/atari/st/atari-st-8x16.yaff', encoding='utf-8'):
        m = re.match(r"(?:0x([0-9a-f]{2})|u\+([0-9a-f]+)|'(.)'):$", line)
        if m and m[1]: code = int(m[1], 16)
        elif m: t[code] = chr(int(m[2], 16)) if m[2] else m[3]
    for i in ST_ART: t[i] = pua(0xE200, i)
    return t

# Atari 8-bit, in ATASCII order: 0-31 graphics, 32-127 ASCII with a few swaps, 128-255 reverse video.
atascii = list('♥├🮇┘┤┐╱╲◢▗◣▝▘🮂▂▖♣┌─┼•▄▎┬┴▌└␛↑↓←→') + [chr(i) for i in range(32, 128)]
atascii[0x60] = '♦'; atascii[0x7b] = '♠'; atascii[0x7d] = '🢰'; atascii[0x7e] = '◀'; atascii[0x7f] = '▶'

# ZX Spectrum: 32-127 ASCII with ↑ £ ©, 128-143 block graphics. 144-159 (user graphics) are left blank, and
# 160-255, where the Spectrum keeps its BASIC keywords, hold 32-127 as INVERSE 1 prints them.
spectrum = [pua(0xE300, i) for i in range(32)] + [chr(i) for i in range(32, 128)] + list('\u00a0▝▘▀▗▐▚▜▖▞▌▛▄▟▙█')
spectrum[0x5e] = '↑'; spectrum[0x60] = '£'; spectrum[0x7f] = '©'
spectrum += [pua(0xE300, i) for i in range(144, 256)]

# Apple II. The screen codes put normal text at 128-255, which would leave the space bar away from 32, so
# the sets are laid out like the others: 32-127 text, 160-255 the same in reverse. IIe: MouseText at 0-31.
apple2e = [pua(0xE400, 0), pua(0xE400, 1)] + list('🮰⌛✓🮱🮴🮁←…↓↑▔↲▉🮵🮶🮷🮸─🭼→▒🮐🮹🮺▕◆🮀🮻🮼▏') + [chr(i) for i in range(32, 127)] + ['␥']
apple2 = [pua(0xE600, i) for i in range(32)] + [chr(i) for i in range(32, 96)] + [pua(0xE600, i) for i in range(96, 128)]
APPLE_ART = {0: 'solid apple', 1: 'open apple'}

CHARSETS = {'cp437': cp437, 'latin1': latin1, 'petscii-upper': petscii(False), 'petscii-lower': petscii(True),
            'atari-st': st_table(), 'atascii': with_inverse(0xE500, atascii), 'spectrum': spectrum,
            'apple2': with_inverse(0xE600, apple2, 32), 'apple2e': with_inverse(0xE400, apple2e, 32)}
for n, t in CHARSETS.items():
    assert len(t) == 256 and len(set(t)) == 256, n

# Plain stand-ins used by .txt export for Private Use Area glyphs.
def plain(name, i):
    c = CHARSETS[name][i]
    if not ('\ue000' <= c <= '\uf8ff'): return c
    # Amiga fonts keep inverted twins here: 0x01-0x1F mirror @ to ^, 0x80-0x9F mirror 0xC0-0xDF. 0x00 is blank.
    if name == 'latin1': return ' ' if i == 0 else CHARSETS[name][i + 0x3f if i < 0x20 else i + 0x40]
    if name == 'atari-st': return ' '
    if name == 'spectrum' and i < 160 or name.startswith('apple2') and i < 160: return ' '
    if name == 'apple2' and 96 <= i - 128: return ' '
    return CHARSETS[name][i - 128]
PLAIN = {n: ''.join(plain(n, i) if plain(n, i) != CHARSETS[n][i] else '' for i in range(256)) for n in CHARSETS}

# ------------------------------------------------------------------ fonts
def amiga(name):
    t = open(f'{ANSILOVE}/src/fonts/font_amiga_{name}.h').read()
    t = t[t.index('{') + 1:t.rindex('}')]
    return bytes(int(x, 16) for x in re.findall(r'0x[0-9a-fA-F]+', t))
def vtm(name): return open(f'{VTM}/FONTS/PC-IBM/{name}', 'rb').read()
def c64(name): return open(f'{PETMATE}/assets/{name}', 'rb').read()

# name: (group, height, charset, SAUCE font name, bytes)
FONTS = {
    'IBM VGA 8x16':           ('PC', 16, 'cp437', 'IBM VGA', vtm('VGA8.F16')),
    'IBM PS/2 Model 30 8x16': ('PC', 16, 'cp437', 'IBM VGA', vtm('PS2OLD8.F16')),
    'IBM EGA 8x14':           ('PC', 14, 'cp437', 'IBM EGA', vtm('EGA8.F14')),
    'IBM CGA 8x8':            ('PC', 8, 'cp437', 'IBM VGA50', vtm('CGA.F08')),
    'Amiga Topaz 1':          ('Amiga', 16, 'latin1', 'Amiga Topaz 1', amiga('topaz_500')),
    'Amiga Topaz 1+':         ('Amiga', 16, 'latin1', 'Amiga Topaz 1+', amiga('topaz_500_plus')),
    'Amiga Topaz 2':          ('Amiga', 16, 'latin1', 'Amiga Topaz 2', amiga('topaz_1200')),
    'Amiga Topaz 2+':         ('Amiga', 16, 'latin1', 'Amiga Topaz 2+', amiga('topaz_1200_plus')),
    'Amiga MicroKnight':      ('Amiga', 16, 'latin1', 'Amiga MicroKnight', amiga('microknight')),
    'Amiga MicroKnight+':     ('Amiga', 16, 'latin1', 'Amiga MicroKnight+', amiga('microknight_plus')),
    'Amiga P0T-NOoDLE':       ('Amiga', 16, 'latin1', 'Amiga P0T-NOoDLE', amiga('pot_noodle')),
    'Amiga mOsOul':           ('Amiga', 16, 'latin1', 'Amiga mOsOul', amiga('mosoul')),
    'C64 PETSCII unshifted':  ('C64', 8, 'petscii-upper', 'C64 PETSCII unshifted', None),
    'C64 PETSCII shifted':    ('C64', 8, 'petscii-lower', 'C64 PETSCII shifted', None),
}
def with_reverse(d):  # the C64 ROM holds 128 glyphs; 128-255 are the same in reverse video
    d = d[:1024]
    return d + bytes(b ^ 0xff for b in d)
FONTS['C64 PETSCII unshifted'] = FONTS['C64 PETSCII unshifted'][:4] + (with_reverse(c64('system-charset.bin')),)
FONTS['C64 PETSCII shifted'] = FONTS['C64 PETSCII shifted'][:4] + (with_reverse(c64('system-charset-lower.bin')),)
def with_flip(d, w=8, start=0):
    h = len(d) // 128
    return d + bytes(start * h) + flip(d[start * h:], w)
screen_order = [*range(64, 96), *range(64), *range(96, 128)]   # ATASCII code -> place in the Atari 8-bit ROM
spec = rom('sinclair/zx-spectrum', [None] * 32 + [*range(32, 144)] + [None] * 16)
ap2 = rom('apple/ii/apple-ii', [None] * 32 + [*range(32, 64), *range(32)])
ap2e = rom('apple/ii/apple-iic', [*range(64, 96), *range(32, 64), *range(32), *range(96, 128)])
FONTS.update({
    'Atari ST 8x16':      ('Atari ST', 16, 'atari-st', 'Atari ST 8x16', rom('atari/st/atari-st-8x16', range(256))),
    'Atari ST 8x8':       ('Atari ST', 8, 'atari-st', 'Atari ST 8x8', rom('atari/st/atari-st-8x8', range(256))),
    'Atari ATASCII':      ('Atari 8-bit', 8, 'atascii', 'Atari ATASCII', with_flip(rom('atari/8-bit/atari-classic', screen_order))),
    'Apple II':           ('Apple II', 8, 'apple2', 'Apple II', with_flip(ap2 + bytes(256), 7, 32)[:224 * 8] + bytes(256)),
    'Apple IIe':          ('Apple II', 8, 'apple2e', 'Apple IIe', with_flip(ap2e, 7, 32)),
    'ZX Spectrum':        ('ZX Spectrum', 8, 'spectrum', 'ZX Spectrum', spec + flip(spec[32 * 8:128 * 8])),
})
WIDTH = {'Apple II': 7}   # by group; the others are 8 pixels wide
for n, (g, h, cs, sauce, d) in FONTS.items():
    assert len(d) == 256 * h, (n, len(d))

with open(f'{OUT}/js/charsets.js', 'w', encoding='utf-8') as f:
    f.write('// Generated by tools/fonts/build_fonts.py. Byte -> Unicode for each character set.\n')
    f.write('// cp437: IBM PC.  latin1: Amiga (ISO-8859-1).  petscii-*: C64 screen codes, 128-255 reverse video.\n')
    f.write('// atari-st: Atari ST.  atascii: Atari 8-bit.  spectrum: ZX Spectrum.  apple2, apple2e: Apple II and IIe.\n')
    f.write('// Private Use Area entries are glyphs with no Unicode twin; BP_PLAIN gives a readable stand-in.\n')
    f.write('const CHARSETS = ' + json.dumps(CHARSETS, ensure_ascii=False) + ';\n')
    f.write('const BP_PLAIN = ' + json.dumps({n: {str(i): plain(n, i) for i in range(256) if plain(n, i) != CHARSETS[n][i]} for n in CHARSETS}, ensure_ascii=False) + ';\n')

# Official Unicode names, shown under the glyph picker.
NAMES = {c: unicodedata.name(c).lower() for t in CHARSETS.values() for c in t if c != '\0' and not ('\ue000' <= c <= '\uf8ff')}
# Pictures with no Unicode character, so these names are ours.
NAMES.update({pua(0xE200, i): n for i, n in ST_ART.items()})
NAMES.update({pua(0xE400, i): n for i, n in APPLE_ART.items()})
with open(f'{OUT}/js/glyphnames.js', 'w', encoding='utf-8') as f:
    f.write('// Generated by tools/fonts/build_fonts.py. Character -> its official Unicode name.\n')
    f.write('const BP_GLYPH_NAMES = ' + json.dumps(dict(sorted(NAMES.items())), ensure_ascii=False, indent=0) + ';\n')

with open(f'{OUT}/js/fonts.js', 'w') as f:
    f.write('// Generated by tools/fonts/build_fonts.py. Bitmap fonts: 256 glyphs x h rows, one byte per pixel row (MSB = left).\n')
    f.write('// PC: VileR\'s VGA text-mode font collection (github.com/viler-int10h/vga-text-mode-fonts).\n')
    f.write('// Amiga: dMG/Trueschool\'s Amiga fonts as packaged by libansilove (BSD-2, see fonts/NOTICE.md).\n')
    f.write('// C64: the Commodore 64 character ROM, from Petmate (MIT, see fonts/NOTICE.md).\n')
    f.write('// Atari, Apple II, ZX Spectrum: from Rob Hagemans\'s hoard of bitfonts (CC0, see fonts/NOTICE.md).\n')
    f.write('const BP_FONTS = {\n')
    for n, (g, h, cs, sauce, d) in FONTS.items():
        f.write(f'  {json.dumps(n)}: {{ group: "{g}", w: {WIDTH.get(g, 8)}, h: {h}, charset: "{cs}", sauce: {json.dumps(sauce)}, data: "{base64.b64encode(d).decode()}" }},\n')
    f.write('};\n')

# ------------------------------------------------------------------ webfonts
# One square-pixel outline font per bitmap font, so .html exports show the art as real text.
P = 128
def webfont(name, h, table, d, w=8):
    upm = h * P
    asc = h - max(1, h // 4)
    names = ['.notdef'] + [f'g{i:02x}' for i in range(256)]
    fb = FontBuilder(upm, isTTF=True); fb.setupGlyphOrder(names)
    cmap = {ord(c): f'g{i:02x}' for i, c in enumerate(table) if i or c != '\u0000'}
    cmap[0x20] = 'g20' if table[0x20] == ' ' else cmap.get(0x20, 'g20')
    if 0xad in cmap: cmap[0xe0ad] = cmap[0xad]   # browsers hide a soft hyphen; the .html export uses this instead
    fb.setupCharacterMap(cmap)
    def build(rows):
        pen = TTGlyphPen(None)
        for y in range(h):
            b = rows[y]; x = 0
            while x < w:
                if b & (0x80 >> x):
                    x0 = x
                    while x < w and b & (0x80 >> x): x += 1
                    top = (asc - y) * P; bot = top - P
                    pen.moveTo((x0 * P, bot)); pen.lineTo((x0 * P, top)); pen.lineTo((x * P, top)); pen.lineTo((x * P, bot)); pen.closePath()
                else: x += 1
        return pen.glyph()
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    for i in range(256): glyphs[f'g{i:02x}'] = build(d[i * h:i * h + h])
    fb.setupGlyf(glyphs)
    # The left side bearing must match the outline, or browsers pull each glyph to the left edge of its cell.
    fb.setupHorizontalMetrics({n: (w * P, getattr(glyphs[n], 'xMin', 0)) for n in names})
    fb.setupHorizontalHeader(ascent=asc * P, descent=-(h - asc) * P, lineGap=0)
    fam = 'Bitpainter ' + name
    fb.setupNameTable({'familyName': fam, 'styleName': 'Regular'})
    fb.setupOS2(version=4, sTypoAscender=asc * P, sTypoDescender=-(h - asc) * P, sTypoLineGap=0,
                usWinAscent=asc * P, usWinDescent=(h - asc) * P, fsSelection=0x40 | 0x80)
    fb.setupPost(isFixedPitch=1)
    # Every glyph is also a color glyph: one layer, itself, in the text color (0xFFFF). Browsers draw those
    # straight from the outline, so Windows' ClearType can't smear the edges into seams between cells.
    fb.setupCOLR({n: [(n, 0xFFFF)] for n in names[1:]}, version=0)
    fb.setupCPAL([[(0, 0, 0, 1)]])
    fb.font['head'].created = fb.font['head'].modified = 3600000000; fb.font.recalcTimestamp = False   # same input, same file
    import io
    fb.font.flavor = 'woff2'; buf = io.BytesIO(); fb.font.save(buf)
    return buf.getvalue()

total = 0
with open(f'{OUT}/js/webfont.js', 'w') as f:
    f.write('// Generated by tools/fonts/build_fonts.py. A woff2 webfont per bitmap font: each pixel is a square,\n')
    f.write('// so the text is pixel-exact at the font\'s own height in px. Used by the .html export and the UI.\n')
    f.write('const BP_WEBFONTS = {\n')
    for n, (g, h, cs, sauce, d) in FONTS.items():
        font = webfont(n, h, CHARSETS[cs], d, WIDTH.get(g, 8)); total += len(font)
        f.write(f'  {json.dumps(n)}: "{base64.b64encode(font).decode()}",\n')
    f.write('};\n')
    f.write('const BP_WEBFONT_WOFF2 = BP_WEBFONTS["IBM VGA 8x16"];\n')
print('fonts', len(FONTS), 'webfont bytes', total)
