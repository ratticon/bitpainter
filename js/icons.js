// bitpainter - icons.js
// Toolbar "build tiles": original 16x16 pixel pictograms in phosphor green with amber accents,
// a 3x5 pixel-font label and the hotkey. Drawn on canvases at a whole number of screen pixels
// per art pixel, so they stay sharp at any display scaling.
'use strict';

// # = green, + = amber accent, o = bright highlight, d = dim green shading,
// f = the current foreground colour (brush, text, half, line, rect, spray, fill), . = empty
const BP_ICONS = {
    brush: [ // flat paintbrush: handle with a hanging hole, metal ferrule, bristles (f = the current foreground colour) and a stroke of paint
        '......++++......',
        '......+..+......',
        '......++++......',
        '......++++......',
        '......++++......',
        '...##########...',
        '...#oooooooo#...',
        '...##########...',
        '...#ffffffff#...',
        '...#ffffffff#...',
        '...#ffffffff#...',
        '...#ffffffff#...',
        '...ffffffffff...',
        '...f.f.f.f.f....',
        '.f.f.f.f.f.f....',
        'ffffffffffff....'],
    undo: [ // arched arrow back; the head is centred on the 2px shaft
        '................',
        '................',
        '......####......',
        '....########....',
        '...###....###...',
        '..###......###..',
        '..##........##..',
        '..##........##..',
        '++++++......##..',
        '.++++.......##..',
        '..++........##..',
        '............##..',
        '............##..',
        '................',
        '................',
        '................'],
    redo: [ // arched arrow forward (mirror of undo)
        '................',
        '................',
        '......####......',
        '....########....',
        '...###....###...',
        '..###......###..',
        '..##........##..',
        '..##........##..',
        '..##......++++++',
        '..##.......++++.',
        '..##........++..',
        '..##............',
        '..##............',
        '................',
        '................',
        '................'],
    half: [ // a cell split exactly in half: empty top, solid bottom
        '................',
        '.##############.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '................'],
    text: [ // the letter takes the current foreground colour, like the brush bristles
        '................',
        '......ffff......',
        '.....ff..ff.....',
        '....ff....ff....',
        '....ff....ff....',
        '....ff....ff....',
        '....ffffffff....',
        '....ff....ff....',
        '....ff....ff....',
        '....ff....ff....',
        '....ff....ff....',
        '................',
        '...++++++++++...',
        '................',
        '................',
        '................'],
    line: [
        '................',
        '.++.............',
        '.++f............',
        '...ff...........',
        '....ff..........',
        '.....ff.........',
        '......ff........',
        '.......ff.......',
        '........ff......',
        '.........ff.....',
        '..........ff....',
        '...........ff...',
        '............f++.',
        '.............++.',
        '................',
        '................'],
    rect: [
        '................',
        '.++ffffffffff++.',
        '.++..........++.',
        '.f............f.',
        '.f............f.',
        '.f............f.',
        '.f............f.',
        '.f............f.',
        '.f............f.',
        '.f............f.',
        '.f............f.',
        '.f............f.',
        '.++..........++.',
        '.++ffffffffff++.',
        '................',
        '................'],
    rectFilled: [ // shown while the rect tool's "filled" option is on
        '................',
        '.++ffffffffff++.',
        '.++ffffffffff++.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.ffffffffffffff.',
        '.++ffffffffff++.',
        '.++ffffffffff++.',
        '................',
        '................'],
    spray: [ // spraycan, centred, with a wide puff of paint to the left
        'f..f.f..........',
        '.f.f..f.........',
        'f.f.ff.o##......',
        '.f.f..f.##......',
        'f..f.f.####.....',
        '.....######.....',
        '.....#....#.....',
        '.....#.oo.#.....',
        '.....#.oo.#.....',
        '.....#.oo.#.....',
        '.....#.oo.#.....',
        '.....#....#.....',
        '.....#....#.....',
        '.....#....#.....',
        '.....######.....',
        '................'],
    fill: [ // a tipped paint bucket pouring
        '.....##.........',
        '....#..#........',
        '...#....#.......',
        '..#......#......',
        '.#........#.....',
        '#ffffffffff#....',
        '.#ffffffff#f....',
        '..#ffffff#.f....',
        '...#ffff#..ff...',
        '....#ff#...ff...',
        '.....##...ffff..',
        '..........ffff..',
        '...........ff...',
        '................',
        '................',
        '................'],
    pick: [ // eyedropper: rubber bulb, collar, glass tube with paint, a drop at the tip
        '...........###..',
        '..........#####.',
        '..........#####.',
        '.........######.',
        '........######..',
        '.......o#####...',
        '......o.o##.....',
        '.....#.+o.......',
        '....#.+#........',
        '...#.+#.........',
        '..#.+#..........',
        '..#+#...........',
        '..##............',
        '.#..............',
        '................',
        '.+..............'],
};

// Pictures drawn centred on the 16x16 grid on purpose (not centred by their pixels).
const BP_ICON_FIXED = { spray: true };

const BP_ICON_LABELS = { undo: 'UNDO', redo: 'REDO', brush: 'BRUSH', half: 'HALF', text: 'TEXT', line: 'LINE', rect: 'RECT', rectFilled: 'RECT', spray: 'SPRAY', fill: 'FILL', pick: 'PICK' };

// 3x5 pixel font for the labels: whole pixels only, so there is nothing to blur.
const BP_MINI_FONT = {
    '0': '####.##.##.####',
    '1': '.#.##..#..#.###',
    '2': '###..#####..###',
    '3': '###..####..####',
    '4': '#.##.####..#..#',
    '5': '####..###..####',
    '6': '####..####.####',
    '7': '###..#..#..#..#',
    '8': '####.#####.####',
    '9': '####.####..####',
    D: '##.#.##.##.###.',
    O: '.#.#.##.##.#.#.',
    A: '.#.#.#####.##.#',
    B: '##.#.###.#.###.',
    C: '.###..#..#...##',
    E: '####..##.#..###',
    F: '####..##.#..#..',
    H: '#.##.#####.##.#',
    I: '###.#..#..#.###',
    K: '#.##.###.#.##.#',
    L: '#..#..#..#..###',
    N: '##.#.##.##.##.#',
    P: '##.#.###.#..#..',
    R: '##.#.###.#.##.#',
    S: '.###...#...###.',
    T: '###.#..#..#..#.',
    U: '#.##.##.##.####',
    X: '#.##.#.#.#.##.#',
    Y: '#.##.#.#..#..#.',
};

const TILE_W = 30, TILE_H = 32;
const SCREEN_H = 23;   // rows 1..23 hold the picture, then the label strip
const TILE_COLOURS = {
    green: '#33ff33', dim: '#0b5a0b', amber: '#ffb000', bright: '#c8ffc8',
    screen: '#000000', screenOn: '#062906',
};

/** Draws one tool tile on a canvas: 24x26 art pixels, each a whole number of screen pixels. */
function drawToolTile(canvas, tool, key, active, fgColour = '#33ff33') {
    const d = window.devicePixelRatio || 1;
    const s = Math.max(1, Math.round(2 * d));          // screen pixels per art pixel
    canvas.width = TILE_W * s; canvas.height = TILE_H * s;
    canvas.style.width = (TILE_W * s / d) + 'px';
    canvas.style.height = (TILE_H * s / d) + 'px';
    const ctx = canvas.getContext('2d'), C = TILE_COLOURS;
    const px = (x, y, w = 1, h = 1) => ctx.fillRect(x * s, y * s, w * s, h * s);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // frame: thin outline with bright corner brackets
    ctx.fillStyle = active ? C.green : C.dim;
    px(0, 0, TILE_W, 1); px(0, TILE_H - 1, TILE_W, 1); px(0, 0, 1, TILE_H); px(TILE_W - 1, 0, 1, TILE_H);
    ctx.fillStyle = C.green;
    for (const [x, y, dx, dy] of [[0, 0, 1, 1], [TILE_W - 1, 0, -1, 1], [0, TILE_H - 1, 1, -1], [TILE_W - 1, TILE_H - 1, -1, -1]]) {
        px(Math.min(x, x + dx * 2), y, 3, 1); px(x, Math.min(y, y + dy * 2), 1, 3);
    }
    // screen with faint scanlines
    ctx.fillStyle = active ? C.screenOn : C.screen; px(1, 1, TILE_W - 2, SCREEN_H);
    ctx.fillStyle = 'rgba(51, 255, 51, 0.08)';
    for (let y = 2; y <= SCREEN_H; y += 2) px(1, y, TILE_W - 2, 1);
    // picture
    const { ox, oy } = iconOffset(tool);
    const rows = BP_ICONS[tool] || [];
    // a dark foreground colour would vanish on the black screen: ring its pixels with green
    if (isDarkColour(fgColour)) {
        ctx.fillStyle = tintColour(fgColour, 0.5);   // a lighter tint of the same hue (grey for black)
        const at = (x, y) => (rows[y] || '')[x];
        for (let y = -1; y <= rows.length; y++) for (let x = -1; x <= 16; x++) {
            const c = at(x, y);
            if (c && c !== '.') continue;
            if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === 'f')) px(ox + x, oy + y, 1, 1);
        }
    }
    rows.forEach((row, y) => [...row].forEach((c, x) => {
        if (c === '.') return;
        ctx.fillStyle = c === '+' ? C.amber : c === 'o' ? C.bright : c === 'd' ? C.dim : c === 'f' ? fgColour : (active ? '#ffffff' : C.green);
        px(ox + x, oy + y, 1, 1);
    }));
    // hotkey badge, top right
    if (key) {
        ctx.fillStyle = active ? C.green : C.dim; px(TILE_W - 6, 1, 5, 7);
        ctx.fillStyle = active ? '#000' : C.green; miniText(px, ctx, key, TILE_W - 5, 2);
    }
    // label strip
    ctx.fillStyle = active ? C.green : C.dim; px(1, SCREEN_H + 1, TILE_W - 2, 7);
    ctx.fillStyle = active ? '#000' : C.green;
    const label = BP_ICON_LABELS[tool] || tool.toUpperCase();
    miniText(px, ctx, label, Math.floor((TILE_W - (label.length * 4 - 1)) / 2), SCREEN_H + 2);
}

