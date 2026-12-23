// bitpainter - formats.js
// The document model and every file format: .json (project), .ans (+SAUCE), .txt, .html.
// No DOM use here, so it can be tested in Node as well as run in the browser.
'use strict';

// VGA text-mode palette, in attribute order (0 black ... 7 light grey, 8-15 bright).
const PALETTE = [
    '#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa',
    '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff',
];
// ANSI SGR colour order (30-37: black red green yellow blue magenta cyan white) <-> VGA order.
const ANSI_TO_VGA = [0, 4, 2, 6, 1, 5, 3, 7];
const VGA_TO_ANSI = [0, 4, 2, 6, 1, 5, 3, 7];

const DEFAULT_FG = 7;
const DEFAULT_BG = 0;

// ---------------------------------------------------------------- fonts and character sets
// A document's font decides its character set (see charsets.js): CP437 for PC fonts,
// ISO-8859-1 for Amiga fonts, C64 screen codes for PETSCII, and one each for the Atari ST,
// the 8-bit Ataris (ATASCII), the ZX Spectrum and the Apple II. Cells store the raw byte.
const DEFAULT_FONT = 'IBM VGA 8x16';
const fontInfo = name => (typeof BP_FONTS !== 'undefined' && BP_FONTS[name]) || null;
const charsetName = font => (fontInfo(font) || { charset: 'cp437' }).charset;
const charTable = font => (typeof CHARSETS !== 'undefined' ? CHARSETS[charsetName(font)] : null) || CP437;
const fontGroup = font => (fontInfo(font) || { group: 'PC' }).group;
// Machines with their own colours: the palette (see palettes.js), and the screen they power on with.
// PC and Amiga fonts aren't here: they share the VGA palette, and .ans files.
const MACHINE_COLORS = {
    'C64': { palette: 'C64 (Pepto)', fg: 14, bg: 6 },            // light blue on blue
    'Atari ST': { palette: 'Atari ST', fg: 15, bg: 0 },          // black on white
    'Atari 8-bit': { palette: 'Atari 8-bit', fg: 9, bg: 1 },     // light blue on blue
    'Apple II': { palette: 'Apple II', fg: 15, bg: 0 },          // white on black
    'ZX Spectrum': { palette: 'ZX Spectrum', fg: 0, bg: 7 },     // black on light gray
};
const machineColors = font => MACHINE_COLORS[fontGroup(font)] || null;
/** Default text colours: light grey on black, or the machine's own. */
const docDefaults = font => { const { fg, bg } = machineColors(font) || { fg: DEFAULT_FG, bg: DEFAULT_BG }; return { fg, bg }; };

// Unicode -> byte, per character set, with a few aliases so typed and pasted text maps sensibly.
const CHARSET_ALIASES = {
    cp437: [['\u00a0', 255], ['\t', 32], ['\u00b7', 250], ['\u2219', 249]],
    latin1: [['\t', 32], ['\u2219', 0xb7], ['\u00a6', 0xa6]],
    'petscii-upper': [['\t', 32], ['|', 66], ['_', 100], ['\\', 77], ['^', 30], ['`', 39], ['┃', 93]]
        .concat([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, i + 1])),
    'petscii-lower': [['\t', 32], ['|', 93], ['│', 93], ['_', 100], ['^', 30], ['`', 39]],
    'atari-st': [['\t', 32], ['\u00a0', 32], ['Δ', 127], ['ε', 0xee], ['φ', 0xed], ['─', 45], ['│', 124]],
    atascii: [['\t', 32], ['\u00a0', 32], ['│', 124], ['`', 39], ['{', 91], ['}', 93], ['~', 45]],
    spectrum: [['\t', 32], ['^', 94], ['`', 39], ['─', 45], ['│', 124]],
    apple2: [['\t', 32], ['\u00a0', 32], ['`', 39], ['─', 45], ['|', 33], ['│', 33], ['{', 91], ['}', 93], ['~', 45]]
        .concat([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, i + 65])),
    apple2e: [['\t', 32], ['\u00a0', 32], ['│', 124]],
};
const uniMaps = {};
function uniMap(font) {
    const cs = charsetName(font);
    if (!uniMaps[cs]) {
        const m = new Map(charTable(font).map((c, i) => [c, i]));
        (CHARSET_ALIASES[cs] || []).forEach(([c, i]) => { if (!m.has(c)) m.set(c, i); });
        uniMaps[cs] = m;
    }
    return uniMaps[cs];
}
/** A readable character for a byte: Private Use Area glyphs become their nearest plain look-alike. */
function plainChar(font, code) {
    const cs = charsetName(font);
    const p = typeof BP_PLAIN !== 'undefined' && BP_PLAIN[cs] && BP_PLAIN[cs][code];
    const c = p || charTable(font)[code];
    return (c === '\u0000' || c === '\u00a0') ? ' ' : c;
}
/** Maps a SAUCE FontName to one of our fonts. */
function fontFromSauce(name) {
    if (!name) return null;
    if (typeof BP_FONTS !== 'undefined') {
        for (const [n, f] of Object.entries(BP_FONTS)) if (f.sauce === name && f.group !== 'PC') return n;
    }
    if (/^IBM (VGA50|EGA43)/.test(name)) return 'IBM CGA 8x8';
    if (/^IBM EGA/.test(name)) return 'IBM EGA 8x14';
    if (/^IBM VGA/.test(name)) return DEFAULT_FONT;
    return null;
}

