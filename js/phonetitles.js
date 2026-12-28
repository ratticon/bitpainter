// The title screens for phones: portrait pictures that fill an upright screen, drawn live. js/startup.js picks one at random at each start.
// The still layers of two of them are in js/phone/, one file per screen height (drawn by tools/demo-art/phone_titles.py); a phone loads just its own.
'use strict';

const BP_PHONE = (() => {
const W = 384, PAL = ['#000000', '#031a05', '#05300a', '#074a0e', '#096a12', '#0a8c14', '#07b80c', '#7aa67a', '#04ec04', '#6cff58', '#beffaa', '#5c3400', '#a45a08', '#ff9a1c', '#ffd23c', '#ffffff'];
const art = document.createElement('canvas'), A = art.getContext('2d', { alpha: false });
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), snap = v => Math.round(v / 4) * 4;
const ease = t => 1 - (1 - clamp(t)) ** 3;

// ---- the PC's letters
let F8, F16;                                                    // decoded in open(): decodeFont() is in app.js
const CODES = Object.fromEntries(uniMap('IBM CGA 8x8')), sheets = {};
function glyphs(color, fh) {                                    // all 256 characters in one color
  const key = color + fh; if (sheets[key]) return sheets[key];
  const c = mk(256 * 8, fh), x = c.getContext('2d'), F = fh === 16 ? F16 : F8; x.fillStyle = color;
  for (let g = 0; g < 256; g++) for (let r = 0; r < fh; r++) for (let b = 0; b < 8; b++) if (F[g * fh + r] & (128 >> b)) x.fillRect(g * 8 + b, r, 1, 1);
  return sheets[key] = c;
}
function text(ctx, s, x, y, color, fh = 8, k = 1) {
  const g = glyphs(color, fh); ctx.imageSmoothingEnabled = false;
  [...s].forEach((ch, i) => { const c = CODES[ch]; if (c != null && ch !== ' ') ctx.drawImage(g, c * 8, 0, 8, fh, x + i * 8 * k, y, 8 * k, fh * k); });
}
const block = (c, x, y, w, h) => { A.fillStyle = c; A.fillRect(x, y, w, h); };

// ---- one player per screen: draw(t) in seconds, on the 384-wide picture
const layer = (S, i, dx = 0, dy = 0) => A.drawImage(S.img, i * W, 0, W, S.h, dx, dy, W, S.h);

// ---- the b of the home screen icon, on its stripes (the same drawing as tools/icons/build.py)
const B = ['###....', '.##....', '.##....', '.####..', '.##.##.', '.##..##', '.##..##', '.##..##', '.##..##', '.#####.'], STRIPES = ['#99ff99', '#33ff33', '#00ac00', '#007800', '#004400'];
const inB = (x, y) => (B[y - 2] || '')[x - 4] === '#', rimB = (x, y) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (inB(x + i, y + j)) return true; return false; };
/** k: pixels per dot. The stripes come in along the diagonal, then the letter row by row; now and then light runs over it. */
function icon(x0, y0, k, t, wide = 30) {
  const m = (wide - 30) / 2, come = t / .5 * (60 + m * 2), row = (t - .45) / .035, g = t > 2.2 ? ((t - 2.2) % 4) * 90 - 10 : -99;
  for (let y = 0; y < 30; y++) for (let x = -m; x < 30 + m; x++) {
    if (x + y + m > come) continue; const cx = Math.floor(x / 2), cy = y >> 1; let c;
    if (rimB(cx, cy) && cy < row) c = inB(cx, cy) ? '#ffffff' : '#000000';
    else { const u = clamp((x + y + .5) / 59 * 5 - .5, 0, 4), i = Math.min(3, Math.floor(u)); let n = i + (u - i > .7 || (u - i > .3 && (x + y & 1) === 0) ? 1 : 0); if (Math.abs(x + y - g) < 5) n = Math.max(0, n - 1); c = STRIPES[n]; }
    block(c, x0 + x * k, y0 + y * k, k, k);
  }
}

