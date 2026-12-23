// The light show on the bitpainter title: a sheen and a sparkle, 80s style, in time with the announcer:
// "bit" lights up as he says "BIT", "painter" as he says "PAINTERR!", and the star lands on the "TERR".
// Eleven effects in flat colors on the title's own pixel grid. Which one plays is shuffled: all of them
// come by before one returns.
// To see one: in the browser console set BP_FORCE_SHEEN = 'Decrypt' (or another name below), then click the title.
'use strict';

/** The effects for a word. bits: its rows as strings, '#' for ink. noise: glyphs (rows of 8 wide) to scramble with.
 *  beats: when the syllables bit, pain and terr start in the recording, in ms.
 *  frame(name, ms, beats, seed) gives the pixels to lay over the plain black word at that moment, as a Map of
 *  'x,y' -> color, or null when the effect is over. They reach at most MX, MY pixels outside the word. */
function titleSheen(bits, noise) {
    const W = bits[0].length, H = bits.length, MX = 12, MY = 7;
    const ink = (x, y) => y >= 0 && y < H && x >= 0 && x < W && bits[y][x] === '#';
    const near = (x, y) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (ink(x + i, y + j)) return true; return false; };
    const each = (f, mx = 1, my = 1) => { for (let y = -my; y < H + my; y++) for (let x = -mx; x < W + mx; x++) f(x, y); };
    const inWord = (x, y) => x >= -MX && x < W + MX && y >= -MY && y < H + MY;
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
    const HOT = ['#fff', '#fff', '#fff', '#ffffa8', '#ffffa8', '#ffee50', '#ffee50', '#ffd000', '#ffd000', '#ffd000', '#ffa800', '#ffa800', '#ffa800', '#f07800', '#f07800', '#f07800', '#c84800', '#c84800', '#c84800', '#902000', '#902000', '#902000', '#501000', '#501000'];
    const steps = (...list) => list.flatMap(([color, n]) => Array(n).fill(color));
    const METALS = [
        steps(['#fff', 3], ['#d0ffff', 2], ['#80f0ff', 3], ['#30c0ff', 4], ['#2080f0', 4], ['#1848c0', 4], ['#102070', 3]),   // ice
        steps(['#fff', 3], ['#ffd8c8', 2], ['#ff9080', 3], ['#ff4040', 4], ['#e01020', 4], ['#a00018', 4], ['#580010', 3]),   // blood
        steps(['#fff', 3], ['#fff4c8', 2], ['#ffe070', 3], ['#f0b830', 4], ['#c08818', 4], ['#805410', 4], ['#402808', 3]),   // gold
        steps(['#fff', 3], ['#f4f0e0', 2], ['#dcd0b0', 3], ['#b8a888', 4], ['#8c7c60', 4], ['#5c5040', 4], ['#302820', 3]),   // bone
    ];
    const GLOW = steps(['#fff', 5], ['#c8ffc8', 4], ['#60ff60', 6], ['#04ec04', 13], ['#04b404', 9], ['#048004', 8], ['#045004', 7]);
    const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const letterAt = [], starts = [];   // which letter a column belongs to
    for (let x = 0, n = -1, gap = true; x < W; x++) {
        const empty = !bits.some(r => r[x] === '#');
        if (!empty && gap) { n++; starts.push(x); }
        gap = empty; letterAt.push(empty ? -1 : n);
    }
    const LAST = [W - 2, 4], CUT = starts[3] - 1;   // CUT: the gap between bit and painter

    // The light crosses the word as a leaning edge, one run for "bit" and one for "painter".
    // reach: how far the run that covers column x has come; speed 1 has it cross the syllables as they are said.
    const inBit = (x, ms, v) => x < CUT || (x === CUT && ms < v.pain);
    const rate = v => (W + H - CUT + 6) / (v.terr - v.pain + 120);
    const reach = (x, ms, v, speed = 1) => Math.round(inBit(x, ms, v) ? -3 + (ms - v.bit) * 0.12 * speed : CUT - 6 + (ms - v.pain) * rate(v) * speed);
    /** How many pixels the edge is past x, y (negative: not there yet). */
    const past = (x, y, ms, v, speed) => reach(x, ms, v, speed) - x - y;
    /** When the edge gets to x, y. */
    const hit = (x, y, v) => (x < CUT ? v.bit + (x + y + 3) / 0.12 : v.pain + (x + y - CUT + 6) / rate(v));
    /** The closing edge, over the whole word once the voice dies down: how far it is past x, y. */
    const closing = (x, y, ms, v) => Math.round(-10 + (ms - v.terr - 420) / 400 * (W + H + 20)) - x - y;
    const finale = (px, ms, v, look, size = 6) => star(px, ...LAST, part(ms, v.terr - 90, 480), size, look);

    // White across the letters, r pixels to each side of its middle. The black rim keeps them readable on the green.
    function streak(px, ms, v, r) {
        each((x, y) => {
            const d = Math.abs(past(x, y, ms, v) - 2);
            if (d <= r && near(x, y)) px.set(x + ',' + y, !ink(x, y) ? '#000' : d < r ? '#fff' : '#a8ffa8');
        });
    }
    // Letters that cool down behind the edge, through the colors of the ramp.
    function cool(px, ms, v, colors) {
        each((x, y) => {
            const h = Math.floor(past(x, y, ms, v) / 2.6);
            if (h >= 0 && h < colors.length && near(x, y)) px.set(x + ',' + y, ink(x, y) ? colors[h] : '#000');
        });
    }

    // len: how long the effect goes on after the "terr", in ms.
    const LIST = [
        { name: 'Gleam', len: 390,   // a white streak through the black letters
            draw(px, ms, v) {
                streak(px, ms, v, 4);
                star(px, starts[1] + 1, 0, part(ms, v.bit + 170, 330), 4);
                finale(px, ms, v, {}, 7);
            } },
        { name: 'Hot metal', len: 700,   // the letters glow, and cool from white through gold and red to black
            draw(px, ms, v) { cool(px, ms, v, HOT); finale(px, ms, v, { tip: '#ffee50' }); } },
        { name: 'Four metals', len: 700,   // the same in ice, blood, gold or bone
            draw(px, ms, v, seed) { const m = METALS[seed % 4]; cool(px, ms, v, m); finale(px, ms, v, { tip: m[6] }); } },
        { name: 'Phosphor', len: 820,   // green on black, like the menus
            draw(px, ms, v) {
                each((x, y) => {
                    const d = past(x, y, ms, v), e = closing(x, y, ms, v);
                    if (d >= 0 && e < 0) px.set(x + ',' + y, !ink(x, y) ? '#000' : d < 6 || e >= -4 ? '#fff' : '#04ec04');
                }, 4, 4);
                star(px, 1, 0, part(ms, v.bit + 150, 380), 6, { tip: '#a8ffa8' });
                finale(px, ms, v, { tip: '#a8ffa8' });
            } },
        { name: 'Stardust', len: 390,   // small twinkles in the wake of the streak
            draw(px, ms, v) {
                streak(px, ms, v, 3);
                [[3, 9, 3], [11, -2, 2], [17, 6, 3], [25, 12, 2], [30, 1, 3], [38, 8, 2], [44, -3, 3], [51, 10, 3], [57, 2, 2], [64, 11, 3]].forEach(([x, y, r]) =>
                    star(px, x, y, part(ms, hit(x, y, v), 330), r));
                finale(px, ms, v, {}, 7);
            } },
        { name: 'Sparks', len: 560,   // a cutting torch, with sparks that fall and burn out
            draw(px, ms, v, seed) {
                const runs = [[v.bit, 330, -2, CUT, 14], [v.pain, v.terr - v.pain + 80, CUT, W, 28]], dots = [];
                for (const [from, len, x0, x1, count] of runs) {
                    const at = t => x0 + (t - from) / len * (x1 - x0), hx = at(ms);
                    each((x, y) => {
                        const h = Math.floor((hx - x) / 1.3);
                        if (x >= x0 && x <= x1 && near(x, y) && h >= 0 && h < HOT.length) px.set(x + ',' + y, ink(x, y) ? HOT[h] : '#000');
                    });
                    for (let i = 0; i < count; i++) {
                        const born = from + i / count * len, age = (ms - born) / 1000, life = 0.25 + rnd(i, seed + x1) * 0.3;
                        if (age < 0 || age > life) continue;
                        const x = Math.round(at(born) - (rnd(i, seed + 1) * 50 - 12) * age), y = Math.round(4 - (14 + rnd(i, seed + 2) * 34) * age + 110 * age * age);
                        if (!near(x, y)) dots.push([x, y, ['#fff', '#ffee50', '#ffa800', '#c84800'][Math.min(3, Math.floor(age / life * 4))]]);
                    }
                    if (ms >= from && ms < from + len) star(px, Math.round(hx), 4, 0.15 + (Math.floor(ms / 40) % 3) * 0.14, 4, { tip: '#ffee50' });
                }
                const set = (x, y, c) => { if (inWord(x, y) && !ink(x, y)) px.set(x + ',' + y, c); };
                for (const [x, y] of dots) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + i, y + j, '#000');
                for (const [x, y, c] of dots) set(x, y, c);
                if (ms > v.terr + 80) star(px, ...LAST, part(ms, v.terr - 60, 480), 6, { tip: '#ffee50' });
            } },
        { name: 'Afterglow', len: 600,   // a black window slides past, and the letters in it fade like on an old monitor
            draw(px, ms, v) {
                each((x, y) => {
                    const d = past(x, y, ms, v);
                    if (d >= 0 && d < GLOW.length) px.set(x + ',' + y, ink(x, y) ? GLOW[d] : '#000');
                }, 4, 4);
                finale(px, ms, v, { tip: '#c8ffc8' });
            } },
        { name: 'Night sky', len: 820,   // green on black, with stars twinkling around the letters
            draw(px, ms, v, seed) {
                const open = (x, y) => past(x, y, ms, v) >= 0 && closing(x, y, ms, v) < 0;
                each((x, y) => {
                    if (open(x, y)) px.set(x + ',' + y, !ink(x, y) ? '#000' : past(x, y, ms, v) < 6 || closing(x, y, ms, v) >= -4 ? '#fff' : '#04ec04');
                }, 9, 6);
                for (let i = 0; i < 34; i++) {
                    const x = Math.floor(rnd(i, seed) * (W + 18)) - 9, y = Math.floor(rnd(i, seed + 5) * (H + 12)) - 6;
                    if (open(x, y) && !near(x, y)) px.set(x + ',' + y, ['#fff', '#a8ffa8', '#048004', '#a8ffa8'][(Math.floor(ms / 110) + i) % 4]);
                }
                [[-5, 2, v.bit + 120], [15, -3, v.bit + 330], [35, 14, v.pain + 200], [55, -2, v.terr + 60], [76, 11, v.terr + 180]].forEach(([x, y, from]) => {
                    if (open(x, y)) star(px, x, y, part(ms, from, 380), 3, { edge: null });
                });
                finale(px, ms, v, { tip: '#a8ffa8' });
            } },
        { name: 'Shade', len: 1000,   // green on black, with edges in dots like the shade blocks
            draw(px, ms, v) {
                each((x, y) => {
                    const dots = BAYER[((y + 8) % 4) * 4 + (x + 8) % 4] * 1.5, d = past(x, y, ms, v, 1.25);
                    if (d < dots || closing(x, y, ms, v) >= dots) return;
                    px.set(x + ',' + y, !ink(x, y) ? '#000' : d < dots + 6 ? '#fff' : '#04ec04');
                }, 5, 5);
                finale(px, ms, v, { tip: '#a8ffa8' });
            } },
        { name: 'Decrypt', len: 820,   // the letters scramble into DOS characters and lock back into place
            draw(px, ms, v, seed) {
                const locks = n => (n < 3 ? v.bit + 170 + n * 90 : v.pain + 160 + (n - 3) / 6 * (v.terr - v.pain - 100));
                each((x, y) => {
                    if (past(x, y, ms, v, 2.5) < 0 || closing(x, y, ms, v) >= 0) return;
                    const n = letterAt[x] ?? -1, since = ms - locks(n), tick = Math.floor(ms / 55);
                    let on = ink(x, y), color = since < 90 ? '#fff' : '#04ec04';
                    if (n >= 0 && since < 0) {
                        const g = noise[Math.floor(rnd(n + 1, tick + seed * 31) * noise.length)];
                        on = y >= 0 && y < H && g[y][x - starts[n]] === '#';
                        color = rnd(n, tick) < 0.3 ? '#a8ffa8' : '#04b404';
                    }
                    px.set(x + ',' + y, on ? color : '#000');
                }, 4, 4);
                finale(px, ms, v, { tip: '#a8ffa8' });
            } },
        { name: 'Wet paint', len: 820,   // every letter in its own color, dripping, then wiped clean
            draw(px, ms, v, seed) {
                const COLORS = ['#ff5555', '#ffff55', '#55ffff', '#ffffff', '#ffaa00', '#5588ff'], wet = new Map();
                const open = (x, y) => past(x, y, ms, v) >= 0 && closing(x, y, ms, v) < 0;
                each((x, y) => { if (ink(x, y) && open(x, y)) wet.set(x + ',' + y, past(x, y, ms, v) < 5 ? '#fff' : COLORS[(letterAt[x] + seed) % 6]); });
                starts.forEach((x0, n) => {
                    const cols = []; for (let x = x0; letterAt[x] === n; x++) if (ink(x, 9)) cols.push(x);
                    if (n === 3 || !cols.length) return;   // the p has its own tail
                    const x = cols[Math.floor(rnd(n, seed) * cols.length)], long = Math.min(2 + rnd(n, seed + 3) * 6, Math.max(0, (ms - hit(x, 9, v) - 60) / 75));
                    for (let y = 10; y < 10 + Math.floor(long); y++) if (open(x, y)) wet.set(x + ',' + y, COLORS[(n + seed) % 6]);
                });
                for (const k of wet.keys()) { const [x, y] = k.split(',').map(Number); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inWord(x + i, y + j)) px.set((x + i) + ',' + (y + j), '#000'); }
                for (const [k, c] of wet) px.set(k, c);
                finale(px, ms, v);
            } },
    ];
    let bag = [], last = '';
    return {
        W, H, MX, MY,
        names: LIST.map(v => v.name),
        frame(name, ms, beats, seed = 0) {
            const v = LIST.find(e => e.name === name);
            if (!v || ms >= beats.terr + v.len) return null;
            const px = new Map();
            if (ms >= 0) v.draw(px, ms, beats, seed);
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
