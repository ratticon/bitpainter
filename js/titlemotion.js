// What moves on the green title screens for the desktop. Each one is drawn again on a canvas of 640 x 400 while it shows, in the same
// characters and colors as the picture; js/startup.js puts that on the screen, with the light over the b and the lines at the bottom.
// The other versions of a picture that this needs (the city without rain, the eye turned) come from tools/demo-art/titles.py, as "moves" in js/demos.js.
'use strict';

const BP_MOTION = (() => {
const W = 640, H = 360, BW = 160, BH = 90, TAU = Math.PI * 2;   // the picture, and the same in squares of four pixels
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = 400; return c; };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], snap = v => Math.round(v / 4) * 4;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), inside = (x, y, r) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3];
/** A smooth height for every x, through these points (spline() in titlekit's pictures). */
const spline = pts => x => {
    let i = 0; while (i < pts.length - 2 && x >= pts[i + 1][0]) i++;
    const a = pts[i], b = pts[i + 1], p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 2)];
    const m = (b[1] - p[1]) / (b[0] - p[0]), n = (q[1] - a[1]) / (q[0] - a[0]), h = b[0] - a[0], t = clamp((x - a[0]) / h);
    return (2 * t ** 3 - 3 * t * t + 1) * a[1] + (t ** 3 - 2 * t * t + t) * h * m + (3 * t * t - 2 * t ** 3) * b[1] + (t ** 3 - t * t) * h * n;
};

/** What every screen works with: the picture, its other versions, and ways to draw on the stage. */
function kit(demo, doc, art) {
    const pal = doc.meta.palette, f = BP_FONTS['IBM CGA 8x8'], bits = decodeFont(f.data), codes = uniMap('IBM CGA 8x8'), sheets = {};
    const stage = mk(), g = stage.getContext('2d'), mark = demo.light ? atob(demo.light) : '';
    g.imageSmoothingEnabled = false;
    const sheet = color => {                                   // all 256 characters in one color
        if (sheets[color]) return sheets[color];
        const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2048; c.height = 8;
        for (let i = 0; i < 256; i++) glyphBits(x, bits, f, i, pal[color], i * 8, 0, 1);
        return sheets[color] = c;
    };
    const S = {
        art, stage, g, pal, code: ch => codes.get(ch) ?? 32, get: (x, y) => doc.get(x, y),
        block(c, x, y, w = 4, h = 4) { g.fillStyle = pal[c]; g.fillRect(x, y, w, h); },
        glyph(code, color, x, y, ctx = g) { ctx.drawImage(sheet(color), code * 8, 0, 8, 8, x, y, 8, 8); },
        /** A character in a cell. */
        put(x, y, code, fg, bg = 0, ctx = g) { ctx.fillStyle = pal[bg]; ctx.fillRect(x * 8, y * 8, 8, 8); if (code !== 32) S.glyph(code, fg, x * 8, y * 8, ctx); },
        text(str, x, y, fg, bg = 0) { [...str].forEach((ch, i) => S.put(x + i, y, S.code(ch), fg, bg)); },
        still(c = art) { g.drawImage(c, 0, 0); },
        /** The cells of another version, on their own. */
        patch(key) {
            const c = mk(), x = c.getContext('2d'), d = atob((demo.moves || {})[key] || '');
            for (let i = 0; i < d.length; i += 4) { const v = d.charCodeAt(i + 3); S.put(d.charCodeAt(i), d.charCodeAt(i + 1), d.charCodeAt(i + 2), v >> 4, v & 15, x); }
            return c;
        },
        /** The whole picture in another version. */
        layer(key) { const c = mk(), x = c.getContext('2d'); x.drawImage(art, 0, 0); x.drawImage(S.patch(key), 0, 0); return c; },
        /** What top has that base has not. */
        over(base, top) {
            const c = mk(), x = c.getContext('2d'); x.drawImage(top, 0, 0);
            const a = x.getImageData(0, 0, W, 400), b = base.getContext('2d').getImageData(0, 0, W, 400).data;
            for (let i = 0; i < b.length; i += 4) if (a.data[i] === b[i] && a.data[i + 1] === b[i + 1] && a.data[i + 2] === b[i + 2]) a.data[i + 3] = 0;
            x.putImageData(a, 0, 0); return c;
        },
        /** The picture with some colors swapped: { from: to }. */
        tint(map, from = art) {
            const c = mk(), x = c.getContext('2d'), a = from.getContext('2d').getImageData(0, 0, W, 400), d = a.data, to = {};
            for (const k in map) to[parseInt(pal[k].slice(1), 16)] = parseInt(pal[map[k]].slice(1), 16);
            for (let i = 0; i < d.length; i += 4) { const v = to[d[i] << 16 | d[i + 1] << 8 | d[i + 2]]; if (v !== undefined) { d[i] = v >> 16; d[i + 1] = v >> 8 & 255; d[i + 2] = v & 255; } }
            x.putImageData(a, 0, 0); return c;
        },
        part(c, x, y, w, h, dx = 0, dy = 0) { g.drawImage(c, x, y, w, h, x + dx, y + dy, w, h); },
        /** The color of every square of four pixels, by number. */
        squares(c = art) {
            const d = c.getContext('2d').getImageData(0, 0, W, H).data, out = new Uint8Array(BW * BH), of = new Map(pal.map((p, i) => [parseInt(p.slice(1), 16), i]));
            for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const i = ((y * 4 + 1) * W + x * 4 + 1) * 4; out[y * BW + x] = of.get(d[i] << 16 | d[i + 1] << 8 | d[i + 2]) ?? 0; }
            return out;
        },
        /** Draws such squares, 255 is see-through. */
        paint(sq) {
            if (!S.small) { S.small = document.createElement('canvas'); S.small.width = BW; S.small.height = BH; S.data = S.small.getContext('2d').createImageData(BW, BH); S.rgba = pal.map(p => [1, 3, 5].map(i => parseInt(p.slice(i, i + 2), 16))); }
            const d = S.data.data;
            for (let i = 0; i < sq.length; i++) { const c = S.rgba[sq[i]]; d[i * 4 + 3] = c ? 255 : 0; if (c) { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; } }
            S.small.getContext('2d').putImageData(S.data, 0, 0); g.drawImage(S.small, 0, 0, W, H);
        },
        /** Is this pixel on the b or the name, or within n squares of it? */
        marked(x, y, n = 0) {
            const u = x >> 2, v = y >> 2;
            for (let j = v - n; j <= v + n; j++) for (let i = u - n; i <= u + n; i++) { const k = j * BW + i; if (i >= 0 && j >= 0 && i < BW && j < BH && mark.charCodeAt(k >> 3) & (0x80 >> (k & 7))) return true; }
            return false;
        },
    };
    return S;
}