/** Centres a picture's visible pixels on the tile's screen, nudged left if it would run under the hotkey badge. */
function iconOffset(tool) {
    const rows = BP_ICONS[tool] || [];
    if (BP_ICON_FIXED[tool]) return { ox: (TILE_W - 16) / 2, oy: 1 + Math.floor((SCREEN_H - 16) / 2) };
    let x0 = 16, x1 = -1, y0 = 16, y1 = -1;
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
    if (x1 < 0) return { ox: 2, oy: 1 };
    let ox = Math.round((TILE_W - (x1 - x0 + 1)) / 2) - x0;
    const oy = 1 + Math.round((SCREEN_H - (y1 - y0 + 1)) / 2) - y0;
    const badgeLeft = TILE_W - 7;   // keep a 1px gap from the badge (rows 1-7)
    const hitsBadge = () => rows.some((r, y) => oy + y <= 8 && [...r].some((c, x) => c !== '.' && ox + x >= badgeLeft));
    while (ox > 1 && hitsBadge()) ox--;
    return { ox, oy };
}

/** Mixes a colour toward white by t (0..1). */
function tintColour(hex, t) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    if (!m) return '#808080';
    return '#' + m.slice(1).map(h => { const v = parseInt(h, 16); return Math.round(v + (255 - v) * t).toString(16).padStart(2, '0'); }).join('');
}

