// bitpainter - icons.js
// Toolbar "build tiles": original 16x16 pixel pictograms in phosphor green with amber accents,
// a 3x5 pixel-font label and the hotkey. Drawn on canvases at a whole number of screen pixels
// per art pixel, so they stay sharp at any display scaling.
'use strict';

// # = green, + = amber accent, o = bright highlight, d = dim green shading, . = empty
const BP_ICONS = {
    brush: [ // artist's brush: wooden handle (amber), metal ferrule, green bristles coming to a point
        '................',
        '............++..',
        '...........++++.',
        '..........++++..',
        '.........++++...',
        '........o+++....',
        '.......ooo+.....',
        '......ooooo.....',
        '.....#ooooo.....',
        '....##dooo......',
        '...##d###o......',
        '..##d####.......',
        '..#d####........',
        '.#d###..........',
        '.###............',
        '##..............'],
    half: [ // a cell split exactly in half: empty top, solid bottom
        '................',
        '.##############.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.++++++++++++++.',
        '.++++++++++++++.',
        '.++++++++++++++.',
        '.++++++++++++++.',
        '.++++++++++++++.',
        '.++++++++++++++.',
        '.++++++++++++++.',
        '................'],
    text: [
        '................',
        '......####......',
        '.....##..##.....',
        '....##....##....',
        '....##....##....',
        '....##....##....',
        '....########....',
        '....##....##....',
        '....##....##....',
        '....##....##....',
        '....##....##....',
        '................',
        '...++++++++++...',
        '................',
        '................',
        '................'],
    line: [
        '................',
        '.++.............',
        '.++#............',
        '...##...........',
        '....##..........',
        '.....##.........',
        '......##........',
        '.......##.......',
        '........##......',
        '.........##.....',
        '..........##....',
        '...........##...',
        '............#++.',
        '.............++.',
        '................',
        '................'],
    rect: [
        '................',
        '.++##########++.',
        '.++..........++.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.#............#.',
        '.++..........++.',
        '.++##########++.',
        '................',
        '................'],
    spray: [ // spraycan with a puff of paint
        '..+.+...........',
        '+...+.+..##.....',
        '.+.+...######...',
        '..+..+.#.oo.#...',
        '.+..+..######...',
        '.......#....#...',
        '.......#.oo.#...',
        '.......#.oo.#...',
        '.......#.oo.#...',
        '.......#.oo.#...',
        '.......#....#...',
        '.......#....#...',
        '.......######...',
        '................',
        '................',
        '................'],
    fill: [ // a tipped paint bucket pouring
        '.....##.........',
        '....#..#........',
        '...#....#.......',
        '..#......#......',
        '.#........#.....',
        '#++++++++++#....',
        '.#++++++++#+....',
        '..#++++++#.+....',
        '...#++++#..++...',
        '....#++#...++...',
        '.....##...++++..',
        '..........++++..',
        '...........++...',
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

const BP_ICON_LABELS = { brush: 'BRUSH', half: 'HALF', text: 'TEXT', line: 'LINE', rect: 'RECT', spray: 'SPRAY', fill: 'FILL', pick: 'PICK' };

// 3x5 pixel font for the labels: whole pixels only, so there is nothing to blur.
const BP_MINI_FONT = {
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

const TILE_W = 24, TILE_H = 26;
const TILE_COLOURS = {
    green: '#33ff33', dim: '#0b5a0b', amber: '#ffb000', bright: '#c8ffc8',
    screen: '#000000', screenOn: '#062906',
};

/** Draws one tool tile on a canvas: 24x26 art pixels, each a whole number of screen pixels. */
function drawToolTile(canvas, tool, key, active) {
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
    ctx.fillStyle = active ? C.screenOn : C.screen; px(1, 1, TILE_W - 2, 17);
    ctx.fillStyle = 'rgba(51, 255, 51, 0.08)';
    for (let y = 2; y < 18; y += 2) px(1, y, TILE_W - 2, 1);
    // picture
    (BP_ICONS[tool] || []).forEach((row, y) => [...row].forEach((c, x) => {
        if (c === '.') return;
        ctx.fillStyle = c === '+' ? C.amber : c === 'o' ? C.bright : c === 'd' ? C.dim : (active ? '#ffffff' : C.green);
        px(2 + x, 1 + y, 1, 1);
    }));
    // hotkey badge, top right
    ctx.fillStyle = active ? C.green : C.dim; px(TILE_W - 6, 1, 5, 7);
    ctx.fillStyle = active ? '#000' : C.green; miniText(px, ctx, key, TILE_W - 5, 2);
    // label strip
    ctx.fillStyle = active ? C.green : C.dim; px(1, 18, TILE_W - 2, 7);
    ctx.fillStyle = active ? '#000' : C.green;
    const label = BP_ICON_LABELS[tool] || tool.toUpperCase();
    miniText(px, ctx, label, Math.floor((TILE_W - (label.length * 4 - 1)) / 2), 19);
}

function miniText(px, ctx, str, x, y) {
    [...str].forEach((ch, i) => {
        const g = BP_MINI_FONT[ch];
        if (!g) return;
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '#') px(x + i * 4 + c, y + r, 1, 1);
    });
}