const PLAY = {
  'bios-b': S => PLAY.bios(S, 'b'), 'bios-badge': S => PLAY.bios(S, 'badge'),
  bios(S, kind) {
    const G = PAL[8], HI = PAL[10], big = S.h > 760 ? 12 : S.h > 560 ? 8 : 6, foot = kind === 'b' ? 60 + 30 * big : 188, rows = Math.floor((S.h - 134 * W / innerWidth - 14 - foot - 12) / 16);
    const lines = [
      [9, HI, 'bitpainter BIOS, pocket edition'], [9, G, '(C) 1993 X0PTIS Systems. All rites reversed.'], [4, G, ''],
      [9, G, 'Main processor : thumb, 2 cores'], [9, G, 'Memory test    : ', 'mem'], [9, G, `Display        : ${innerWidth} x ${innerHeight}, tall`],
      [5, G, 'Mouse          : not found. Good.'], [3, G, 'Keyboard       : on glass'], [6, G, 'Pointing device: finger, clean enough'], [4, G, ''],
      [8, G, 'Drive A        : BRUSH, wet'], [7, G, 'Drive B        : BUCKET, full'], [2, G, 'Drive C        : not that kind of PC'], [6, G, 'Characters     : 256 ... OK'], [7, G, 'Colors         : ', 'bar'], [3, G, 'Fonts          : from 7 machines ... OK'], [2, G, 'Undo           : installed, luckily'], [1, G, 'Good taste     : not tested'], [2, G, 'Blank wall     : found. Fix that.'], [4, G, ''], [5, G, 'Coffee         : not detected'],
      [9, HI, 'Starting bitpainter...']];
    if (kind === 'badge') lines.splice(0, 3);
    let cut = 0; const count = () => lines.filter(l => l[0] > cut).length; while (count() > rows - 1 && cut < 8) cut++;
    const list = lines.filter(l => l[0] > cut); let at = .75; const plan = list.map(l => { const o = { l, at }; at += l[3] === 'mem' ? .75 : l[3] === 'bar' ? .4 : l[2] ? .09 : .04; return o; }); plan[plan.length - 1].at += .25;
    return { green: true, end: at + .5, draw(t) {
      block('#000', 0, 0, W, S.h);
      if (kind === 'b') icon((W - 30 * big) / 2, 60, big, t, W / big);
      else { icon(16, 64, 4, t); if (t > .4) text(A, 'bitpainter', 152, 66, HI, 16, 2); if (t > .5) text(A, 'BIOS, pocket edition', 152, 104, G, 16); if (t > .56) text(A, '(C) 1993 X0PTIS Systems', 152, 136, G, 16); if (t > .62) text(A, 'All rites reversed.', 152, 152, G, 16); }
      let cx = 16, cy = foot + 12;
      plan.forEach(({ l, at }, i) => {
        if (t < at) return; const y = foot + 12 + i * 16, u = t - at; let s = l[2];
        if (l[3] === 'mem') { s += u < .65 ? String(Math.floor(clamp(u / .65) * 40) * 16).padStart(3, '0') + 'K' : '640K OK'; }
        text(A, s, 16, y, l[1], 16); cx = 16 + [...s].length * 8; cy = y;
        if (l[3] === 'bar') { const m = Math.floor(clamp(u / .35) * 16); for (let q = 0; q < m; q++) block([PAL[2], PAL[3], PAL[4], PAL[5], PAL[6], PAL[8], PAL[9], PAL[10]][q % 8 < 8 ? (q < 8 ? q : 15 - q) : 0], cx + q * 8, y + 2, 8, 12); cx += m * 8; }
      });
      if (t >= .7 && (t < at || t % .8 < .45)) block(G, cx + 2, cy + 1, 8, 14);
      A.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 1; y < S.h; y += 2) A.fillRect(0, y, W, 1);     // the tube's lines
      const sweep = (t * 90) % (S.h + 160) - 80; A.fillStyle = 'rgba(4,236,4,.045)'; A.fillRect(0, sweep, W, 80);
    } };
  },
  rain(S) {
    const rows = S.h / 8; let grid, plate;
    {
      const s = Math.min(6, Math.floor((rows - 36) / 10)), x0 = (48 - 7 * s) >> 1; plate = 8 + 10 * s + 2;
      grid = [...Array(rows)].map((_, y) => [...Array(48)].map((_, x) => { const u = Math.floor((x - x0) / s), v = Math.floor((y - 8) / s); return (B[v] || '')[u] === '#' ? '1' : '0'; }).join(''));
    }
    const thin = [...'01<>[]{}=+*?!$%&/|;:¿¡«»≡±≥≤÷≈°∙√ⁿαßπσµτδφε∩'].map(c => CODES[c]).filter(c => c != null), fat = [...'@#%&$8BRWMNQDOGASEX¥£Σ'].map(c => CODES[c]).filter(c => c != null);
    const pick = a => a[Math.random() * a.length | 0], ch = new Uint8Array(48 * rows), was = new Int8Array(48 * rows).fill(-1), lit = new Uint8Array(48 * rows);
    for (let i = 0; i < ch.length; i++) ch[i] = pick(grid[i / 48 | 0][i % 48] === '1' ? fat : thin);
    const first = [...Array(48)].map(() => ({ y: -2 - Math.random() * 26, v: 42 + Math.random() * 26, n: 14 + Math.random() * 20 })), later = [...Array(48)].map(() => ({ y: -30 - Math.random() * rows, v: 9 + Math.random() * 16, n: 10 + Math.random() * 18 }));
    let last = 0; block('#000', 0, 0, W, S.h);
    const step = dt => {
      for (let x = 0; x < 48; x++) {
        const a = first[x], b = later[x]; a.y += a.v * dt; b.y += b.v * dt; if (b.y - b.n > rows) { b.y = -Math.random() * 20; b.v = 9 + Math.random() * 16; }
        for (let y = 0; y < rows; y++) {
          const i = y * 48 + x, name = grid[y][x] === '1'; let g = 0, head = false;
          for (const s of [a, b]) { const d = s.y - y; if (d >= 0 && d < s.n) { g = Math.max(g, 1 - d / s.n); if (d < 1) head = true; } }
          if (a.y >= y) lit[i] = 1;
          if (Math.random() < (name ? .012 : .02) || head) ch[i] = pick(name ? fat : thin);
          if (y >= plate && y < plate + 5) continue;
          const low = y > rows - 20; let f;
          if (name && lit[i]) f = head ? 15 : g > .75 ? 10 : g > .3 ? 9 : 8; else if (!lit[i]) f = 0; else f = head ? (low ? 4 : 9) : low ? (g > .5 ? 2 : 1) : g > .7 ? 4 : g > .25 ? 3 : (i * 7 % 3 ? 1 : 2);
          const now = f * 256 + ch[i]; if (seen[i] !== now) { seen[i] = now; const X = x * 8, Y = y * 8; block(name && lit[i] ? PAL[4] : '#000', X, Y, 8, 8); if (f) A.drawImage(glyphs(PAL[f], 8), ch[i] * 8, 0, 8, 8, X, Y, 8, 8); }
        }
      }
    };
    const seen = new Int32Array(48 * rows).fill(-1);
    return { end: 2.5, draw(t) { if (t < last) last = 0; if (t - last > 1) { while (last < t) { step(.1); last += .1; } } else if (t - last >= .045) { step(t - last); last = t; }
      text(A, 'bitpainter'.slice(0, Math.max(0, Math.floor((t - 1.2) * 16))), 32, plate * 8 + 4, PAL[10], 8, 4); } };
  },
  hand(S) {                                                     // an artificial hand draws the b with a laser from its fingertip, square by square as the light gets there
    const { end, name, signs } = S.m, k = snap(Math.min(32, (end - 150) / 11.5)), x0 = 24, y0 = 84, DOTS = [], T0 = .35, LEN = 2.2, coat = mk(W, S.h), P = coat.getContext('2d');
    const PATH = [[[-.2, .5], [2, .5], [2, 9.6]], [[2.6, 3.5], [4.2, 3.6], [5.9, 5], [6, 8.2], [5, 9.5], [1.6, 9.5]]], pts = [];           // stem, then bowl, in the letter's own squares
    PATH.forEach((line, n) => { for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 8); for (let j = 0; j < m; j++) pts.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m, 1]); } if (!n) for (let j = 0; j < 14; j++) pts.push([2 + .6 * j / 14, 9.6 - 6.1 * j / 14, 0]); });
    const at = t => pts[Math.min(pts.length - 1, Math.max(0, Math.floor((t - T0) / LEN * pts.length)))], sub = k / 4;
    B.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') for (let j = 0; j < sub; j++) for (let i = 0; i < sub; i++) { const u = x + (i + .5) / sub, v = y + (j + .5) / sub; let when = 1e9, near = 9; pts.forEach((q, n) => { const d = Math.hypot(q[0] - u, q[1] - v); if (q[2] && d < 1.25 && n < when) when = n; if (q[2] && d < near) { near = d; if (when === 1e9) DOTS.last = n; } }); DOTS.push([when === 1e9 ? DOTS.last : when, x0 + x * k + i * 4, y0 + y * k + j * 4, u, v]); } }));
    DOTS.sort((a, b) => a[0] - b[0]); const inside = (x, y) => (B[y] || '')[x] === '#';
    const runs = [[1.3, 90], [2.1, 40], [2.6, 120], [3.5, 60], [4.4, 96], [5.2, 34]].map(([x, n], i) => [snap(x0 + x * k), y0 + 10 * k, Math.min(n, end - y0 - 10 * k - 8), T0 + 1 + LEN * .55 + i * .13, i % 2 ? 8 : 12]);
    const drops = [...Array(60)].map(() => ({ x: Math.random() * 96 | 0, o: Math.random() * 1000, v: 420 + Math.random() * 260, l: Math.random() < .3 ? 16 : 8 })); let done = 0, tx = 0, ty = 0, lt = 0;
    return { end: 4.6, draw(t) {
      layer(S, 0);
      signs.forEach(([x, y, w, h], i) => { const f = Math.floor(t * 14 + i * 37); if ((t < .5 + i * .2 && f % 3) || (t > 3 && f % 61 < 2)) { A.fillStyle = 'rgba(0,0,0,.72)'; A.fillRect(x, y, w, h); } });
      for (const d of drops) block(PAL[4], d.x * 4, snap((d.o + t * d.v) % end), 4, d.l);
      const n = (t - T0) / LEN * pts.length;
      while (done < DOTS.length && DOTS[done][0] <= n) {
        const [, x, y, u, v] = DOTS[done++]; P.fillStyle = '#000'; P.fillRect(x - 8, y - 8, 20, 20); }
      if (done !== coat.n) { coat.n = done; for (let i = 0; i < done; i++) { const [, x, y, u, v] = DOTS[i], g = (u + v) / 17 * 4.2, m = Math.min(3, Math.floor(g)), q = m + (g - m > .7 || (g - m > .35 && ((x + y) >> 2) % 2 === 0) ? 1 : 0), rim = !inside(Math.floor(u - 4 / k), Math.floor(v)) || !inside(Math.floor(u), Math.floor(v - 4 / k)); P.fillStyle = rim ? '#ffffff' : ['#99ff99', '#33ff33', '#1cd61c', '#00ac00', '#008a00'][q]; P.fillRect(x, y, 4, 4); } }
      for (const [x, y, h, t1, w] of runs) if (t > t1) { const l = snap(ease((t - t1) / 3.5) * h); block('#000', x - 4, y, w + 8, l + 4); }
      A.drawImage(coat, 0, 0);
      for (const [x, y, h, t1, w] of runs) if (t > t1) { const l = snap(ease((t - t1) / 3.5) * h); block('#00ac00', x, y, w, l); block('#99ff99', x, y + l - 8, 4, 8); }
      // the hand: comes in, follows the light at a distance, then stays there, all but touching
      const q = at(t), P0 = [x0 + q[0] * k, y0 + q[1] * k], away = p => [Math.min(Math.max(x0 + 3 * k + 28, p[0] + 88), x0 + 6 * k + 48), p[1] - 24], rest = [x0 + 3 * k + 24, y0 + 1.1 * k], home = [430, y0 - 10], from = away(P0); let X, Y;
      if (t < T0) { const e = ease(t / T0); X = home[0] + (from[0] - home[0]) * e; Y = home[1] + (from[1] - home[1]) * e; }
      else { const e = clamp((t - T0 - LEN) / .9), s = e * e * (3 - 2 * e); X = from[0] + (rest[0] - from[0]) * s; Y = from[1] + (rest[1] - from[1]) * s + (e === 1 ? Math.sin((t - T0 - LEN - .9) * 1.5) * 4 : 0); }
      X = snap(X); Y = snap(Y); const beam = t >= T0 && t < T0 + LEN && q[2], hot = snap(P0[0]), hy = snap(P0[1]), f = Math.floor(t * 40);
      layer(S, 1, X - 8, Y - 200);
      if (beam) {
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - hot), Math.abs(Y - hy)) / 4)), on = i => [snap(X - 4 + (hot - X + 4) * i / n), snap(Y + (hy - Y) * i / n)];
        for (const [c, g] of [['#000', 8], [PAL[8], 4], ['#fff', 0]]) for (let i = 0; i <= n; i++) { const [x, y] = on(i), w = g === 4 && (i + f) % 5 === 0 ? 8 : g; block(c, x, y - w, 4, 4 + 2 * w); }
        for (const [c, a, b] of [[PAL[8], 16, 4], [PAL[8], 4, 16], [PAL[8], 8, 8], [PAL[10], 8, 4], [PAL[10], 4, 8], ['#fff', 4, 4]]) { const w = f % 2 && a !== b ? 4 : 0; block(c, hot - a - w + 4, hy - b - w + 4, 2 * (a + w) - 4, 2 * (b + w) - 4); }
        for (let i = 0; i < 7; i++) { const u = (t * 3.1 + i / 7) % 1, a = Math.sin((Math.floor(t * 3.1 + i / 7) * 7 + i) * 12.9) * 3.1, d = 14 + u * 46; if (u < .8) block(i % 3 ? PAL[9] : PAL[14], snap(hot + Math.cos(a) * d), snap(hy + Math.sin(a) * d), 4, 4); }   // sparks
      }
      if (t > T0 + LEN + .9) { const u = (t - T0 - LEN - .9) % 2.6; if (u < .32) { const x1 = x0 + 3 * k + 2, n = Math.max(2, Math.round((X - x1) / 4)); for (let i = 0; i < n; i++) { const j = snap(Math.sin((i + f) * 5.3) * 7 * (i && i < n - 1 ? 1 : 0)); block(PAL[8], snap(x1 + i * 4), Y + j - 4, 4, 12); block(PAL[10], snap(x1 + i * 4), Y + j, 4, 4); } block('#fff', X - 4, Y - 4, 8, 12); } }   // the spark jumps over
      block('#000', 0, end, W, S.h - end); text(A, 'bitpainter'.slice(0, Math.max(0, Math.floor((t - 1.4) * 14))), 32, name, PAL[10], 8, 4);
    } };
  },
  city(S) {                                                     // four agents walk in, spin up their Gatling guns and paint the town
    const { windows: win, top, ground: g, side, agent } = S.m, H4 = S.h / 4, foot = g + 50, R = (a, b) => a + Math.random() * (b - a);
    const TONES = [null, [PAL[9], PAL[8], PAL[6], PAL[10]], ['#5fe8d0', '#16b89c', '#0a7a68', '#9af5e0'], ['#ffb04a', PAL[13], '#d9600c', '#ffc070'], ['#ff6a58', '#ee3b2e', '#9c1a16', '#ff8d7c'], ['#6cc4ff', '#2f9ff2', '#1a5cb4', '#a4e2ff']];   // roof, left wall, right wall, edge
    const wall = mk(W, S.h), P = wall.getContext('2d'), drops = [...Array(36)].map(() => ({ x: Math.random() * 96 | 0, o: Math.random() * 1000, v: R(380, 540) }));
    const dab = (x, y, c) => { if (x < 0 || x > 95 || y < 0 || y >= H4) return; const f = +side[y][x]; if (f) { P.fillStyle = TONES[c][f - 1]; P.fillRect(x * 4, y * 4, 4, 4); } };
    // two on the street, two on the low roofs, all firing across it. Bullets fly straight on from the barrels: no curves, no gravity
    const D = Math.PI / 180, roofs = g - 280 > top + 4, POST = roofs ? [[20, -100, 1, 7, 20, 170, 300], [308, -100, -1, 7, 20, 84, 214], [0, -280, 1, 1, 22, 120, 310], [328, -236, -1, 3, 25, 74, 264]] : [[20, -100, 1, 7, 20, 170, 300], [308, -100, -1, 7, 20, 84, 214]];
    const guys = POST.map(([x, y, f, lo, hi, a, b], i) => ({ x: x >> 2 << 2, y: (g + y) >> 2 << 2, f, lo: lo * D, hi: hi * D, a, b, i, tilt: lo * D, spin: 0, gap: 0, c: [4, 5, 3, 2][i], go: .95 + (i * 3 % 4) * .13, u: i % 2, dir: i % 2 ? -1 : 1, rest: 0 }));
    let shots = [], runs = [], bits = [], last = 0;
    const sweep = q => { q.dir = q.u > .5 ? -1 : 1; q.c = 1 + (q.c + (Math.random() * 3 | 0)) % 5; q.rest = .35; };
    const hip = q => [q.x + 28, q.y + 60], muzzle = q => { const [x, y] = hip(q), l = q.len || 72; return [x + q.f * Math.cos(q.tilt) * l, y - Math.sin(q.tilt) * l]; };
    function step(dt, t) {
      for (const q of guys) {
        if (t < q.go) continue;
        q.spin = Math.min(1, q.spin + dt * 4); q.rest -= dt; q.firing = q.rest <= 0 && q.spin > .7;
        if (q.firing) { q.u += q.dir * dt / 1.7; if (q.u > 1 || q.u < 0) { q.u = clamp(q.u); sweep(q); } }
        q.tilt = q.lo + (q.hi - q.lo) * q.u;                                                       // the gun swings with the aim, and the bullets leave along it
        if (q.firing && (q.gap -= dt) <= 0) {
          q.gap = .06; const [x, y] = muzzle(q), dx = q.f * Math.cos(q.tilt), dy = -Math.sin(q.tilt); let far = 0;
          for (let n = 0; n < 8 && !far; n++) { const d = (R(q.a, q.b) - x) / dx, X = x + dx * d, Y = y + dy * d; if (+(side[Y >> 2] || '')[X >> 2]) far = d; }
          shots.push({ x, y, dx, dy, d: 0, far: far || Math.min(420, (y - top - 8) / Math.max(.01, -dy)), hit: !!far, c: q.c });
        }
      }
      for (const s of shots) if ((s.d += dt * 950) >= s.far && s.hit) {
        const X = s.x + s.dx * s.far, Y = s.y + s.dy * s.far, x = X >> 2, y = Y >> 2, r = R(1.6, 3.6);
        for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.hypot(i, j) < r + R(-.5, .5)) dab(x + i, y + j, s.c);
        for (let i = 0; i < 4; i++) { const a = R(0, 6.3), f = R(3, 6); dab(Math.round(x + Math.cos(a) * f), Math.round(y + Math.sin(a) * f), s.c); }
        if (Math.random() < .14) runs.push({ x: x + Math.round(R(-r, r)), y, end: y + R(4, 14), v: R(8, 26), c: s.c });
        for (let i = 0; i < 3; i++) bits.push({ x: X, y: Y, vx: R(-150, 150), vy: R(-150, 150), c: s.c, l: .13 });
      }
      shots = shots.filter(s => s.d < s.far);
      for (const d of runs) { const to = Math.min(d.end, d.y + d.v * dt); for (let y = Math.floor(d.y); y <= to; y++) dab(d.x, y, d.c); d.y = to; } runs = runs.filter(d => d.y < d.end).slice(-120);
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; } bits = bits.filter(b => b.l > 0);
    }
    const SKIN = { k: '#000', 1: PAL[1], 4: PAL[4], 5: PAL[5], 6: PAL[6], n: PAL[8], p: PAL[10], G: PAL[2], P: PAL[7], y: PAL[14] };
    const limb = (x0, y0, x1, y1, w, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3); for (const [o, col] of [[4, '#000'], [0, c]]) for (let i = 0; i <= n; i++) block(col, snap(x0 + (x1 - x0) * i / n - w / 2) - o, snap(y0 + (y1 - y0) * i / n - w / 2) - o, w + 2 * o, w + 2 * o); };
    function man(q, t) {
      const inn = clamp((t - q.i % 2 * .08) / .85), walk = inn < 1, off = snap((1 - inn) * (q.x < 170 ? -1 : 1) * 190), pace = Math.floor(t * 9) % 2, kick = q.firing && Math.floor(t * 24) % 2 ? 4 : 0, X = q.x + off - q.f * kick, Y = q.y - (walk && pace ? 4 : 0), f = q.f, tone = TONES[q.c];
      block('#000', X + (f > 0 ? 0 : 36), Y + 28, 20, 44); block(tone[1], X + (f > 0 ? 4 : 40), Y + 32, 12, 36); block(tone[0], X + (f > 0 ? 4 : 40), Y + 32, 4, 36);                                    // the paint, in a tank on the back
      agent.forEach((row, j) => { const wind = j > 13 && j < 25 ? Math.round(Math.sin(t * (walk ? 11 : q.firing ? 15 : 3) + j * .55 + q.i) * (j - 13) / 11) * 4 : 0;
        [...row].forEach((_, i) => { const c = row[f < 0 ? row.length - 1 - i : i]; if (c === '.' || (walk && j > 24 && (i < 7) === !!pace)) return; block(SKIN[c] || '#000', X + i * 4 + wind, Y + j * 4, 4, 4); }); });
      // the gun, turned square by square: motor, ammunition drum, six long barrels held by two rings
      const cx = X + 28, cy = Y + 60, a = q.tilt, cs = Math.cos(a), sn = Math.sin(a), sq = (q.len || 72) / 76, phase = Math.floor(t * (q.spin > .3 ? 26 : 0));
      for (let y = -52; y <= 32; y += 4) for (let x = -32; x <= 84; x += 4) {
        const u = (x * cs - y * sn) / sq, v = x * sn + y * cs, w = Math.abs(v); let c = null;
        if (u > -24 && u < 14 && v > -11 && v < 15) c = v < -7 || v > 11 || u < -20 || u > 10 ? '#000' : v < -3 ? PAL[15] : v < 5 ? PAL[7] : PAL[4];
        else if (u >= 14 && u < 78 && w < 13) { const ring = (u > 34 && u < 40) || (u > 66 && u < 74); c = w > 9 ? (ring || w < 11 ? '#000' : null) : ring ? PAL[14] : u >= 74 ? '#000' : [PAL[15], PAL[2], PAL[7], PAL[2]][(((v + 10) / 4 | 0) + phase) & 3]; }
        if (c) block(c, snap(cx) + f * x - (f < 0 ? 4 : 0), snap(cy) + y, 4, 4);
      }
      const G = (u, v) => [cx + f * (u * cs + v * sn), cy - u * sn + v * cs]; let [hx, hy] = G(24, -14); limb(cx + f * 14, Y + 40, hx, hy - 4, 8, PAL[5]); block(PAL[10], snap(hx) - 4, snap(hy) - 4, 8, 8);        // one hand on the top handle, one behind
      [hx, hy] = G(-14, 4); limb(cx - f * 16, Y + 42, hx, hy, 8, PAL[6]); block(PAL[10], snap(hx) - 4, snap(hy) - 4, 8, 8);
      if (q.firing) { const [mx, my] = muzzle(q), big = Math.floor(t * 30) % 2, at = (u, v, c, n) => block(c, snap(mx + f * (u * cs + v * sn)) - (f < 0 ? n : 0), snap(my - u * sn + v * cs) - 4, n, 8); at(0, 0, '#ffe98a', 12); at(10, 0, PAL[14], 8); if (big) at(18, 0, PAL[13], 12); at(4, -9, PAL[13], 8); at(4, 9, PAL[13], 8); }   // a flash at the muzzle
    }
    return { end: 6, draw(t) {
      for (let n = 0; last < t && n < 400; n++) { const dt = Math.min(1 / 30, t - last); last += dt; step(dt, last); if (dt < .001) break; }
      layer(S, 0);
      win.forEach(([x, y, on, front], i) => { const r = (i * 7919 % 97) / 97, k = Math.floor((t + r * 9) / 3.5); if (t < r * .8) { if (on) block('#000', x, y, 8, 12); } else if (t > 2 && (i * 31 + k * 17) % 23 === 0) block(on ? '#000' : front ? PAL[8] : PAL[6], x, y, 8, 12); });
      A.drawImage(wall, 0, 0);
      icon(16, 64, 3, t); text(A, 'bitpainter', 124, 62, PAL[10], 16, 3); if (t > .4) text(A, 'Paint the town. All of it.', 124, 122, PAL[8]); if (t > .8) text(A, 'Leave no blank cells.', 124, 138, PAL[8]);
      for (const d of drops) block(PAL[6], d.x * 4, snap(top + (d.o + t * d.v) % (foot - top)), 4, 8);
            for (const s of shots) for (let k = 0; k < 7; k++) { const d = Math.min(s.d, s.far) - k * 4, x = snap(s.x + s.dx * d), y = snap(s.y + s.dy * d); if (d > 4) { block('#000', x, y - 4, 4, 12); block(TONES[s.c][k < 3 ? 3 : 1], x, y, 4, 4); } }   // tracers: short, far apart, dead straight
      for (const q of guys) man(q, t);
      for (const b of bits) block(TONES[b.c][1], snap(b.x), snap(b.y), 4, 4);
    } };
  },
  eye(S) {                                                      // an android's eye: a camera shutter, rings, a circuit in the white, and a light that scans it
    const Z = 1.42, bottom = S.m.name - 12, w = 192, h = Math.ceil(bottom / 2), buf = mk(w, h), X = buf.getContext('2d'), I = X.createImageData(w, h), D = new Uint32Array(I.data.buffer);
    const CX = 192, CY = Math.round((bottom + 30) / 2 / 4) * 4, cx = 330, cy = 166, TAU = Math.PI * 2;
    const rgb = c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }, C = PAL.map(rgb), RAMP = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 15].map(i => C[i]);
    const spline = pts => x => { let i = pts.findIndex((q, k) => k < pts.length - 1 && x < pts[k + 1][0]); if (i < 0) i = pts.length - 2; const a = pts[i], b = pts[i + 1], p = pts[Math.max(0, i - 1)], n = pts[Math.min(pts.length - 1, i + 2)], ma = (b[1] - p[1]) / (b[0] - p[0]), mb = (n[1] - a[1]) / (n[0] - a[0]), d = b[0] - a[0], t = clamp((x - a[0]) / d); return (2 * t ** 3 - 3 * t * t + 1) * a[1] + (t ** 3 - 2 * t * t + t) * d * ma + (3 * t * t - 2 * t ** 3) * b[1] + (t ** 3 - t * t) * d * mb; };
    const TOP = spline([[150, 150], [195, 106], [250, 74], [330, 60], [410, 74], [465, 106], [510, 150]]), BOT = spline([[150, 190], [195, 232], [250, 262], [330, 276], [410, 262], [465, 232], [510, 190]]);
    const cols = [...Array(96)].map((_, i) => { const x = (i * 4 + 2 - CX) / Z + cx; return { x, top: (TOP(x) - cy) * Z + CY, bot: (BOT(x) - cy) * Z + CY }; });
    const BOLT = [[36, -196], [348, -196], [36, 196], [348, 196]], CHIP = ['#ee3b2e', '#ff9a1c', '#ffd23c', '#9aff4a', '#04ec04', '#16b89c', '#2f9ff2', '#6a7cf0'], CHIPS = CHIP.map(rgb), CHIPD = ['#6e1410', '#7a3c08', '#7a5c08', '#3c6a10', '#075c08', '#0a5a4c', '#164a86', '#2c3480'].map(rgb);
    // circuit lines in the white of the eye: out from the rings, a bend, a pad
    const wire = new Uint8Array(96 * h), dot = (x, y, v) => { x >>= 2; y >>= 2; if (x >= 0 && x < 96 && y >= 0 && y * 2 < h) wire[y * 96 + x] = v; };
    for (const sx of [-1, 1]) for (const [y0, x1, dy, x2] of [[-52, 156, -20, 190], [-28, 172, -12, 192], [-4, 164, 0, 178], [20, 160, 12, 192], [44, 152, 20, 184]]) { let x = 130, y = y0; for (; x < x1; x += 4) dot(CX + sx * x, CY + y, 1); for (; Math.abs(y - y0) < Math.abs(dy); y += Math.sign(dy) * 4, x += 4) dot(CX + sx * x, CY + y, 1); for (; x < x2; x += 4) dot(CX + sx * x, CY + y, 1); for (const a of [0, 4]) for (const b of [-4, 0, 4]) dot(CX + sx * x + a * sx, CY + y + b, 2); }
    return { end: 4.2, draw(t) {
      let open = ease((t - .15) / .6); const bl = t > 5 ? (t % 5.3) : 9; if (bl < .26) open = Math.abs(bl - .13) / .13;
      const hop = Math.floor(t / 1.7), dart = t > 2.4 ? [Math.sin(hop * 12.7) * 7, Math.sin(hop * 7.3) * 4] : [0, 0], ix = CX + snap(dart[0]), iy = CY + snap(dart[1]);
      const hole = 66 - 60 * (1 - ease((t - .5) / 1)) + Math.sin(t * 1.3) * 2 - (t % 1.7 < .25 && t > 2.4 ? 6 : 0), twist = hole * .012 + .2, spin = Math.floor(t * 8) * .02, scan = CY - 150 + 300 * (.5 - .5 * Math.cos(Math.max(0, t - 1) * 1.5)), lamp = Math.floor(t * 9);
      const nx = [], ny = [], e = []; for (let i = 0; i < 8; i++) { nx.push(Math.cos(i * TAU / 8 + twist)); ny.push(Math.sin(i * TAU / 8 + twist)); }
      for (let j = 0; j < h; j += 2) for (let i = 0; i < 96; i++) {
        const q = cols[i], sx = i * 4 + 2, sy = j * 2 + 2, mid = CY + 20, a = mid + (q.top - mid) * open, b = mid + (q.bot - mid) * open, dx = sx - ix, dy = sy - iy, r = Math.hypot(dx, dy), near = Math.abs(sy - scan); let v, c = 0;
        if (sy < a || sy > b) {                                                                                         // the face: plates, seams and bolts
          const up = sy < a, k = up ? a - sy : sy - b, X0 = sx - CX, Y0 = sy - CY; v = .33 - Math.abs(X0) / 1500 - Math.max(0, Math.abs(Y0) - 120) / 1100 + (up ? .05 : -.03);
          if (k < 7) c = C[0]; else if (k < 12) v = up ? .52 : .64; else if (k > 44 && k <= 48) c = C[0]; else if (k > 48 && k <= 52) v += .14;                                     // the lid's rim, and the ring round it
          else if (k < 44) { v += .05; const n = ((sx + 2) % 64 + 64) % 64; if (n < 4) c = C[0]; else if (n < 8) v += .12; }                                                     // lamellae
          else { const s1 = up ? X0 + 60 : X0 - 60; if (Math.abs(s1) < 2.5) c = C[0]; else if (s1 > 0 && s1 < 7) v += .13; const s2 = Math.abs(Y0) - 226; if (Math.abs(s2) < 2.5) c = C[0]; else if (s2 > 0 && s2 < 7) v += .13;
            for (const [bx, by] of BOLT) { const d = Math.hypot(sx - bx, Y0 - by); if (d < 11) c = d > 7 ? C[0] : Math.abs(sx - bx + Y0 - by) < 3 ? C[0] : C[7]; } }
          v = Math.max(.03, v);
        } else {
          const shade = Math.min(1, .3 + (sy - a) / 60);
          if (r >= 134) { const m = wire[(sy >> 2) * 96 + (sx >> 2)]; if (r < 140) c = C[0]; else if (m) c = m > 1 ? C[8] : C[5]; else v = (.86 - ((sx - CX) / 330) ** 2 * .5) * shade; }
          else if (r > 116) { const an = Math.atan2(dy, dx) / TAU + 1 + spin * .5, n = an * 48 % 1; c = r > 130 || r < 120 ? C[5] : n < .5 ? (Math.floor(an * 48) % 6 ? C[7] : C[10]) : C[0]; }                    // a ring of marks, turning
          else if (r > 112) c = C[0];
          else if (r > 100) { const u = (Math.atan2(dy, dx) / TAU + 1.25) % 1 * 24, n = Math.floor(u); c = u - n < .2 ? C[0] : (lamp - n % 24 + 48) % 24 < 7 || t < .9 + n * .03 ? CHIPD[n / 3 | 0] : CHIPS[n / 3 | 0]; }    // the palette, as small lamps
          else if (r > 96) c = C[0];
          else {                                                                                                        // eight blades that close to the middle
            let most = -99; for (let n = 0; n < 8; n++) { e[n] = dx * nx[n] + dy * ny[n]; if (e[n] > most) most = e[n]; }
            if (most < hole) c = C[0]; else { let n = 0; for (; n < 8; n++) if (e[n] >= hole && e[(n + 1) & 7] < hole) break; n &= 7; const edge = hole - e[(n + 1) & 7]; if (edge < 4.5) c = C[0]; else if (most - hole < 5) c = C[10]; else v = .42 - .2 * (nx[n] * .6 + ny[n] * .8) + (edge < 9 ? .14 : 0); }
          }
          if (sy - a < 9) c = C[1];
          if (r < 134 && dx > -92 && dx < -68 && dy > -80 && dy < -60) c = C[15]; else if (r < 134 && dx > -64 && dx < -56 && dy > -92 && dy < -84) c = C[15];
          if (t > 1 && near < 2.5) c = C[10]; else if (t > 1 && near < 11) { if (c === C[0]) c = C[4]; else if (!c) v += .16; }                                                                // the light passes
        }
        let c2 = c; if (!c) { const k = clamp(v, 0, .999) * 10, n = Math.floor(k), f = k - n; c = RAMP[n]; c2 = RAMP[n + 1]; if (f < .33) c2 = c; else if (f > .67) c = c2; }
        const o = j * w + i * 2; D[o] = D[o + w + 1] = c; D[o + 1] = D[o + w] = c2;
      }
      X.putImageData(I, 0, 0); block('#000', 0, 0, W, S.h); A.imageSmoothingEnabled = false; A.drawImage(buf, 0, 0, W, h * 2);
      if (open > .7) B.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#' && y < (t - 1.2) * 20) block('#fff', ix - 26 + x * 8, iy - 40 + y * 8, 8, 8); }));             // the b, seen in the pupil
      if (Math.floor(t * 1.6) % 2) { block(PAL[14], 32, snap(CY - 172), 12, 8); } else block(PAL[12], 32, snap(CY - 172), 12, 8);
      block('#000', 0, bottom, W, S.h - bottom); text(A, 'bitpainter'.slice(0, Math.max(0, Math.floor((t - .9) * 16))), 32, S.m.name, PAL[10], 8, 4);
    } };
  },
};