class Doc {
    constructor(w = 80, h = 30) {
        this.w = w;
        this.h = h;
        this.ch = new Uint8Array(w * h).fill(32);
        this.fg = new Uint8Array(w * h).fill(DEFAULT_FG);
        this.bg = new Uint8Array(w * h).fill(DEFAULT_BG);
        this.meta = { title: '', author: '', group: '', font: DEFAULT_FONT, paletteName: 'VGA (default)', palette: PALETTE.slice() };
    }
    inBounds(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
    idx(x, y) { return y * this.w + x; }
    get(x, y) {
        const i = this.idx(x, y);
        return { ch: this.ch[i], fg: this.fg[i], bg: this.bg[i] };
    }
    /** Sets a cell. Any of ch/fg/bg may be null to leave it unchanged. Returns true if something changed. */
    set(x, y, ch, fg, bg) {
        if (!this.inBounds(x, y)) return false;
        const i = this.idx(x, y);
        let changed = false;
        if (ch != null && this.ch[i] !== ch) { this.ch[i] = ch; changed = true; }
        if (fg != null && this.fg[i] !== fg) { this.fg[i] = fg; changed = true; }
        if (bg != null && this.bg[i] !== bg) { this.bg[i] = bg; changed = true; }
        return changed;
    }
    clear() {
        const d = docDefaults(this.meta.font);
        this.ch.fill(32); this.fg.fill(d.fg); this.bg.fill(d.bg);
    }
    snapshot() {
        return { w: this.w, h: this.h, ch: this.ch.slice(), fg: this.fg.slice(), bg: this.bg.slice(), meta: JSON.parse(JSON.stringify(this.meta)) };
    }
    restore(s) {
        this.w = s.w; this.h = s.h;
        this.ch = s.ch.slice(); this.fg = s.fg.slice(); this.bg = s.bg.slice();
        if (s.meta) this.meta = JSON.parse(JSON.stringify(s.meta));
    }
    sameAs(s) {
        if (s.w !== this.w || s.h !== this.h) return false;
        for (let i = 0; i < this.ch.length; i++) {
            if (s.ch[i] !== this.ch[i] || s.fg[i] !== this.fg[i] || s.bg[i] !== this.bg[i]) return false;
        }
        return true;
    }
    /** Resize, keeping the top-left content. */
    resize(w, h) {
        const old = this.snapshot();
        this.w = w; this.h = h;
        const d = docDefaults(this.meta.font);
        this.ch = new Uint8Array(w * h).fill(32);
        this.fg = new Uint8Array(w * h).fill(d.fg);
        this.bg = new Uint8Array(w * h).fill(d.bg);
        for (let y = 0; y < Math.min(h, old.h); y++) {
            for (let x = 0; x < Math.min(w, old.w); x++) {
                const o = y * old.w + x, n = y * w + x;
                this.ch[n] = old.ch[o]; this.fg[n] = old.fg[o]; this.bg[n] = old.bg[o];
            }
        }
    }
    usesIceColors() {
        if (machineColors(this.meta.font)) return false;   // only PC and Amiga art has a blink/iCE question
        return this.bg.some(b => b > 7);
    }
}

// ---------------------------------------------------------------- .json project

const HEX = '0123456789abcdef';

function docToJSON(doc) {
    const rows = [], table = charTable(doc.meta.font);
    for (let y = 0; y < doc.h; y++) {
        let t = '', f = '', b = '';
        for (let x = 0; x < doc.w; x++) {
            const i = doc.idx(x, y);
            t += table[doc.ch[i]] === '\u0000' ? ' ' : table[doc.ch[i]];
            f += HEX[doc.fg[i]];
            b += HEX[doc.bg[i]];
        }
        rows.push({ text: t, fg: f, bg: b });
    }
    return JSON.stringify({
        format: 'bitpainter', version: 2,
        width: doc.w, height: doc.h,
        meta: doc.meta,
        rows,
    }, null, 1);
}

function charToCode(c, fallback = 63 /* ? */, font = DEFAULT_FONT) {
    const m = uniMap(font);
    if (m.has(c)) return m.get(c);
    return fallback;
}

function docFromJSON(str) {
    const data = JSON.parse(str);
    // bitpainter v0.7 and earlier: a bare array of rows of single characters.
    if (Array.isArray(data)) {
        const h = data.length, w = Math.max(1, ...data.map(r => r.length));
        const doc = new Doc(w, h);
        data.forEach((row, y) => row.forEach((c, x) => {
            const code = UNI_TO_CP437.has(c) ? UNI_TO_CP437.get(c) : (String(c).charCodeAt(0) & 0xff);
            doc.set(x, y, code, null, null);
        }));
        return doc;
    }
    if (data.format !== 'bitpainter' || !Array.isArray(data.rows)) {
        throw new Error('Not a bitpainter file');
    }
    const doc = new Doc(data.width, data.height);
    Object.assign(doc.meta, data.meta || {});
    if (!Array.isArray(doc.meta.palette) || doc.meta.palette.length !== 16) {
        doc.meta.palette = PALETTE.slice(); doc.meta.paletteName = 'VGA (default)';
    }
    if (!fontInfo(doc.meta.font) && typeof BP_FONTS !== 'undefined') doc.meta.font = DEFAULT_FONT;
    data.rows.forEach((row, y) => {
        const chars = Array.from(row.text || '');
        for (let x = 0; x < doc.w; x++) {
            doc.set(x, y,
                chars[x] != null ? charToCode(chars[x], 32, doc.meta.font) : 32,
                row.fg ? parseInt(row.fg[x] || '7', 16) : DEFAULT_FG,
                row.bg ? parseInt(row.bg[x] || '0', 16) : DEFAULT_BG);
        }
    });
    return doc;
}

// ---------------------------------------------------------------- .ans (ANSI + SAUCE)

function sgr(fg, bg) {
    let s = '\x1b[0';
    if (fg > 7) s += ';1';
    if (bg > 7) s += ';5';
    s += ';3' + VGA_TO_ANSI[fg & 7] + ';4' + VGA_TO_ANSI[bg & 7] + 'm';
    return s;
}

function asciiBytes(str, len, pad = 0x20) {
    const out = new Uint8Array(len).fill(pad);
    for (let i = 0; i < Math.min(len, str.length); i++) {
        const c = charToCode(str[i], 63);
        out[i] = c;
    }
    return out;
}

/** Returns a Uint8Array: the cells' bytes (CP437, or ISO-8859-1 for Amiga fonts) + ANSI escapes,
 *  then EOF (0x1A) and a SAUCE record naming the font, so viewers pick the right one. */
function docToANS(doc, date = new Date()) {
    const bytes = [];
    const pushStr = s => { for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); };
    pushStr('\x1b[0m');
    let curFg = -1, curBg = -1, full = false;
    for (let y = 0; y < doc.h; y++) {
        // Trim trailing cells that are blank on a black background.
        let end = doc.w;
        while (end > 0) {
            const i = doc.idx(end - 1, y);
            if ((doc.ch[i] === 32 || doc.ch[i] === 0 || doc.ch[i] === 255) && doc.bg[i] === 0) end--;
            else break;
        }
        // An empty row after a full-width one needs a character: some viewers wrap only when the next one
        // comes, and would take this row's CR LF for the end of the full row.
        if (end === 0 && full) end = 1;
        full = end === doc.w;
        for (let x = 0; x < end; x++) {
            const i = doc.idx(x, y);
            if (doc.fg[i] !== curFg || doc.bg[i] !== curBg) {
                pushStr(sgr(doc.fg[i], doc.bg[i]));
                curFg = doc.fg[i]; curBg = doc.bg[i];
            }
            let c = doc.ch[i];
            // These bytes are control codes to an ANSI viewer; swap them for look-alikes.
            if (c === 0x0a || c === 0x0d || c === 0x1a || c === 0x1b || c === 0x09 || c === 0x08 || c === 0x07) c = 32;
            if (c === 0) c = 32;
            bytes.push(c);
        }
        // A full-width row wraps by itself; adding CR LF would leave a blank line in viewers.
        if (end < doc.w && y < doc.h - 1) {
            if (curBg !== 0) { pushStr('\x1b[0m'); curFg = -1; curBg = -1; }
            pushStr('\r\n');
        }
    }
    pushStr('\x1b[0m');
    const fileSize = bytes.length;
    bytes.push(0x1a);

