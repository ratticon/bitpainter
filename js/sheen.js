// The light show on the bitpainter title: a sheen and a sparkle, 80s style, while the announcer calls
// the name. Twelve effects in flat colors on the title's own pixel grid. Which one plays is shuffled:
// all of them come by before one returns.
// To see one: in the browser console set BP_FORCE_SHEEN = 'Decrypt' (or another name below), then click the title.
'use strict';

/** The effects for a word. bits: its rows as strings, '#' for ink. noise: glyphs (rows of 8 wide) to scramble with.
 *  frame(name, ms, seed) gives the pixels to lay over the plain black word at that moment, as a Map of
 *  'x,y' -> color, or null when the effect is over. They reach at most MX, MY pixels outside the word. */
function titleSheen(bits, noise) {
    const W = bits[0].length, H = bits.length, MX = 12, MY = 7;
    const ink = (x, y) => y >= 0 && y < H && x >= 0 && x < W && bits[y][x] === '#';
    const near = (x, y) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (ink(x + i, y + j)) return true; return false; };
    const each = (f, mx = 1, my = 1) => { for (let y = -my; y < H + my; y++) for (let x = -mx; x < W + mx; x++) f(x, y); };
    const inWord = (x, y) => x >= -MX && x < W + MX && y >= -MY && y < H + MY;
    // how far a pixel is behind (+) or ahead (-) of a leaning edge that crosses the word from t = 0 to 1
    const behind = (x, y, t, pad = 4) => Math.round(-pad + t * (W + H + 2 * pad)) - (x + y);
    const part = (ms, from, len) => (ms - from) / len;

    // A four-pointed glint: opens, holds a blink, closes. size = length of its arms.
    function star(px, cx, cy, t, size, { ray = '#fff', tip = '#fff', edge = '#000' } = {}) {
        if (t < 0 || t >= 1) return;
        const r = Math.round(size * [0.2, 0.55, 1, 1, 0.75, 0.45, 0.2][Math.floor(t * 7)]), on = [];
        for (let i = -r; i <= r; i++) { on.push([i, 0, Math.abs(i) > r * 0.6 ? tip : ray]); if (i) on.push([0, i, Math.abs(i) > r * 0.6 ? tip : ray]); }
        if (r >= 4) for (const i of [-1, 1]) for (const j of [-1, 1]) on.push([i, j, ray]);
        const set = (x, y, c) => { if (inWord(x, y)) px.set(x + ',' + y, c); };
        if (edge) for (const [x, y] of on) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(cx + x + i, cy + y + j, edge);
        for (const [x, y, c] of on) set(cx + x, cy + y, c);
    }
    // White across the letters, r pixels to each side of its middle. The black rim keeps them readable on the green.
    function streak(px, t, r, x0 = -1, x1 = W) {
        each((x, y) => {
            if (x < x0 || x > x1) return;
            const d = Math.abs(behind(x, y, t, 6));
            if (ink(x, y)) { if (d <= r) px.set(x + ',' + y, d < r ? '#fff' : '#a8ffa8'); } else if (d <= r && near(x, y)) px.set(x + ',' + y, '#000');
        });
    }
    const HOT = ['#fff', '#fff', '#fff', '#ffffa8', '#ffffa8', '#ffee50', '#ffee50', '#ffd000', '#ffd000', '#ffd000', '#ffa800', '#ffa800', '#ffa800', '#f07800', '#f07800', '#f07800', '#c84800', '#c84800', '#c84800', '#902000', '#902000', '#902000', '#501000', '#501000'];
    // Letters that cool down behind a streak, through the colors of the ramp.
    function cool(px, t, colors, step = 2.6) {
        const head = Math.round(-4 + t * (W + H + 4 + colors.length * step));
        each((x, y) => {
            const h = Math.floor((head - x - y) / step);
            if (near(x, y) && h >= 0 && h < colors.length) px.set(x + ',' + y, ink(x, y) ? colors[h] : '#000');
        });
    }
    const steps = (...list) => list.flatMap(([color, n]) => Array(n).fill(color));
    const METALS = [
        steps(['#fff', 3], ['#d0ffff', 2], ['#80f0ff', 3], ['#30c0ff', 4], ['#2080f0', 4], ['#1848c0', 4], ['#102070', 3]),   // ice
        steps(['#fff', 3], ['#ffd8c8', 2], ['#ff9080', 3], ['#ff4040', 4], ['#e01020', 4], ['#a00018', 4], ['#580010', 3]),   // blood
        steps(['#fff', 3], ['#fff4c8', 2], ['#ffe070', 3], ['#f0b830', 4], ['#c08818', 4], ['#805410', 4], ['#402808', 3]),   // gold
        steps(['#fff', 3], ['#f4f0e0', 2], ['#dcd0b0', 3], ['#b8a888', 4], ['#8c7c60', 4], ['#5c5040', 4], ['#302820', 3]),   // bone
    ];
    const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const letterAt = [], starts = [];   // which letter a column belongs to
    for (let x = 0, n = -1, gap = true; x < W; x++) {
        const empty = !bits.some(r => r[x] === '#');
        if (!empty && gap) { n++; starts.push(x); }
        gap = empty; letterAt.push(empty ? -1 : n);
    }
    const LAST = [W - 2, 4], FIRST = [1, 0];

    const LIST = [
        { name: 'Gleam', len: 900,   // One white streak slides through the black letters, then a star on the last r.
            draw(px, ms) {
                const t = part(ms, 0, 520);
                streak(px, t, 4);
                star(px, ...LAST, part(ms, 480, 420), 6);
            } },
        { name: 'Hot metal', len: 1150,   // The streak leaves the letters glowing. They cool from white through gold and red to black.
            draw(px, ms) {
                const t = part(ms, 0, 950), head = Math.round(-4 + t * (W + H + 74));
                const heat = (x, y) => Math.floor((head - x - y) / 2.6);
                each((x, y) => {
                    const h = heat(x, y);
                    if (!near(x, y) || h < 0 || h >= HOT.length) return;
                    px.set(x + ',' + y, ink(x, y) ? HOT[h] : '#000');
                });
                star(px, ...LAST, part(ms, 560, 420), 6, { tip: '#ffee50' });
            } },
        { name: 'Phosphor', len: 1200,   // The streak flips the title to green on black, like the menus, and a second one flips it back.
            draw(px, ms) {
                const a = part(ms, 0, 420), c = part(ms, 780, 420);
                each((x, y) => {
                    const d = behind(x, y, a, 8), e = behind(x, y, c, 8);
                    if (d < 0 || e >= 0) return;
                    const lit = d < 4 || e >= -4;
                    px.set(x + ',' + y, ink(x, y) ? (lit ? '#fff' : '#04ec04') : '#000');
                }, 4, 4);
                star(px, ...FIRST, part(ms, 330, 380), 6, { tip: '#a8ffa8' });
                star(px, ...LAST, part(ms, 520, 380), 6, { tip: '#a8ffa8' });
            } },
        { name: 'Stardust', len: 1200,   // The streak scatters small twinkles over the whole word, and a big star finishes it.
            draw(px, ms) {
                const t = part(ms, 0, 560);
                streak(px, t, 3);
                [[3, 9, 3], [11, -2, 2], [17, 6, 3], [25, 12, 2], [30, 1, 3], [38, 8, 2], [44, -3, 3], [51, 10, 3], [57, 2, 2], [64, 11, 3]].forEach(([x, y, s], i) =>
                    star(px, Math.round(x * W / 72), y, part(ms, (x * W / 72 + y + 4) / (W + H + 8) * 560 + (i % 3) * 50, 330), s));
                star(px, ...LAST, part(ms, 720, 460), 7);
            } },
        { name: 'Four metals', len: 1150,   // Hot metal, but each click pours a different one: ice, blood, gold, bone.
            draw(px, ms, seed) {
                const m = METALS[seed % 4];
                cool(px, part(ms, 0, 950), m);
                star(px, ...LAST, part(ms, 560, 420), 6, { tip: m[6] });
            } },
        { name: 'Sparks', len: 1300,   // A cutting torch runs along the word and throws sparks that fall and burn out.
            draw(px, ms, seed) {
                const run = 760, at = t => -3 + t / run * (W + 6), hx = at(ms);
                each((x, y) => {
                    const h = Math.floor((hx - x) / 1.3);
                    if (near(x, y) && h >= 0 && h < HOT.length) px.set(x + ',' + y, ink(x, y) ? HOT[h] : '#000');
                });
                const dots = [];
                for (let i = 0; i < 40; i++) {
                    const born = i / 40 * run, age = (ms - born) / 1000, life = 0.25 + rnd(i, seed) * 0.3;
                    if (age < 0 || age > life) continue;
                    const x = Math.round(at(born) - (rnd(i, seed + 1) * 50 - 12) * age), y = Math.round(4 - (14 + rnd(i, seed + 2) * 34) * age + 110 * age * age);
                    if (!near(x, y)) dots.push([x, y, ['#fff', '#ffee50', '#ffa800', '#c84800'][Math.floor(age / life * 4)]]);
                }
                const set = (x, y, c) => { if (inWord(x, y) && !ink(x, y)) px.set(x + ',' + y, c); };
                for (const [x, y] of dots) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + i, y + j, '#000');
                for (const [x, y, c] of dots) set(x, y, c);
                if (ms < run) star(px, Math.round(hx), 4, 0.15 + (Math.floor(ms / 40) % 3) * 0.14, 4, { tip: '#ffee50' });
                star(px, ...LAST, part(ms, run, 420), 6, { tip: '#ffee50' });
            } },
        { name: 'Bit. Painterr!', len: 1700,   // Gleam in time with the voice: one streak over "bit" as he says it, a second over "painter", then the star.
            draw(px, ms) {
                const cut = starts[3] - 1;
                if (ms < 520) streak(px, part(ms, 130, 390) * (cut + H + 6) / (W + H), 3, -1, cut);
                star(px, starts[1] + 1, 0, part(ms, 330, 330), 4);
                if (ms > 760) streak(px, (cut + part(ms, 780, 480) * (W - cut + H + 6)) / (W + H + 12), 4, cut);
                star(px, ...LAST, part(ms, 1220, 460), 7);
            } },
        { name: 'Afterglow', len: 1150,   // Phosphor as a comet: a black window slides past, and the letters in it fade from white to dark green like an old monitor.
            draw(px, ms) {
                const glow = steps(['#fff', 4], ['#c8ffc8', 4], ['#60ff60', 6], ['#04ec04', 12], ['#04b404', 9], ['#048004', 8], ['#045004', 7]);
                const head = Math.round(-6 + part(ms, 0, 850) * (W + H + 12 + glow.length));
                each((x, y) => {
                    const d = head - x - y;
                    if (d >= 0 && d < glow.length) px.set(x + ',' + y, ink(x, y) ? glow[d] : '#000');
                }, 4, 4);
                star(px, ...LAST, part(ms, 680, 440), 6, { tip: '#c8ffc8' });
            } },
        { name: 'Night sky', len: 1500,   // Phosphor and Stardust together: the title turns green on black, with stars twinkling in the dark around it.
            draw(px, ms, seed) {
                const a = part(ms, 0, 420), c = part(ms, 1080, 420), open = (x, y) => behind(x, y, a, 8) >= 0 && behind(x, y, c, 8) < 0;
                each((x, y) => {
                    if (!open(x, y)) return;
                    const lit = behind(x, y, a, 8) < 4 || behind(x, y, c, 8) >= -4;
                    px.set(x + ',' + y, ink(x, y) ? (lit ? '#fff' : '#04ec04') : '#000');
                }, 9, 6);
                for (let i = 0; i < 34; i++) {
                    const x = Math.floor(rnd(i, seed) * (W + 18)) - 9, y = Math.floor(rnd(i, seed + 5) * (H + 12)) - 6;
                    if (open(x, y) && !near(x, y)) px.set(x + ',' + y, ['#fff', '#a8ffa8', '#048004', '#a8ffa8'][(Math.floor(ms / 110) + i) % 4]);
                }
                [[-5, 2], [20, -3], [35, 14], [55, -2], [76, 11]].forEach(([x, y], i) => { if (open(x, y)) star(px, x, y, part(ms, 300 + ((i * 3) % 5) * 130, 380), 3, { edge: null }); });
                star(px, ...LAST, part(ms, 700, 420), 6, { tip: '#a8ffa8' });
            } },
        { name: 'Shade', len: 1250,   // Phosphor with soft edges made of dots, like the ░▒▓█ blocks you paint with.
            draw(px, ms) {
                const on = Math.round(-6 + part(ms, 0, 480) * (W + H + 40)), off = Math.round(-6 + part(ms, 720, 480) * (W + H + 40));
                each((x, y) => {
                    const dots = BAYER[((y + 8) % 4) * 4 + (x + 8) % 4] * 1.7, d = on - x - y;
                    if (d < dots || off - x - y >= dots) return;
                    px.set(x + ',' + y, ink(x, y) ? (d < dots + 6 ? '#fff' : '#04ec04') : '#000');
                }, 5, 5);
                star(px, ...LAST, part(ms, 480, 420), 6, { tip: '#a8ffa8' });
            } },
        { name: 'Decrypt', len: 1300,   // The streak scrambles the letters into DOS characters, and they lock back into place one by one.
            draw(px, ms, seed) {
                const a = part(ms, 0, 260), c = part(ms, 940, 340);
                each((x, y) => {
                    if (behind(x, y, a, 8) < 0 || behind(x, y, c, 8) >= 0) return;
                    const n = letterAt[x] ?? -1, since = ms - 300 - n * 52;
                    let on = ink(x, y), color = since < 90 ? '#fff' : '#04ec04';
                    if (n >= 0 && since < 0) {
                        const g = noise[Math.floor(rnd(n + 1, Math.floor(ms / 55) + seed * 31) * noise.length)];
                        on = y >= 0 && y < H && g[y] !== undefined && g[y][x - starts[n]] === '#';
                        color = rnd(n, Math.floor(ms / 55)) < 0.3 ? '#a8ffa8' : '#04b404';
                    }
                    px.set(x + ',' + y, on ? color : '#000');
                }, 4, 4);
                star(px, ...LAST, part(ms, 800, 420), 6, { tip: '#a8ffa8' });
            } },
        { name: 'Wet paint', len: 1500,   // The streak paints every letter its own color. The paint drips, then a second streak wipes it clean.
            draw(px, ms, seed) {
                const COLORS = ['#ff5555', '#ffff55', '#55ffff', '#ffffff', '#ffaa00', '#5588ff'], a = part(ms, 0, 420), c = part(ms, 1080, 400);
                const open = (x, y) => behind(x, y, a) >= 0 && behind(x, y, c) < 0, wet = new Map();
                each((x, y) => { if (ink(x, y) && open(x, y)) wet.set(x + ',' + y, behind(x, y, a) < 4 ? '#fff' : COLORS[(letterAt[x] + seed) % 6]); });
                starts.forEach((x0, n) => {
                    const cols = []; for (let x = x0; letterAt[x] === n; x++) if (ink(x, 9)) cols.push(x);
                    if (n === 3 || !cols.length) return;   // the p has its own tail
                    const x = cols[Math.floor(rnd(n, seed) * cols.length)], long = Math.min(2 + rnd(n, seed + 3) * 6, Math.max(0, (ms - 260 - n * 34) / 75));
                    for (let y = 10; y < 10 + Math.floor(long); y++) if (open(x, y)) wet.set(x + ',' + y, COLORS[(n + seed) % 6]);
                });
                for (const k of wet.keys()) { const [x, y] = k.split(',').map(Number); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inWord(x + i, y + j)) px.set((x + i) + ',' + (y + j), '#000'); }
                for (const [k, v] of wet) px.set(k, v);
                star(px, ...LAST, part(ms, 560, 420), 6);
            } },
    ];
    let bag = [], last = '';
    return {
        W, H, MX, MY,
        names: LIST.map(v => v.name),
        frame(name, ms, seed = 0) {
            const v = LIST.find(e => e.name === name);
            if (!v || ms < 0 || ms >= v.len) return null;
            const px = new Map();
            v.draw(px, ms, seed);
            return px;
        },
        /** The next effect's name. */
        next() {
            const forced = window.BP_FORCE_SHEEN;
            if (LIST.some(v => v.name === forced)) return forced;
            if (!bag.length) {
                bag = LIST.map(v => v.name);
                for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
                if (bag[bag.length - 1] === last) bag.reverse();   // not twice running over a reshuffle
            }
            return last = bag.pop();
        },
    };
}