// ---- the stage
const OWN = ['bios-b', 'bios-badge', 'rain', 'hand', 'city', 'eye'], LAYERED = ['hand', 'city'];
const ROWS = [68, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116];      // screen heights there are pictures for, in rows of 8 (48 columns)
const PROMPT = { city: 'INSERT COIN', rain: 'TAP TO ENTER', hand: 'TAP TO CONNECT', eye: 'TAP TO BEGIN', ...Object.fromEntries(BP_TOWERS.NAMES.map(n => [n, 'TAP TO BEGIN'])) };
const stills = {};

/** An upright phone: narrow, tall, and worked with a finger. A narrow window on a desktop doesn't count. */
const fits = () => innerWidth < 600 && innerHeight >= innerWidth * 1.4 && matchMedia('(pointer: coarse)').matches;
const rowsNow = () => { const want = innerHeight / innerWidth * 48; return ROWS.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a); };

/** The still layers for one height: { hand, city }. The file calls layers(). */
function load(rows) {
    return stills[rows] ??= new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = `js/phone/${rows}.js` + new URL(document.querySelector('script[src*="js/phonetitles.js"]').src).search;
        s.onload = () => layers[rows] ? ok(layers[rows]) : no(new Error('empty'));
        s.onerror = () => { delete stills[rows]; s.remove(); no(new Error('not loaded: ' + s.src)); };
        document.head.append(s);
    });
}
const layers = {};