    const sauce = new Uint8Array(128);
    const dv = new DataView(sauce.buffer);
    let o = 0;
    const put = arr => { sauce.set(arr, o); o += arr.length; };
    put(asciiBytes('SAUCE', 5));
    put(asciiBytes('00', 2));
    put(asciiBytes(doc.meta.title || '', 35));
    put(asciiBytes(doc.meta.author || '', 20));
    put(asciiBytes(doc.meta.group || '', 20));
    const ds = date.getFullYear().toString().padStart(4, '0') +
        String(date.getMonth() + 1).padStart(2, '0') + String(date.getDate()).padStart(2, '0');
    put(asciiBytes(ds, 8));
    dv.setUint32(o, fileSize, true); o += 4;
    sauce[o++] = 1;   // DataType: Character
    sauce[o++] = 1;   // FileType: ANSi
    dv.setUint16(o, doc.w, true); o += 2;  // TInfo1: width
    dv.setUint16(o, doc.h, true); o += 2;  // TInfo2: height
    o += 4;           // TInfo3, TInfo4
    sauce[o++] = 0;   // Comments
    // TFlags: bit 0 = iCE colours (bright backgrounds instead of blink), bits 1-2 = 01 (8 pixel font)
    sauce[o++] = (doc.usesIceColors() ? 1 : 0) | (1 << 1);
    put(asciiBytes((fontInfo(doc.meta.font) || { sauce: 'IBM VGA' }).sauce, 22, 0));
    return Uint8Array.from([...bytes, ...sauce]);
}