/** True for colours too dark to see on the tile's black screen. */
function isDarkColour(hex) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    if (!m) return false;
    const [r, g, b] = m.slice(1).map(h => parseInt(h, 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.22;
}

function miniText(px, ctx, str, x, y) {
    [...str].forEach((ch, i) => {
        const g = BP_MINI_FONT[ch];
        if (!g) return;
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '#') px(x + i * 4 + c, y + r, 1, 1);
    });
}

// Floppy disk for the save button: '#' is drawn in the button's text colour.
const BP_FLOPPY = [
    '#########..',
    '#..###.#.#.',
    '#..###.#..#',
    '#..#####..#',
    '#.........#',
    '#.#######.#',
    '#.#.....#.#',
    '#.#######.#',
    '#.#.....#.#',
    '#.#######.#',
    '###########'];

/** Draws a small pixel icon on a canvas at one font pixel per art pixel (the header is zoomed by uiZoom). */
function drawPixelIcon(canvas, rows, colour, uiZoom = 1) {
    const d = window.devicePixelRatio || 1;
    const s = Math.max(1, Math.round(d * uiZoom));     // the same size as one pixel of the zoomed UI font
    const w = rows[0].length, h = rows.length;
    canvas.width = w * s; canvas.height = h * s;
    canvas.style.width = (w * s / d / uiZoom) + 'px';
    canvas.style.height = (h * s / d / uiZoom) + 'px';
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colour;
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') ctx.fillRect(x * s, y * s, s, s); }));
}

/** Header sound button: a speaker with sound waves, or crossed out when muted. */
const BP_SPEAKER = [
    '....#.......',
    '...##....#..',
    '..#.#..#..#.',
    '###.#...#.#.',
    '#...#.#.#..#',
    '#...#.#.#..#',
    '#...#.#.#..#',
    '###.#...#.#.',
    '..#.#..#..#.',
    '...##....#..',
    '....#.......'];
const BP_SPEAKER_MUTED = [
    '....#.......',
    '...##.......',
    '..#.#.......',
    '###.#.#...#.',
    '#...#..#.#..',
    '#...#...#...',
    '#...#..#.#..',
    '###.#.#...#.',
    '..#.#.......',
    '...##.......',
    '....#.......'];