/** The data towers have a canvas of their own (js/towers.js). */
function towers(name, S) {
    const p = BP_TOWERS.open(name, true, S.h);
    return { end: 9, draw(t) { p.draw(t); A.drawImage(p.canvas, 0, 0); } };
}

/** Gets one ready: { name, rows, draw(ctx, t, opt) }. Rejects if its picture can't be loaded. */
async function open(name) {
    F8 ??= decodeFont(BP_FONTS['IBM CGA 8x8'].data); F16 ??= decodeFont(BP_FONTS['IBM VGA 8x16'].data);
    const rows = rowsNow(), S = { img: null, h: rows * 8, m: { name: rows * 8 - 196 } };
    if (LAYERED.includes(name)) {
        S.m = (await load(rows))[name];
        S.img = new Image(); S.img.src = 'data:image/png;base64,' + S.m.png; await S.img.decode();
    }
    art.width = W; art.height = S.h;
    const p = BP_TOWERS.NAMES.includes(name) ? towers(name, S) : PLAY[name](S);
    return { name, rows, end: p.end + 0.2, prompt: PROMPT[name] || 'Press Enter to Continue', draw(ctx, t, opt) {
        const c = ctx.canvas; p.draw(t);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(art, 0, 0, c.width, c.height);
        return lines(ctx, name, t, opt);
    } };
}