function readSauce(bytes) {
    if (bytes.length < 128) return null;
    const s = bytes.length - 128;
    const id = String.fromCharCode(...bytes.slice(s, s + 5));
    if (id !== 'SAUCE') return null;
    const dv = new DataView(bytes.buffer, bytes.byteOffset + s, 128);
    const str = (o, n) => Array.from(bytes.slice(s + o, s + o + n)).map(b => CP437[b]).join('').replace(/[\u0000 ]+$/, '');
    return {
        title: str(7, 35), author: str(42, 20), group: str(62, 20),
        fileSize: dv.getUint32(90, true),
        dataType: bytes[s + 94], fileType: bytes[s + 95],
        width: dv.getUint16(96, true), height: dv.getUint16(98, true),
        flags: bytes[s + 105],
        comments: bytes[s + 104],
        fontName: String.fromCharCode(...bytes.slice(s + 106, s + 128)).replace(/[\u0000 ]+$/, ''),
    };
}

/** Parses ANSI art (CP437 bytes with escape codes) into a Doc. */
function docFromANS(bytes) {
    const sauce = readSauce(bytes);
    let width = (sauce && sauce.dataType === 1 && sauce.width > 0) ? sauce.width : 80;
    let end = bytes.length;
    const eof = bytes.indexOf(0x1a);
    if (eof >= 0) end = eof;

    const cells = new Map(); // key y*width+x -> [ch, fg, bg]
    let x = 0, y = 0, maxY = 0;
    let fg = 7, bg = 0, bold = false, blink = false, savedX = 0, savedY = 0;
    const put = c => {
        if (x >= width) { x = 0; y++; }
        cells.set(y * width + x, [c, fg + (bold ? 8 : 0), bg + (blink ? 8 : 0)]);
        if (y > maxY) maxY = y;
        x++;
    };
    for (let i = 0; i < end; i++) {
        const b = bytes[i];
        if (b === 0x1b && bytes[i + 1] === 0x5b) { // ESC [
            let j = i + 2, params = '';
            while (j < end && ((bytes[j] >= 0x30 && bytes[j] <= 0x3f))) params += String.fromCharCode(bytes[j++]);
            const cmd = String.fromCharCode(bytes[j]);
            const p = params.replace(/^\?/, '').split(';').map(v => (v === '' ? NaN : parseInt(v, 10)));
            const n = isNaN(p[0]) ? 1 : p[0];
            switch (cmd) {
                case 'm':
                    for (const v of (params === '' ? [0] : p)) {
                        if (isNaN(v) || v === 0) { fg = 7; bg = 0; bold = false; blink = false; }
                        else if (v === 1) bold = true;
                        else if (v === 5 || v === 6) blink = true;
                        else if (v === 22) bold = false;
                        else if (v === 25) blink = false;
                        else if (v >= 30 && v <= 37) fg = ANSI_TO_VGA[v - 30];
                        else if (v === 39) fg = 7;
                        else if (v >= 40 && v <= 47) bg = ANSI_TO_VGA[v - 40];
                        else if (v === 49) bg = 0;
                        else if (v >= 90 && v <= 97) { fg = ANSI_TO_VGA[v - 90]; bold = true; }
                        else if (v >= 100 && v <= 107) { bg = ANSI_TO_VGA[v - 100]; blink = true; }
                    }
                    break;
                case 'A': y = Math.max(0, y - n); break;
                case 'B': y += n; break;
                case 'C': x = Math.min(width - 1, x + n); break;
                case 'D': x = Math.max(0, x - n); break;
                case 'H': case 'f':
                    y = (isNaN(p[0]) ? 1 : p[0]) - 1;
                    x = (isNaN(p[1]) ? 1 : p[1]) - 1;
                    break;
                case 'J': if (n === 2) { cells.clear(); x = 0; y = 0; maxY = 0; } break;
                case 's': savedX = x; savedY = y; break;
                case 'u': x = savedX; y = savedY; break;
                default: break; // K, h, l and others: ignored
            }
            i = j;
            continue;
        }
        if (b === 0x0d) { x = 0; continue; }
        if (b === 0x0a) { y++; if (y > maxY) maxY = y; continue; }
        if (b === 0x09) { x = Math.min(width - 1, (x + 8) & ~7); continue; }
        put(b);
    }
    // A trailing newline should not add an empty row.
    let height = maxY + 1;
    while (height > 1) {
        let used = false;
        for (let cx = 0; cx < width; cx++) if (cells.has((height - 1) * width + cx)) { used = true; break; }
        if (used) break;
        height--;
    }
    if (sauce && sauce.dataType === 1 && sauce.height > 0) height = Math.max(height, sauce.height);
    const doc = new Doc(width, height);
    for (const [k, [c, f, bk]] of cells) {
        const cx = k % width, cy = (k - cx) / width;
        if (cy < height) doc.set(cx, cy, c, f, bk);
    }
    if (sauce) {
        doc.meta.title = sauce.title; doc.meta.author = sauce.author; doc.meta.group = sauce.group;
        const font = fontFromSauce(sauce.fontName);
        if (font && fontInfo(font)) doc.meta.font = font;
        // Amiga text is ISO-8859-1, so the SAUCE strings are too.
        if (charsetName(doc.meta.font) === 'latin1') {
            const str = (o, n) => Array.from(bytes.slice(bytes.length - 128 + o, bytes.length - 128 + o + n)).map(b => b ? String.fromCharCode(b) : '').join('').replace(/ +$/, '');
            doc.meta.title = str(7, 35); doc.meta.author = str(42, 20); doc.meta.group = str(62, 20);
        }
    }
    return doc;
}