// ---- one per screen, by its name in js/demos.js: gets the kit, gives back draw(seconds since it came up, seconds since the last time)
const SCREENS = {
    'Paint the town'(S) {                                      // it rains, and somebody is still up
        const { g, block } = S, dry = S.layer('dry'), rooms = ['w0', 'w1', 'w2'].map((k, i) => ({ c: S.patch(k), on: i === 1, at: 1 + i * 1.3 })), boxes = [[4, 284, 152, 336], [468, 284, 636, 336]];
        const fresh = d => Object.assign(d, { x: snap(rnd(0, 632)), y: rnd(60, 108), v: rnd(300, 460), floor: rnd(200, 352), hit: 0, near: Math.random() < .3 });
        const drops = [...Array(130)].map(() => { const d = fresh({}); d.y = rnd(108, d.floor); return d; });
        const agents = [4, 3, 5, 2]; let next = 2;
        return (t, dt) => {
            S.still(dry);
            for (const r of rooms) { if (t > r.at) { r.on = !r.on; r.at = t + rnd(1.2, 4); } if (r.on) g.drawImage(r.c, 0, 0); }
            if (t > next) { next = t + rnd(.6, 1.4); const i = Math.random() * 4 | 0; agents[i] = clamp(agents[i] + pick([-1, 1]), 1, 5); }
            agents.forEach((n, i) => S.text('■■■■■'.slice(0, n) + '·····'.slice(n), 12, 37 + i, 8));
            for (const d of drops) {
                if (d.hit) { d.hit += dt; const x = d.x, y = snap(d.floor); if (!boxes.some(b => inside(x, y, b))) { if (d.hit < .1) block(8, x, y - 4); else { block(6, x - 4, y - 4); block(6, x + 4, y - 4); } } if (d.hit > .2) fresh(d); continue; }
                d.y += d.v * dt; if (d.y >= d.floor) { d.hit = .001; continue; }
                const y = snap(d.y); if (y >= 108 && !boxes.some(b => inside(d.x, y + 8, b))) block(d.near ? 6 : 5, d.x, y, 4, d.near ? 12 : 8);
            }
        };
    },

    'Wet eye'(S) {                                             // the shutter turns, the lamps go round, and now and then it blinks
        const iris = [null, ...[...Array(15)].map((_, i) => S.patch('i' + (i + 1)))], lids = [1, 2, 3, 4].map(n => S.over(S.art, S.layer('l' + n))), BLINK = [0, 1, 2, 3, 3, 2, 1, 0];
        let turn = 0, shut = -1, next = 2.5;
        return (t, dt) => {
            if (shut < 0) { turn += dt * 6; if (t > next && Math.floor(turn) % 16 === 0) shut = 0; }      // the lids are drawn for the iris in its first position
            else if ((shut += dt * 20) >= BLINK.length) { shut = -1; next = t + (Math.random() < .25 ? .1 : rnd(3, 6)); }
            S.still();
            const n = Math.floor(turn) % 16; if (iris[n]) S.g.drawImage(iris[n], 0, 0);
            if (shut >= 0) S.g.drawImage(lids[BLINK[Math.floor(shut)]], 0, 0);
        };
    },

    'Painted desert'(S) {                                      // stars that sparkle, a star that falls, sand in the wind, paint still running, and the party on its way
        const { g, block } = S, sky = mk(), x0 = sky.getContext('2d'), stars = [], bright = c => c.ch === 32 || c.ch === 0 ? c.bg : c.ch === 219 ? c.fg : Math.max(c.fg, c.bg);
        x0.drawImage(S.layer('empty'), 0, 0);
        const dark = (x, y) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if ((i || j) && x + i >= 0 && x + i < 80 && y + j >= 0 && bright(S.get(x + i, y + j)) > 2) return false; return true; };
        for (let y = 0; y < 27; y++) for (let x = 0; x < 80; x++) {                    // the picture's own stars come off, and go back on one by one
            if (S.marked(x * 8 + 4, y * 8 + 4, 3) || !dark(x, y)) continue;
            const c = S.get(x, y), star = bright(c) > 2; if (!star && Math.random() > .08) continue;
            if (star) { const n = S.get(x ? x - 1 : 1, y); S.put(x, y, n.ch, n.fg, n.bg, x0); }
            stars.push({ x: x * 8 + pick([0, 4]), y: y * 8 + pick([0, 4]), p: rnd(0, TAU), v: rnd(1.2, 4), top: Math.random() < .45 ? 6 : pick([3, 4, 4, 5]), room: star || Math.random() < .5 });
        }
        const SHINE = [2, 3, 4, 6, 9, 10, 15], under = S.squares(sky), free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && under[(y >> 2) * BW + (x >> 2)] <= 2 && !S.marked(x, y, 1);
        const ring = a => [500 + Math.cos(a) * 118, 166 + Math.sin(a) * 20 - Math.cos(a) * 32], far = spline([[-20, 286], [110, 270], [250, 296], [400, 282], [520, 296], [660, 276]]), ridge = spline([[-20, 300], [90, 316], [230, 296], [380, 322], [540, 300], [660, 318]]);
        const drips = []; for (let x = 252; x < 376; x += 4) { let y = 0; for (let v = 150; v < 262; v += 4) if (under[(v >> 2) * BW + (x >> 2)] === 14) y = v; const l = drips[drips.length - 1]; if (!y) continue; if (l && x - l.x < 12) { if (y > l.y) Object.assign(l, { x, y }); } else drips.push({ x, y, o: rnd(0, 6), n: rnd(20, 44) }); }
        const sand = [...Array(34)].map((_, i) => ({ x: rnd(0, W), v: rnd(26, 70), h: rnd(2, 12), on: i % 2 ? ridge : far, p: rnd(0, 6) }));
        let fall = null, next = 1.5;
        return (t, dt) => {
            S.still(sky);
            for (const s of stars) {
                const b = (Math.sin(t * s.v + s.p) + Math.sin(t * s.v * 2.7 + s.p * 3) * .5 + 1.5) / 3, c = SHINE[Math.round(b * s.top)];
                if (s.top === 6 && b > .74 && s.room) { const n = b > .87 ? 8 : 4; for (let i = 4; i <= n; i += 4) for (const [u, v] of [[i, 0], [-i, 0], [0, i], [0, -i]]) if (free(s.x + u, s.y + v)) block(i === 4 ? 9 : 5, s.x + u, s.y + v); }
                block(c, s.x, s.y);
            }
            if (!fall && t > next) fall = { x: rnd(180, 620), y: rnd(132, 150), u: 0, f: pick([-1, -1, 1]) };
            if (fall) { fall.u += dt; for (let i = 0; i < 12; i++) { const d = fall.u * 420 - i * 5, x = snap(fall.x + fall.f * d), y = snap(fall.y + d * .38); if (d > 0 && d < 230 && free(x, y)) block(i < 2 ? 15 : i < 5 ? 10 : i < 8 ? 6 : 4, x, y); } if (fall.u > .75) { fall = null; next = t + rnd(3, 7); } }
            for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) {                  // two glints on their way round the ring
                const a = (t * .55 + k * Math.PI - i * .035) % TAU, [x, y] = ring(a); if (a > Math.PI && Math.hypot(x - 500, y - 166) < 70) continue;
                const u = snap(x - 2), v = snap(y - 2); block(i < 3 ? 15 : 9, u, v); if (!i) for (const [p, q] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) block(15, u + p, v + q);
            }
            for (const d of drips) { const u = (t + d.o) % 7, l = snap(clamp(u / 4) ** .7 * d.n), y = d.y + 4; if (u < 4) block(14, d.x, y, 4, l); else { const z = snap(y + d.n + (u - 4) ** 2 * 30), w = snap(d.n * clamp(1 - (u - 4) / 1.2)); if (w) block(14, d.x, y, 4, w); if (z < 284) block(14, d.x, z - 4, 4, 8); } }
            for (const s of sand) { s.x += s.v * dt; if (s.x > W) { s.x = -8; s.v = rnd(26, 70); } const y = snap(s.on(s.x) - s.h - Math.sin(t * 2 + s.p) * 4); if (Math.sin(t * 1.3 + s.p) > -.3) block(s.on === far ? 6 : 8, snap(s.x), y); }
            for (let i = 0; i < 4; i++) {                                             // ten minutes to cross the screen would be true to life, one is enough
                const x = snap((432 + i * 28 - t * 11 % 760 + 1500) % 760 - 40), y = snap(ridge(x)) + 4, step = Math.floor(t * 3 + i * .5) % 2 * 4;
                block(0, x, y - 20, 8, 16); block(0, x - 4 + step, y - 8, 12, 4); block(0, x - 4 + step, y - 4, 4, 4); block(0, x + 8 - step, y - 4, 4, 4); block(i ? 10 : 14, x, y - 24, 8, 4);
            }
        };
    },

    'Fumes'(S) {                                               // breathing: the filters glow going in, fumes come out
        const { block, glyph } = S, sq = S.squares(), lamps = [], eyes = [[260, 296], [340, 380]], SHADE = [177, 176, 176], puffs = [];
        for (const cx of [250, 390]) for (let y = 184; y < 244; y += 4) for (let x = cx - 28; x < cx + 28; x += 4) { const c = sq[(y >> 2) * BW + (x >> 2)]; if ((c === 13 || c === 14) && !S.marked(x, y)) lamps.push([x, y, Math.hypot(x + 2 - cx, y + 2 - 212) / 24]); }
        const white = eyes.map(([a, b]) => { const out = []; for (let y = 112; y < 136; y += 4) for (let x = a; x < b; x += 4) { const c = sq[(y >> 2) * BW + (x >> 2)]; if (c >= 14 || c === 10) out.push([x, y]); } return out; });
        let next = 2, shut = 0, look = 0, turn = 3;
        return (t, dt) => {
            S.still();
            const u = t % 4, glow = u < 1.7 ? u / 1.7 : u < 3 ? 1 - (u - 1.7) / 1.3 : 0;
            for (const [x, y, r] of lamps) block(r < glow * 1.25 - .25 ? 15 : r < glow * 1.3 ? 14 : r < .5 + glow ? 13 : 12, x, y);
            if (u > 1.7 && u < 2.9 && Math.random() < dt * 26) { const f = pick([-1, 1]); puffs.push({ x: 320 + f * 98, y: rnd(202, 226), f, u: 0, v: rnd(26, 60), n: rnd(1.6, 3), id: Math.random() * 97 | 0 }); }
            for (let i = puffs.length - 1; i >= 0; i--) {
                const p = puffs[i], k = p.u / p.n; p.u += dt; if (k > 1) { puffs.splice(i, 1); continue; }
                p.x += p.f * p.v * (1 - k * .7) * dt; p.y -= (8 + 40 * k) * dt;
                const r = 1 + k * 3, cx = Math.round(p.x / 8), cy = Math.round(p.y / 8);
                for (let j = -Math.ceil(r); j <= r; j++) for (let q = -Math.ceil(r); q <= r; q++) { const x = (cx + q) * 8, y = (cy + j) * 8; if (Math.hypot(q, j) <= r && ((q + 9) * 37 + (j + 9) * 53 + p.id) % 11 > k * 9 - 1 + Math.hypot(q, j) && y >= 0 && y < 352 && !S.marked(x + 4, y + 4, 2)) glyph(SHADE[Math.min(2, k * 3 | 0)], k < .3 ? 10 : k < .6 ? 7 : 5, x, y); }
            }
            if (t > turn) { look = pick([-4, 0, 0, 4]); turn = t + rnd(.8, 2.6); }
            if (t > next) { shut = .16; next = t + rnd(2, 5); }
            if (shut > 0) { shut -= dt; for (const e of white) for (const [x, y] of e) block(0, x, y); }
            else if (look) for (const e of white) { const xs = e.map(p => p[0]), m = snap((Math.min(...xs) + Math.max(...xs)) / 2) + look; for (const [x, y] of e) block(Math.abs(x - m) < 8 ? 14 : 15, x, y); }
        };
    },

    'Episode 16'(S) {                                          // the title goes on like a tube, the words are typed
        const kana = [[288, 20, 384, 124], [408, 20, 500, 124], [532, 20, 604, 124], [284, 124, 348, 192], [348, 124, 412, 192], [412, 124, 480, 192], [480, 124, 544, 192], [544, 124, 608, 192]], off = S.tint({ 8: 2 }), lines = ['FILE:16', 'The canvas is empty,', 'and so are you.'], all = lines.join('').length;
        let bad = -1, until = 0, next = 6;
        return t => {
            S.still();
            if (t > next) { bad = Math.random() * 8 | 0; until = t + rnd(.5, 1.1); next = t + rnd(3, 7); }
            kana.forEach(([a, b, c, d], i) => { const s = t - .3 - i * .14, out = s < 0 || (s < .5 && Math.floor(s * 20) % 3 === 1) || (i === bad && t < until && Math.sin(t * 47) + Math.sin(t * 31) > .2); if (out) S.part(off, a, b, c - a, d - b); });
            let n = Math.floor((t % 24 - 1.4) * 14), at = null;
            lines.forEach((l, i) => { const m = clamp(n, 0, l.length); S.text(l.slice(0, m).padEnd(l.length + 1), 37, 25 + i * 2, 15); if (m < l.length ? n >= 0 : i === 2) at = at || [37 + m, 25 + i * 2]; n -= l.length; });
            if (at && (n < 0 || t % 1 < .55)) S.put(at[0], at[1], 219, 8);
        };
    },

    'Subject: human'(S) {                                      // a live feed: grain, drift, a picture that slips, a sight that keeps finding its man again
        const { g } = S, heat = S.layer('heat'), warm = S.squares(heat), hud = S.over(heat, S.art), out = new Uint8Array(BW * BH), STEPS = [0, 1, 2, 3, 4, 5, 6, 8, 9, 14, 13], level = []; STEPS.forEach((c, i) => { level[c] = i; });
        const SIGHT = [364, 88, 156, 144], HELD = [524, 32, 112, 132], slip = document.createElement('canvas'); slip.width = W; slip.height = H; const sx = slip.getContext('2d');
        const plain = mk(), px = plain.getContext('2d'); px.drawImage(hud, 0, 0); for (const r of [SIGHT, HELD]) px.clearRect(...r);
        const lines = ['> STAND STILL', '> OFFER A BLANK WALL', '> ASK FOR A PORTRAIT'];
        let tear = null, next = 1.2, aim = [0, 0], again = 0, gain = 0, blink = 0, wink = 2, temp = '36.9 C', read = 1, last = -1, wave = 0;
        return (t, dt) => {
            if (t - last < .07 && t >= last) return;           // a cheap camera: 14 pictures a second
            last = t;
            const sway = Math.sin(t * .9) * 2.2 + Math.sin(t * 2.3) * .8, breath = Math.sin(t * 1.7) * .8; wave = Math.sin(t * 2.6) * 2.6;
            if (t > wink) { blink = t + .15; wink = t + rnd(1.5, 4); }
            if (Math.random() < .02) gain = 2;                 // the sensor sets itself again
            const more = gain-- > 0 ? 1 : 0, beam = Math.floor(t * 34) % (BH + 30);
            for (let y = 0; y < BH; y++) {
                const lean = clamp((86 - y) / 50), jump = Math.random() < .012 ? pick([-2, -1, 1, 2]) : 0;
                for (let x = 0; x < BW; x++) {
                    const i = y * BW + x; let u = x - jump, v = y;
                    if (x > 74) { const arm = clamp((x - 128) / 8) * clamp((66 - y) / 30); u -= Math.round(sway * lean * (1 - arm) + (wave + sway * .5) * arm); if (y > 50) v += Math.round(breath * clamp((y - 50) / 8) * clamp((90 - y) / 12)); }
                    u = u < 0 ? 0 : u >= BW ? BW - 1 : u; v = v >= BH ? BH - 1 : v;
                    let c = warm[v * BW + u]; const r = Math.random();
                    if (c === 15) { out[i] = t < blink ? 13 : 15; continue; }
                    let k = level[c] ?? 0;
                    if (k < 2) { k = r < .035 ? 2 : r < .13 ? 1 : r > .97 ? 0 : k; if (y === beam) k = Math.max(k, r < .6 ? 2 : 1); }
                    else {
                        const mark = x < 42 && y < 56 ? .5 : 1, n = (Math.sin(x * .23 + t * 1.9 + Math.sin(y * .19 - t * 1.3) * 2) * .55 + (r - .5) * 1.7) * mark;
                        k = clamp(Math.round(k + n) + more + (y === beam || y === beam - 1 ? 1 : 0), 1, 10);
                    }
                    out[i] = STEPS[k];
                }
            }
            g.fillStyle = S.pal[0]; g.fillRect(0, 0, W, 400);
            S.paint(out);
            g.drawImage(plain, 0, 0);
            if (t > again) { again = t + rnd(.12, .5); aim = [snap(sway * 4 * .8 + rnd(-5, 5)), snap(rnd(-4, 4))]; if (Math.random() < .12) aim[0] += pick([-12, 12]); }
            S.part(hud, ...SIGHT, ...aim); S.part(hud, ...HELD, snap(wave * 4), 0);
            if (t > read) { temp = (36.9 + pick([-.2, -.1, 0, 0, .1, .2, .3])).toFixed(1) + ' C'; read = t + rnd(.4, 1.2); }
            S.text(temp, 31, 16, 10);
            const at = t % 9 < .7 ? 0 : t % 9 < 1.5 ? 1 : 2;   // thinking about it
            lines.forEach((l, i) => S.text(i === at ? '■' + l.slice(1) : l, 4, 38 + i, i === at ? 15 : 8));
            if (t % 1.2 < .7) S.text('•', 71, 2, 13); S.text('LIVE', 73, 2, 15);
            if (!tear && t > next) tear = { y: snap(rnd(10, 270)), h: snap(rnd(16, 90)), d: pick([-1, 1]) * snap(rnd(8, 36)), end: t + rnd(.1, .28) };
            if (tear) {                                        // the signal slips sideways for a moment
                const { y, h, d } = tear; sx.drawImage(S.stage, 0, 0); g.fillRect(0, y, W, h);
                for (let v = 0; v < h; v += 8) g.drawImage(slip, 0, y + v, W, 8, snap(d + rnd(-6, 6)), y + v, W, 8);
                for (let i = 0; i < 26; i++) S.block(pick([5, 6, 8, 10]), snap(rnd(0, W)), y + (Math.random() < .5 ? 0 : h - 4), snap(rnd(8, 40)), 4);
                if (t > tear.end) { tear = null; next = t + (Math.random() < .35 ? .15 : rnd(1.6, 4.5)); }
            }
        };
    },

    'Green rain'(S) {                                          // it falls, and the b stands in it
        const { put } = S, codes = s => [...s].map(S.code).filter(c => c !== 32), thin = codes('01<>[]{}=+*?!$%&/\\|;:¿¡«»≡±≥≤⌠⌡÷≈°∙√ⁿ²αßΓπΣσµτΦΘΩδ∞φε∩'), fat = codes('#@%&$8BRWMNQDOGASEXΣΩΦΘ¥£Æ');
        const letter = new Uint8Array(3600), quiet = new Uint8Array(3600), ch = new Uint8Array(3600), wet = new Float32Array(3600), lines = ['the wall', 'is blank.', 'fix that.'];
        for (let y = 0; y < 45; y++) for (let x = 0; x < 80; x++) { const i = y * 80 + x; letter[i] = S.marked(x * 8 + 4, y * 8 + 4) ? 1 : 0; quiet[i] = x >= 36 && y >= 15 && y < 24 || (y === 27 || y === 29 || y === 31) && x >= 37 && x < 48 ? 1 : 0; ch[i] = pick(letter[i] ? fat : thin); }
        const start = (d, y) => Object.assign(d, { y, v: Math.random() < .2 ? rnd(22, 34) : rnd(8, 20), n: rnd(9, 30) }), drops = [];
        for (let x = 0; x < 80; x++) for (let k = 0; k < 2; k++) drops.push(start({ x, was: 0 }, rnd(-40, 60)));
        const glow = [...Array(80)].map(() => ({ y: rnd(0, 45), v: rnd(9, 22) })), light = new Float32Array(3600), head = new Uint8Array(3600), seen = new Int32Array(3600).fill(-1);
        const cell = (i, code, fg, bg) => { const now = code << 8 | fg << 4 | bg; if (seen[i] !== now) { seen[i] = now; put(i % 80, i / 80 | 0, code, fg, bg); } };      // only what changed
        return (t, dt) => {
            light.fill(0); head.fill(0);
            for (const d of drops) {
                const was = Math.floor(d.y); d.y += d.v * dt; if (d.y - d.n > 45) start(d, rnd(-22, 0));
                const h = Math.floor(d.y);
                for (let y = Math.max(0, h - Math.ceil(d.n)); y <= Math.min(44, h); y++) { const i = y * 80 + d.x; light[i] = Math.max(light[i], 1 - (h - y) / d.n); if (y > was || y === h) { ch[i] = pick(letter[i] ? fat : thin); if (y === h) head[i] = 1; } }
            }
            for (let x = 0; x < 80; x++) { const q = glow[x]; q.y += q.v * dt; if (q.y > 58) { q.y = rnd(-14, 0); q.v = rnd(9, 22); } }
            for (let i = 0; i < 3600; i++) {
                const x = i % 80, y = i / 80 | 0; if (quiet[i]) continue;
                if (Math.random() < dt * (letter[i] ? .8 : .5)) ch[i] = pick(letter[i] ? fat : thin);
                if (letter[i]) { const d = glow[x].y - y; cell(i, ch[i], d >= 0 && d < 1 ? 15 : d >= 0 && d < 4 ? 10 : d >= 0 && d < 11 ? 9 : 8, 4); continue; }
                const l = light[i], h = head[i]; cell(i, l ? ch[i] : 32, h ? 10 : l > .88 ? 6 : l > .66 ? 5 : l > .45 ? 4 : l > .25 ? 3 : 2, 0);
            }
            S.part(S.art, 288, 120, 352, 72);
            let n = Math.floor((t % 20 - 1) * 9), at = [37, 27];
            lines.forEach((l, i) => { const m = clamp(n, 0, l.length); S.text((' ' + l.slice(0, m)).padEnd(11), 37, 27 + i * 2, 15); if (m || !i) at = [38 + m, 27 + i * 2]; n -= l.length + 3; });
            if (n < 0 || t % 1 < .6) put(at[0], at[1], n >= 0 ? S.code('☻') : 219, n >= 0 ? 14 : 8);
        };
    },

    'Hallway'(S) {                                             // the hand with the brush sways, the letters drip, the can keeps an eye out
        const { g, block } = S, bare = S.layer('bare'), hand = S.over(bare, S.art), ends = [[88, 228], [152, 204], [240, 212], [296, 196], [344, 224], [400, 204], [440, 208], [536, 196]], drops = ends.map(([x, y]) => ({ x, y, u: rnd(-3, 0) }));
        let look = 0, turn = 1.5;
        return (t, dt) => {
            S.still(bare);
            for (const d of drops) {
                d.u += dt; if (d.u < 0) continue;
                const hang = clamp(d.u / 1.4) * 12, y = d.u < 1.4 ? d.y + hang : d.y + 12 + (d.u - 1.4) ** 2 * 520, floor = 268;
                if (y < floor) { if (d.u < 1.4) { block(8, d.x, d.y, 8, snap(hang)); } block(0, d.x + 4, snap(y), 8, 8); block(8, d.x, snap(y) - 4, 8, 8); block(10, d.x, snap(y) - 4, 4, 4); }
                else { const s = d.u - 1.4 - Math.sqrt((floor - d.y - 12) / 520), w = snap(clamp(s / .15) * 12); block(s < .5 ? 8 : 6, d.x - w, floor, 8 + 2 * w, 4); if (s > 1.1) d.u = -rnd(.5, 5); }
            }
            const dx = snap(Math.sin(t * 1.5) * 10), dy = snap(6 - 6 * Math.cos(t * 3));
            g.save(); g.beginPath(); g.rect(0, 0, W, 288); g.clip(); g.drawImage(hand, dx, dy); g.restore();
            if (t > turn) { look = look ? 0 : pick([-8, 8, 8, 1]); turn = t + (look === 1 ? .15 : rnd(.6, 1.8)); }
            if (look) { block(8, 304, 320, 8, 8); if (look === 1) block(0, 304, 324, 8, 4); else block(0, 304 + look, 320, 8, 8); }
        };
    },

    'Paint of tomorrow'(S) {                                   // the sunburst turns, the stars shine, the can flirts
        const { block } = S, a = S.squares(), b = S.squares(S.layer('rays')), back = [], out = new Uint8Array(BW * BH).fill(255), dim = S.tint({ 10: 8 }), hot = S.tint({ 13: 14 }), far = [[18, 158, 60, 202], [306, 186, 348, 226]];
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && (a[i] === 2 || a[i] === 4) && (b[i] === 2 || b[i] === 4)) back.push([i, Math.atan2((i / BW | 0) * 4 + 2 - 178, i % BW * 4 + 2 - 470) / TAU * 360 + 366]);
        let next = 2.2, shut = 0;
        return (t, dt) => {
            S.still();
            for (const [i, deg] of back) out[i] = Math.floor((deg + t * 7) / 12) % 2 ? 4 : 2;
            far.forEach(([x, y, u, v], i) => { const s = (t * .8 + i * .5) % 1; if (s > .6) S.part(dim, x, y, u - x, v - y); if (s < .12) { const cx = i ? 324 : 36, cy = i ? 204 : 180; block(15, cx - 4, cy - 4, 12, 12); } });
            S.paint(out);
            if (t % 1.6 < .5) S.part(hot, 544, 264, 96, 92);
            if (t > next) { shut = .18; next = t + rnd(1.8, 4.5); }
            if (shut > 0) { shut -= dt; block(8, 440, 156, 32, 44); block(0, 440, 176, 32, 4); block(0, 436, 172, 4, 4); block(0, 472, 172, 4, 4); }
            if (t % 1 > .55) S.put(4, 40, 32, 9);
        };
    },

    'Tube war'(S) {                                            // one shot after another, and the clock runs
        const { block } = S, bare = S.layer('bare'), tubes = [], bits = [], X = t => 194 + t * 119, hit = [344, 236];
        [14, 20, 31, 52, 62, 71].forEach((x, i) => { for (let y = 5; y < 34; y++) { const c = S.get(x, y); if (c.ch === 223 && c.fg === 7 && S.get(x, y - 1).fg === 0) { tubes.push({ x: x * 8, y: (y - 3) * 8, p: i * 1.1 }); break; } } });
        const from = tubes[1] ? tubes[1].y + 32 : 136, Y = t => from - 14 - 110 * t + 156 * t * t, LAST = 1.26, ROUND = 5; let was = 9, wind = 52, want = 52;
        return (t, dt) => {
            const u = (t + 1.9) % ROUND, shot = u - .3, bang = u - .3 - LAST * 1.3;
            S.still(bare);
            for (const q of tubes) if (Math.sin(t * 3.4 + q.p) > 0) { S.part(bare, q.x, q.y + 4, 16, 24, 0, -4); }      // they breathe
            if (shot > 0 && bang < 0) for (let i = 0; i < 6; i++) { const s = shot / 1.3 - i * .07; if (s > 0) { const n = i ? 4 : 8; block(i ? (i < 3 ? 15 : 7) : 14, snap(X(s)), snap(Y(s)), n, n); } }
            if (bang >= 0 && was < 0) { for (let i = 0; i < 34; i++) { const a = rnd(-Math.PI, 0), v = rnd(60, 190); bits.push({ x: hit[0], y: hit[1], a: Math.cos(a) * v, b: Math.sin(a) * v, n: rnd(.5, 1.1), u: 0, c: pick([8, 9, 10, 14]) }); } want = snap(rnd(-80, 80)); }
            was = bang;
            if (bang >= 0 && bang < 1) {
                const r = 34 * (bang < .12 ? bang / .12 : 1 - (bang - .12) / .88);
                for (let y = -36; y <= 36; y += 4) for (let x = -36; x <= 36; x += 4) { const d = Math.hypot(x + 2, (y + 2) / .85) + rnd(-2, 2); if (d < r) block(d < r * .4 ? 10 : d < r * .75 ? 8 : 6, hit[0] + x, hit[1] + y); }
            }
            for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.u += dt; if (p.u > p.n) { bits.splice(i, 1); continue; } p.b += 240 * dt; p.x += p.a * dt; p.y += p.b * dt; if (p.y < 330) block(p.u > p.n * .7 ? 6 : p.c, snap(p.x), snap(p.y)); }
            S.text('0:' + String(45 - Math.floor(t) % 46).padStart(2, '0'), 24, 43, 14, 2);
            wind += (want - wind) * Math.min(1, dt * 3); const w = snap(wind + Math.sin(t * 5) * 3); block(0, 440, 344, 188, 12); block(8, w > 0 ? 536 : 536 + w, 344, Math.abs(w), 12);
        };
    },

    'Katakana'(S) {                                            // a sign: green runs through the syllables, one at a time
        const signs = [[20, 4, 172, 172], [180, 4, 316, 172], [336, 4, 456, 172], [20, 172, 152, 316], [152, 172, 256, 316], [256, 172, 380, 316], [380, 172, 500, 316], [500, 172, 624, 316]], green = S.tint({ 15: 8 }), pale = S.tint({ 15: 10 }), off = S.tint({ 15: 2 }), white = S.tint({ 8: 15 });
        const words = 'Sixteen colors. No way out.'; let bad = -1, until = 0, next = 5;
        return t => {
            S.still();
            const s = t - .2, u = (t - 3) % 7 / .16, put = (c, [a, b, x, y]) => S.part(c, a, b, x - a, y - b);
            if (t > next) { bad = Math.random() * 8 | 0; until = t + rnd(.4, .9); next = t + rnd(4, 8); }
            signs.forEach((r, i) => {
                const on = s - i * .13; if (on < 0 || (on < .4 && Math.floor(on * 20) % 3 === 1) || (i === bad && t < until && Math.sin(t * 43) + Math.sin(t * 29) > .3)) { put(off, r); return; }
                if (t > 3) { if (Math.floor(u) === i) put(green, r); else if (Math.floor(u) === i + 1) put(pale, r); }
            });
            if (t > 3 && Math.floor(u) >= 8 && Math.floor(u) < 11) S.part(white, 500, 20, 124, 168);
            S.text(words.slice(0, clamp(Math.floor((t - 1.4) * 16), 0, words.length)).padEnd(words.length), 31, 42, 15);
            if (t < 1.4 + words.length / 16 || t % 1 < .55) S.put(31 + clamp(Math.floor((t - 1.4) * 16), 0, words.length), 42, 219, 8);
        };
    },

    'Two words, one T'(S) {                                    // reads itself out: B I T, then P A I N T E R, and the T serves both
        const W0 = { P: 9.4, A: 11, I: 5.2, N: 10.4, T: 10, E: 9, R: 10.6 }, green = S.tint({ 15: 8 }), plain = S.tint({ 8: 15 }), spots = [], tee = []; let x = 200;
        for (const c of 'PAINTER') { spots.push([snap(x) - 2, 236, snap(x + W0[c] * 6) + 2, 356]); if (c === 'T') tee.push(...spots[spots.length - 1]); x += (W0[c] + .6) * 6; }
        const mid = (tee[0] + tee[2]) / 2, read = [[mid - 36, 4, mid + 36, 119], [mid - 36, 119, mid + 36, 236], tee, null, null, ...spots], lines = ['FILE:04', 'Two words.', 'One T.', 'No spaces.'];
        return t => {
            S.still();
            const u = t < 2.6 ? 99 : Math.floor((t - 2.6) % 8 / .24), now = read[u];
            if (u < 12 && u !== 9 && u !== 2) S.part(plain, tee[0] - 8, tee[1], tee[2] - tee[0] + 16, tee[3] - tee[1]);
            if (now) S.part(green, now[0], now[1], now[2] - now[0], now[3] - now[1]);
            let n = Math.floor((t % 24 - .6) * 14), at = null;
            lines.forEach((l, i) => { const m = clamp(n, 0, l.length); S.text(l.slice(0, m).padEnd(l.length + 1), 26, 21 + i * 2, 15); if (m < l.length ? n >= 0 : i === 3) at = at || [26 + m, 21 + i * 2]; n -= l.length; });
            if (at && (n < 0 || t % 1 < .55)) S.put(at[0], at[1], 219, 8);
        };
    },

    'Super machine'(S) {                                       // something keeps hitting that wall from behind
        const { block } = S, bits = [], free = new Uint8Array(BW * BH); let next = .6, hit = -9, was = 0;
        for (let y = 21; y < 85; y++) for (let x = 1; x < BW - 1; x++) free[y * BW + x] = S.marked(x * 4, y * 4, 3) || (x >= 53 && y < 21) || S.get(x >> 1, y >> 1).ch !== 32 && y > 84 ? 0 : 1;
        const spit = (n, a, b) => { for (let i = 0; i < n; i++) { const q = rnd(0, TAU), v = rnd(a, b); bits.push({ x: 334 + Math.cos(q) * 236, y: 226 + Math.sin(q) * 90, a: Math.cos(q) * v, b: Math.sin(q) * v * .7 - 40, u: 0, n: rnd(.7, 1.7), c: pick([13, 13, 14, 14, 8, 9]), s: pick([4, 4, 8]) }); } };
        return (t, dt) => {
            if (t > next) { hit = t; next = t + rnd(2.2, 4.2); spit(130, 60, 300); }
            if (Math.random() < dt * 9) spit(1, 40, 120);
            S.still();
            const q = t - hit; if (q < .3) S.part(S.art, 0, 0, W, H, was = q < .24 ? (was > 0 ? -4 : 4) : 0, q < .15 ? 4 : 0);
            for (let i = bits.length - 1; i >= 0; i--) {
                const p = bits[i]; p.u += dt; if (p.u > p.n) { bits.splice(i, 1); continue; }
                p.b += 210 * dt; p.x += p.a * dt; p.y += p.b * dt; const x = snap(p.x), y = snap(p.y);
                if (x >= 0 && y >= 0 && x < W && y < 340 && free[(y >> 2) * BW + (x >> 2)]) block(p.u > p.n * .75 ? (p.c > 12 ? 12 : 5) : p.c, x, y, p.s, p.s);
            }
        };
    },
};

/** The moving version of a title screen, or null for one that has none. */
function open(demo, doc, art) {
    const make = SCREENS[demo.name]; if (!make) return null;
    const S = kit(demo, doc, art), draw = make(S); let last = 0;
    S.still(); draw(0, 0);
    return { canvas: S.stage, draw(t) { t = Math.max(0, t); draw(t, clamp(t - last, 0, .1)); last = t; } };
}
return { open };
})();