/** The lines at the bottom, in screen pixels. d: screen pixels per CSS pixel. Returns the boxes of the two buttons. */
function lines(out, name, t, { d, credit, sound, still, hover }) {
    const P = out.canvas.width, Q = out.canvas.height, s = Math.max(1, Math.floor(P / 280)), c = Math.max(1, Math.round(P * .7 / 88)), halo = 2 * d;
    const put = (str, x, y, k, col) => { for (const [a, b] of [[-halo, 0], [halo, 0], [0, -halo], [0, halo], [-halo, -halo], [halo, halo], [-halo, halo], [halo, -halo]]) text(out, str, x + a, y + b, '#000', 8, k); text(out, str, x, y, col, 8, k); };
    const game = name === 'city', bios = name.startsWith('bios'), str = bios ? 'Press  Enter  to Continue' : PROMPT[name];          // coins are for the games
    const z = bios ? Math.max(1, Math.floor(P * .86 / 200)) : c, fh = bios ? 16 : 8, X = Math.round((P - str.length * 8 * z) / 2), Y = Math.round(Q - 134 * d);   // whole pixels: part sizes left slivers between the letters' dots on iPhones
    if (bios || still || credit || t % 1 < .75) { if (!bios) for (const [a, b] of [[-halo, 0], [halo, 0], [0, -halo], [0, halo]]) text(out, str, X + a, Y + b, '#000', 8, z); text(out, str, X, Y, bios ? PAL[10] : PAL[14], fh, z); }
    if (bios) {                                                // Enter is drawn as a key that goes down and up, so it asks for a tap
        const down = credit || (!still && t % 1 >= .75), kx = Math.round(X + 50 * z), ky = Math.round(Y - 4 * z), kw = Math.round(52 * z), kh = Math.round(24 * z), lip = Math.round(4 * z), o = down ? lip : 0;
        out.fillStyle = '#000'; out.fillRect(kx, ky, kw, kh + lip); out.fillStyle = PAL[5]; out.fillRect(kx, ky + lip, kw, kh);
        out.fillStyle = down ? PAL[8] : PAL[10]; out.fillRect(kx, ky + o, kw, kh); text(out, 'Enter', X + 56 * z, Y + o, '#000', 16, z);
    }
    const label = `♪ SOUND ${sound ? 'ON' : 'OFF'}`, sx = (P - 80 * s) >> 1, sy = Q - (bios ? 82 : 92) * d;
    put(label, sx, sy, s, hover === 'sound' ? PAL[14] : !sound ? PAL[7] : bios ? PAL[8] : '#fff');
    if (game) { put('(C) 1993 X0PTIS', 16 * d, Q - 56 * d, s, PAL[7]); put('CREDIT 0' + credit, P - 16 * d - 72 * s, Q - 56 * d, s, credit ? PAL[14] : PAL[7]); }
    else if (!bios) put('(C) 1993 X0PTIS', (P - 120 * s) >> 1, Q - 56 * d, s, PAL[7]);
    return { coin: { x: X, y: Y - 8 * d, w: str.length * 8 * z, h: fh * z + 12 * d }, sound: { x: sx - 16 * d, y: sy - 8 * d, w: 80 * s + 32 * d, h: 8 * s + 18 * d } };
}

return { get NAMES() { return BP_TOWERS.ok() ? [...OWN, ...BP_TOWERS.NAMES] : OWN; }, fits, rowsNow, open, layers };
})();
