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

/** The random palette die. At rest it is a hand-placed picture, so its pips stay even; while it tumbles,
 *  every frame is a real cube turned in space and drawn at the same coarse pixels. */
const BP_DIE = (() => {
    const N = 26, HALF = 7;                            // canvas and half a cube edge, in art pixels
    const TOP = '#c8ffc8', LEFT = '#33ff33', RIGHT = '#0fa30f', PIP = '#000000';
    const SPIN_MS = 750, FRAME_MS = 40, TURNS = 2;

    // pips of the resting die: x, y on the top face; column, row on a side face
    const TOP_PIPS = {
        1: [[9, 4]], 2: [[4, 4], [14, 4]], 3: [[4, 4], [9, 4], [14, 4]], 4: [[9, 1], [4, 4], [14, 4], [9, 7]],
        5: [[9, 1], [4, 4], [9, 4], [14, 4], [9, 7]], 6: [[4, 4], [6, 2], [9, 1], [9, 7], [12, 6], [14, 4]] };
    const SIDE_PIPS = {
        1: [[2, 5]], 2: [[3, 2], [1, 8]], 3: [[3, 2], [2, 5], [1, 8]], 4: [[1, 2], [3, 2], [1, 8], [3, 8]],
        5: [[1, 2], [3, 2], [2, 5], [1, 8], [3, 8]], 6: [[1, 2], [1, 5], [1, 8], [3, 2], [3, 5], [3, 8]] };
    // pips of the tumbling die, on a face that runs from -1 to 1 both ways
    const FACE_PIPS = {
        1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
        5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };

    const mul = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
    function rotation([x, y, z], t) {
        const l = Math.hypot(x, y, z), c = Math.cos(t), s = Math.sin(t), k = 1 - c;
        x /= l; y /= l; z /= l;
        return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s],
                [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
                [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
    }
    // x runs right, y down, z toward you: the corner view, with the -y face on top, -x left and +z right
    const REST = mul(rotation([1, 0, 0], -Math.atan(Math.SQRT1_2)), rotation([0, 1, 0], Math.PI / 4));

    let canvas = null, zoom = 1, timer = 0, faces = withRight(5, 3);

    /** The third face follows from the other two: opposite sides add up to 7, and 1, 2, 3 run counterclockwise. */
    function withRight(top, left) {
        const i = Math.min(top, 7 - top) - 1, j = Math.min(left, 7 - left) - 1, k = 3 - i - j;
        const positive = (top < 4) === (left < 4) === ((j - i + 3) % 3 === 1);
        return { top, left, right: positive ? k + 1 : 6 - k };
    }
    function paint(draw) {
        const d = window.devicePixelRatio || 1, s = Math.max(1, Math.round(d * zoom));   // one pixel of the zoomed UI font
        if (canvas.width !== N * s) canvas.width = canvas.height = N * s;
        canvas.style.width = canvas.style.height = (N * s / d / zoom) + 'px';
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        draw((x, y, colour, w = 1, h = 1) => { ctx.fillStyle = colour; ctx.fillRect(x * s, y * s, w * s, h * s); });
    }
    function drawResting() {
        paint(px => {
            const ox = 3, oy = 2;
            [2, 4, 6, 8, 10, 10, 8, 6, 4, 2].forEach((h, y) => px(ox + 10 - h, oy + y, TOP, h * 2));
            for (let x = 0; x < 10; x++) {
                px(ox + x, oy + 6 + (x >> 1), LEFT, 1, 12);
                px(ox + 19 - x, oy + 6 + (x >> 1), RIGHT, 1, 12);
            }
            for (const [x, y] of TOP_PIPS[faces.top]) px(ox + x, oy + y, PIP, 2, 2);
            for (const [c, r] of SIDE_PIPS[faces.left]) px(ox + c * 2, oy + 6 + c + r, PIP, 2, 2);
            for (const [c, r] of SIDE_PIPS[faces.right]) px(ox + 18 - c * 2, oy + 6 + c + r, PIP, 2, 2);
        });
    }
    function drawTurned(R) {
        const plus = [7 - faces.left, 7 - faces.top, faces.right];   // the values on the +x, +y and +z faces
        paint(px => {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
                const sx = x - (N - 1) / 2, sy = y - (N - 1) / 2;
                for (let a = 0; a < 3; a++) {          // which of the three faces turned to you covers this pixel?
                    if (Math.abs(R[2][a]) < 1e-6) continue;
                    const side = R[2][a] > 0 ? 1 : -1, nx = R[0][a] * side, ny = R[1][a] * side, nz = R[2][a] * side;
                    const z = (HALF - sx * nx - sy * ny) / nz;
                    const at = j => (sx * R[0][j] + sy * R[1][j] + z * R[2][j]) / HALF;
                    const u = at((a + 1) % 3), v = at((a + 2) % 3);
                    if (Math.abs(u) > 1.001 || Math.abs(v) > 1.001) continue;
                    const value = side > 0 ? plus[a] : 7 - plus[a];
                    const pip = FACE_PIPS[value].some(([i, j]) => Math.max(Math.abs(u - i * 0.55), Math.abs(v - j * 0.55)) < 0.22);
                    const light = nz * 0.35 - ny * 0.8 - nx * 0.45;   // from the top left
                    px(x, y, pip ? PIP : light > 0.55 ? TOP : light > 0.1 ? LEFT : RIGHT);
                    break;
                }
            }
        });
    }
    /** Rolls new numbers. spin: tumble there, or just show them. */
    function roll(spin = true) {
        const pick = list => list[Math.floor(Math.random() * list.length)], all = [1, 2, 3, 4, 5, 6];
        const top = pick(all.filter(v => v !== faces.top));
        faces = withRight(top, pick(all.filter(v => v !== top && v !== 7 - top)));
        clearInterval(timer);
        if (!spin) return drawResting();
        const axis = [1, Math.random() - 0.5, Math.random() - 0.5], way = Math.random() < 0.5 ? -1 : 1, t0 = performance.now();
        const frame = () => {
            const t = (performance.now() - t0) / SPIN_MS;
            if (t >= 1) { clearInterval(timer); timer = 0; return drawResting(); }
            drawTurned(mul(rotation(axis, way * TURNS * 2 * Math.PI * (1 - t) ** 2), REST));   // fast at first, then it settles
        };
        timer = setInterval(frame, FRAME_MS);
        frame();
    }
    /** Puts the die on its canvas, or redraws it at a new scaling. */
    function attach(c, uiZoom) {
        canvas = c; zoom = uiZoom;
        if (!timer) drawResting();
    }
    return { attach, roll };
})();