// ---------------------------------------------------------------- .txt (UTF-8)

function docToTXT(doc) {
    const lines = [];
    for (let y = 0; y < doc.h; y++) {
        let s = '';
        for (let x = 0; x < doc.w; x++) s += plainChar(doc.meta.font, doc.ch[doc.idx(x, y)]);
        lines.push(s.replace(/ +$/, ''));
    }
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines.join('\n') + '\n';
}

// A .txt file may be UTF-8 (pasted Unicode art) or raw DOS/Amiga bytes with a SAUCE record.
function docFromTextBytes(bytes) {
    if (!readSauce(bytes)) {
        let str = null;
        try { str = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) { /* not UTF-8 */ }
        // Short runs of DOS bytes can happen to be valid UTF-8: only trust it if every character is drawable.
        if (str !== null && [...str].every(c => c.charCodeAt(0) < 128 || UNI_TO_CP437.has(c))) return docFromTXT(str);
    }
    return docFromANS(bytes);
}

function docFromTXT(str, font = DEFAULT_FONT) {
    const lines = str.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
    const w = Math.max(80, ...lines.map(l => Array.from(l).length));
    const doc = new Doc(Math.min(w, 1000), Math.max(1, lines.length));
    doc.meta.font = font;
    lines.forEach((l, y) => Array.from(l).forEach((c, x) => doc.set(x, y, charToCode(c, 63, font), null, null)));
    return doc;
}

// ---------------------------------------------------------------- .html

function escapeHTML(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** The <pre> block: colour runs as <span class="fN bN">. Pair with htmlStyles(). */
function docToPre(doc) {
    const def = docDefaults(doc.meta.font), amiga = fontGroup(doc.meta.font) === 'Amiga';
    const table = charTable(doc.meta.font).map(c => {
        if (c === '\u0000' || (c === '\u00a0' && !amiga)) return ' ';   // some Amiga fonts draw a block here
        return c === '\u00ad' ? '\ue0ad' : c;   // browsers hide a soft hyphen, so the webfonts have its glyph here too
    });
    let out = '<pre class="bitpainter">';
    for (let y = 0; y < doc.h; y++) {
        let x = 0;
        while (x < doc.w) {
            const i = doc.idx(x, y);
            const f = doc.fg[i], b = doc.bg[i];
            let run = '';
            while (x < doc.w && doc.fg[doc.idx(x, y)] === f && doc.bg[doc.idx(x, y)] === b) {
                run += table[doc.ch[doc.idx(x, y)]];
                x++;
            }
            const cls = [];
            if (f !== def.fg) cls.push('f' + f.toString(16));
            if (b !== def.bg) cls.push('b' + b.toString(16));
            out += cls.length ? `<span class="${cls.join(' ')}">${escapeHTML(run)}</span>` : escapeHTML(run);
        }
        if (y < doc.h - 1) out += '\n';
    }
    return out + '</pre>';
}

/** CSS size of the art's text: one CSS px per font pixel, doubled for 8x8 fonts so they stay readable. */
const htmlPx = font => { const h = (fontInfo(font) || { h: 16 }).h; return h < 12 ? h * 2 : h; };

function htmlStyles(fontUrl, palette = PALETTE, font = DEFAULT_FONT) {
    const def = docDefaults(font), base = htmlPx(font);
    const family = 'Bitpainter ' + font.replace(/[^\w +-]/g, '');
    let css = `@font-face { font-family: "${family}"; src: url("${fontUrl}") format("woff2"); }\n`;
    css += `.bitpainter { font-family: "${family}", monospace; font-size: ${base}px; line-height: ${base}px;` +
        ` color: ${palette[def.fg]}; background: ${palette[def.bg]}; display: inline-block; margin: 0;` +
        ` direction: ltr; unicode-bidi: bidi-override; font-variant-ligatures: none; -webkit-font-smoothing: none; font-smooth: never; }\n`;
    // On scaled displays (Windows 125%/150%, most phones), 16 CSS px is not a whole number of
    // screen pixels per font pixel, which blurs or moires the glyphs. Scale up to the next whole number.
    // Rounded up, never down: browsers cut sizes down to 1/64 px, and a row a hair short leaves seams.
    for (const d of [1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5, 4]) {
        const k = Math.ceil(d);
        const px = Math.ceil(base * k / d * 1e4) / 1e4;
        css += `@media (resolution: ${d}dppx) { .bitpainter { font-size: ${px}px; line-height: ${px}px; } }\n`;
    }
    palette.forEach((c, i) => {
        css += `.bitpainter .f${i.toString(16)} { color: ${c}; } .bitpainter .b${i.toString(16)} { background: ${c}; }\n`;
    });
    return css;
}

/** A complete standalone page. fontUrl may be a data: URL to keep it to one file. */
function docToHTML(doc, fontUrl) {
    const m = doc.meta;
    const credit = [m.title, m.author && `by ${m.author}`, m.group && `/ ${m.group}`].filter(Boolean).join(' ');
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHTML(m.title || 'bitpainter art')}</title>
<!-- ${escapeHTML(credit || 'untitled')} - made with bitpainter -->
<style>
body { background: ${(m.palette || PALETTE)[docDefaults(m.font).bg]}; margin: 0; padding: 16px; }
${htmlStyles(fontUrl, m.palette || PALETTE, m.font)}</style>
</head>
<body>
${docToPre(doc)}
<script>
// Keep the pixel font crisp at any display scaling or browser zoom: make each font pixel a
// whole number of screen pixels, and put each art block exactly on the screen-pixel grid.
// The nudge onto the grid is left/top, not a transform: a transform moves the already-rounded
// row backgrounds by part of a pixel, which blurs their edges into faint lines between rows.
// The 0.0001 keeps a row from rounding to just under a whole number of screen pixels, which adds
// up over tall art until rows overlap or part.
// Re-runs when the scaling changes (browser zoom, or dragging the window to another monitor).
function bpSnap() {
    const d = window.devicePixelRatio || 1, px = ${htmlPx(m.font)} * Math.max(1, Math.ceil(d - 0.001)) / d + 0.0001;
    document.querySelectorAll('.bitpainter').forEach(el => {
        el.style.fontSize = el.style.lineHeight = px + 'px';
        el.style.position = 'relative';
        el.style.left = el.style.top = '0px';
        const r = el.getBoundingClientRect();
        el.style.left = (Math.round(r.left * d) - r.left * d) / d + 'px';
        el.style.top = (Math.round(r.top * d) - r.top * d) / d + 'px';
    });
    matchMedia('(resolution: ' + d + 'dppx)').addEventListener('change', bpSnap, { once: true });
}
bpSnap(); addEventListener('resize', bpSnap); document.fonts && document.fonts.ready.then(bpSnap);
</script>
</body>
</html>
`;
}

if (typeof module !== 'undefined') {
    module.exports = { Doc, PALETTE, fontInfo, charTable, uniMap, plainChar, fontFromSauce, docDefaults, machineColors, fontGroup, docToJSON, docFromJSON, docToANS, docFromANS, readSauce, docToTXT, docFromTXT, docFromTextBytes, docToPre, docToHTML, htmlStyles };
}
