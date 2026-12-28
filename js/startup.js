// The start: a title screen (edit, preferences turns it off), and the canvas that invites you to draw.
// setupStartup() is called at the end of init() in app.js.
'use strict';

// ------------------------------------------------------------------ 1. the title screen
// One of the title screens at random (the green ones, or BitPainter DOS in one of its colors), in whole screen pixels over the entire window.
// INSERT COIN or the screen's own line (or a click anywhere, or any key) starts; that click is also what browsers want before
// they allow sound. The switch in the bottom line chooses sound or silence.
// The green ones move: js/titlemotion.js. The data towers are drawn live: js/towers.js. Upright phones get title screens of their own, moving ones that fill the screen: js/phonetitles.js.
const title = { art: null, colors: null, sound: true, credit: 0, blink: 0, hover: '', timer: 0, last: '', phone: null, t0: 0, prompt: '', light: null, motion: null };

/** A piece as a canvas, one art pixel per pixel, without the lines in skip. */
function pieceCanvas(doc, skip = []) {
    const f = BP_FONTS[doc.meta.font], bits = decodeFont(f.data), c = document.createElement('canvas');
    c.width = doc.w * f.w; c.height = doc.h * f.h;
    const ctx = c.getContext('2d');
    for (let y = 0; y < doc.h; y++) for (let x = 0; x < doc.w; x++) {
        const cell = doc.get(x, y), blank = skip.includes(y);
        ctx.fillStyle = doc.meta.palette[blank ? 0 : cell.bg]; ctx.fillRect(x * f.w, y * f.h, f.w, f.h);
        if (!blank) glyphBits(ctx, bits, f, cell.ch, doc.meta.palette[cell.fg], x * f.w, y * f.h, 1);
    }
    return c;
}
function glyphBits(ctx, bits, f, code, color, px, py, s) {
    const X = i => Math.round(px + i * s), Y = i => Math.round(py + i * s);   // sharp edges at part scales too
    ctx.fillStyle = color;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        if (bits[code * f.h + y] & (0x80 >> x)) ctx.fillRect(X(x), Y(y), X(x + 1) - X(x), Y(y + 1) - Y(y));
    }
}

function titleLayout() {
    const d = dpr(), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    const fit = Math.min(w / 640, h / 400), whole = Math.max(1, Math.floor(fit));
    // Whole screen pixels, unless that leaves a phone's screen half empty: its pixels are too fine to see the difference.
    const s = fit < 1 || (d >= 2 && whole < fit * 0.8) ? fit : whole;
    const L = { d, w, h, s, x: Math.floor((w - 640 * s) / 2), y: Math.floor((h - 400 * s) / 2) };
    // t: screen pixels per pixel of the text. The lines' places are in screen pixels.
    Object.assign(L, { t: s, left: L.x, right: L.x + 640 * s, coin: L.y + 362 * s, sound: L.y + 388 * s, foot: L.y + 388 * s });
    if (w < 600 * d && h > w * 1.2) {                          // upright phone: the art across the screen, bigger text under it
        const t = L.t = Math.max(1, Math.floor(w / 280)), art = 368 * s;
        L.foot = h - 8 * t - 36 * d;                           // clear of the home bar
        L.y = Math.max(0, Math.floor((L.foot - art - 60 * t) / 2));
        L.coin = Math.floor(L.y + art + 14 * t); L.sound = L.coin + 36 * t;
        L.left = 0; L.right = w;
    }
    return L;
}

/** The art at the layout's scale. Part scales shrink a whole-scale copy, which keeps the pixels even. */
function titleArt(s) {
    const art = title.motion ? title.motion.canvas : title.art;
    if (s === Math.floor(s)) return art;
    const k = Math.ceil(s), kept = title.big && title.big.of === art && title.big.k === k;
    if (kept && !title.motion) return title.big.c;
    const c = kept ? title.big.c : document.createElement('canvas'), ctx = c.getContext('2d');
    if (!kept) { c.width = 640 * k; c.height = 400 * k; }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art, 0, 0, c.width, c.height);
    title.big = { of: art, k, c };
    return c;
}

/** Where light runs over a title screen: the b or the name, from 160 x 90 bits, as a white shape. */
function titleLight(demo) {
    if (!demo.light) return null;
    const bits = atob(demo.light), mask = document.createElement('canvas'), band = document.createElement('canvas'), ctx = mask.getContext('2d');
    mask.width = band.width = 640; mask.height = band.height = 360;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 160 * 90; i++) if (bits.charCodeAt(i >> 3) & (0x80 >> (i & 7))) ctx.fillRect(i % 160 * 4, Math.floor(i / 160) * 4, 4, 4);
    return { mask, band, white: demo.white };
}
/** How far the light is now, in art pixels, or null between two runs. */
function lightAt() {
    if (!title.light || title.credit || stillMotion()) return null;
    const t = (performance.now() - title.t0) / 1000 % 6 - 1.2;
    return t < 0 || t > 1.5 ? null : t / 1.5 * 900 - 40;
}
function drawLight(ctx, L, at) {
    const { mask, band, white } = title.light, b = band.getContext('2d');
    b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, 640, 360);
    b.fillStyle = title.colors[white ? 9 : 7];
    for (let y = 0; y < 360; y += 8) b.fillRect(Math.round((at - y / 2) / 8) * 8, y, 40, 8);
    b.globalCompositeOperation = 'destination-in'; b.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = white ? 'multiply' : 'lighter';
    ctx.drawImage(band, L.x, L.y, 640 * L.s, 360 * L.s);
    ctx.globalCompositeOperation = 'source-over';
}

function drawTitle() {
    if (title.phone) { drawPhoneTitle(); return; }
    const L = titleLayout(), c = $('title').querySelector('canvas'), ctx = c.getContext('2d');
    if (c.width !== L.w || c.height !== L.h) { c.width = L.w; c.height = L.h; }
    const art = titleArt(L.s);
    ctx.imageSmoothingEnabled = L.s !== Math.floor(L.s); ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, L.w, L.h);
    ctx.drawImage(art, L.x, L.y, 640 * L.s, 400 * L.s);
    const at = lightAt();
    if (at !== null) drawLight(ctx, L, at);
    const f = BP_FONTS['IBM CGA 8x8'], bits = decodeFont(f.data), map = uniMap('IBM CGA 8x8');
    /** Text at screen pixels, k times the normal size; returns its box. inverse: lit up. */
    const text = (str, x, y, k, color, inverse) => {
        const s = L.t, box = { x, y, w: str.length * 8 * k * s, h: 8 * k * s };
        if (inverse) { ctx.fillStyle = color; ctx.fillRect(box.x - 8 * s, box.y - 3 * s, box.w + 16 * s, box.h + 5 * s); }
        [...str].forEach((ch, i) => glyphBits(ctx, bits, f, map.get(ch) ?? 32, inverse ? '#000' : color, box.x + i * 8 * k * s, box.y, k * s));
        return box;
    };
    const [wet, gray] = [title.colors[14], title.colors[7]];
    const lit = title.hover === 'coin' && !title.credit;
    const coin = title.prompt, mid = (L.left + L.right) / 2, cx = mid - coin.length * 8 * L.t;
    if (lit || title.credit || title.blink % 4 !== 3) text(coin, cx, L.coin, 2, wet, lit);
    place($('title-coin'), { x: cx - 8 * L.t, y: L.coin - 3 * L.t, w: (coin.length * 16 + 16) * L.t, h: 21 * L.t });
    text('(C) 1993 X0PTIS', L.left + 16 * L.t, L.foot, 1, gray);
    if (coin === 'INSERT COIN') text('CREDIT 0' + title.credit, L.right - 88 * L.t, L.foot, 1, title.credit ? wet : gray);
    const sound = `♪ SOUND ${title.sound ? 'ON' : 'OFF'}`;
    place($('title-sound'), text(sound, mid - 5 * 8 * L.t, L.sound, 1, title.hover === 'sound' ? wet : title.sound ? title.colors[15] : gray));
    function place(b, r) {
        const m = b.id === 'title-sound' ? (L.sound === L.foot ? 6 : 10) * L.t : 0;       // a bit of room round the small one
        Object.assign(b.style, { left: (r.x - m) / L.d + 'px', top: (r.y - m) / L.d + 'px', width: (r.w + 2 * m) / L.d + 'px', height: (r.h + 2 * m) / L.d + 'px' });
    }
}

/** A phone's title screen, at this moment. While its picture is still loading the screen is black. */
function drawPhoneTitle() {
    const c = $('title').querySelector('canvas'), ctx = c.getContext('2d'), d = dpr(), k = Math.min(3, d) / d;
    const w = Math.round(innerWidth * d * k), h = Math.round(innerHeight * d * k), p = title.phone;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    if (!p.draw) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); return; }
    const still = stillMotion(), t = still ? p.end : Math.max(0, (performance.now() - title.t0) / 1000);
    const at = p.draw(ctx, t, { d: d * k, credit: title.credit, sound: title.sound, still, hover: title.hover });
    for (const [id, r] of [['title-coin', at.coin], ['title-sound', at.sound]]) {
        Object.assign($(id).style, { left: r.x / d / k + 'px', top: r.y / d / k + 'px', width: r.w / d / k + 'px', height: r.h / d / k + 'px' });
    }
}

/** Any of the phone's title screens but the last one. Without a network, one that needs no picture. */
async function startPhoneTitle(name) {
    const mine = title.phone = { name }, box = $('title');
    drawTitle();
    let p;
    try { p = await BP_PHONE.open(name); } catch (e) { BP_LOG('title', name, String(e)); p = await BP_PHONE.open('rain'); }
    if (title.phone !== mine || box.hidden || title.credit) return;
    title.phone = p; title.t0 = performance.now();
    $('title-coin').setAttribute('aria-label', p.prompt + ': start painting');
    drawTitle();
    if (stillMotion()) return;
    const tick = () => {
        if (title.phone !== p || box.hidden || title.credit) return;
        if (document.documentElement.classList.contains('booting') || getComputedStyle($('small-screen')).display !== 'none') title.t0 = performance.now();   // nobody sees it yet
        else drawTitle();
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

/** The title screens for desktops: the ones among the demos, and the data towers where the machine can draw them. */
function deskTitles() {
    const all = BP_DEMOS.filter(d => d.title || d.name === 'BitPainter DOS');
    return BP_TOWERS.ok() ? [...all, ...BP_TOWERS.NAMES.map(name => ({ name, towers: true, prompt: 'CLICK TO BEGIN' }))] : all;
}
/** Any title screen but the last one shown, also after a reload. */
function pickTitle(all = deskTitles()) {
    const KEY = 'bitpainter.lastTitle';
    let last = title.last;
    try { last = localStorage.getItem(KEY) || last; } catch (e) { /* ignore */ }
    const rest = all.filter(d => d.name !== last), pick = rest[Math.floor(Math.random() * rest.length)];
    title.last = pick.name;
    try { localStorage.setItem(KEY, pick.name); } catch (e) { /* ignore */ }
    return pick;
}

function showTitle() {
    const phone = BP_PHONE.fits();
    let heard = null;
    try { heard = localStorage.getItem('bitpainter.sound'); } catch (e) { /* ignore */ }
    Object.assign(title, { sound: heard !== '0', credit: 0, blink: 0, hover: '', phone: null });
    if (!phone) {
        let pick = pickTitle(), towers = null;
        if (pick.towers) { try { towers = BP_TOWERS.open(pick.name, false, 400); } catch (e) { BP_LOG('title', pick.name, String(e)); pick = pickTitle(); } }
        if (towers) {
            if (stillMotion()) towers.draw(9);
            Object.assign(title, { art: towers.canvas, colors: BP_DEMOS.find(d => d.title).doc.meta.palette, prompt: pick.prompt, light: null, motion: stillMotion() ? null : towers, t0: performance.now() });
        } else {
            const doc = docFromJSON(JSON.stringify(demoVersion(pick)));
            Object.assign(title, { art: pieceCanvas(doc, [46, 47, 48, 49]), colors: doc.meta.palette, prompt: pick.prompt || 'INSERT COIN', light: titleLight(pick), t0: performance.now() });
            title.motion = stillMotion() ? null : BP_MOTION.open(pick, doc, title.art);
        }
        const said = title.prompt.toLowerCase();
        $('title-coin').setAttribute('aria-label', said[0].toUpperCase() + said.slice(1) + ': start painting');
    }
    const box = $('title');
    box.classList.remove('melting');
    box.hidden = false;
    clearInterval(title.timer);
    if (phone) startPhoneTitle(pickTitle(BP_PHONE.NAMES.map(name => ({ name }))).name);
    else if (!stillMotion()) { title.timer = setInterval(() => { title.blink++; if (!title.motion) drawTitle(); }, 250); runTitle(); }
    labelSound(); drawTitle();
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (!box.hidden) $('title-coin').focus({ preventScroll: true }); })));
}
/** Redraws a title screen that moves 20 times a second (the data towers 30), and one that doesn't only while the light runs. */
function runTitle() {
    const mine = title.art, box = $('title');
    if (!title.motion && !title.light) return;
    let last = 0, was = false;
    const tick = now => {
        if (title.art !== mine || title.phone || box.hidden || title.credit) return;
        const on = lightAt() !== null;
        if ((title.motion || on || was) && now - last > (title.motion && title.motion.gap || 45)) {
            last = now; was = on;
            if (title.motion) title.motion.draw((now - title.t0) / 1000);
            drawTitle();
        }
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}
function labelSound() {
    $('title-sound').setAttribute('aria-label', 'Sound'); $('title-sound').setAttribute('aria-pressed', title.sound);
    $('title-sound').title = 'Sound on or off (S)';
}
function flipSound() {
    title.sound = !title.sound;
    BP_SOUND.enabled = title.sound;                            // remembered for the next visit
    if (window.drawSoundIcon) drawSoundIcon();
    labelSound(); drawTitle();
}

function insertCoin() {
    const box = $('title');
    if (box.hidden || title.credit) return;
    title.credit = 1;
    clearInterval(title.timer);
    BP_SOUND.enabled = title.sound;
    if (window.drawSoundIcon) drawSoundIcon();
    if (title.sound) { BP_SOUND.play((title.phone ? title.phone.name === 'city' : title.prompt === 'INSERT COIN') ? 'coin' : 'enter'); BP_SOUND.announce(); }
    drawTitle();
    canvasFocus();
    const done = () => { box.hidden = true; BP_TOWERS.close(); BP_SOUND.boot(); startGhost(); };
    if (stillMotion()) { setTimeout(done, 300); return; }
    setTimeout(() => meltTitle(done), 250);                    // long enough to see CREDIT 01
}

/** The whole title screen runs down the window like wet paint, with the editor behind it. */
function meltTitle(done) {
    const box = $('title'), c = box.querySelector('canvas'), ctx = c.getContext('2d'), L = titleLayout();
    const old = document.createElement('canvas');
    old.width = c.width; old.height = c.height; old.getContext('2d').drawImage(c, 0, 0);
    box.classList.add('melting');                              // clicks already reach the editor
    const px = Math.max(1, Math.round(L.s)), sw = 2 * px, n = Math.ceil(c.width / sw), offs = [];
    let o = Math.random() * 0.25;
    for (let i = 0; i < n; i++) { o = Math.max(0, Math.min(0.3, o + (Math.random() - 0.5) * 0.07)); offs.push(o); }
    const t0 = performance.now(), T = 1.0;
    const tick = now => {
        const t = Math.max(0, (now - t0) / 1000 / T);
        if (t >= 1) { done(); return; }
        ctx.clearRect(0, 0, c.width, c.height);
        for (let i = 0; i < n; i++) {
            const p = Math.max(0, Math.min(1, (t - offs[i]) / 0.7)), dy = Math.round(p * p * c.height / px) * px;
            if (dy < c.height) ctx.drawImage(old, i * sw, 0, sw, c.height - dy, i * sw, dy, sw, c.height - dy);
        }
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ 2. the canvas that invites you in
// Until the mouse reaches the art, a ghost brush draws in the empty box and its trail fades again. It is
// only an overlay: nothing of it lands in the art or in undo.
const GHOST_BOXES = { 80: { x: 3, y: 12, w: 48, h: 11 }, 46: { x: 2, y: 18, w: 42, h: 8 } };   // the inside of the frame, in cells, on the canvas that wide: 46 is the phone's
let ghost = null;
function startGhost() {
    stopGhost();
    if (state.doc.meta.title !== START.demo || state.undo.length) return;   // never over someone's own work
    const GHOST_BOX = GHOST_BOXES[state.doc.w];
    if (!GHOST_BOX) return;                                    // resized: the box could be anywhere
    const c = document.createElement('canvas'), path = [], mid = (GHOST_BOX.h - 1) / 2;
    c.id = 'ghost'; c.setAttribute('aria-hidden', 'true');
    c.width = GHOST_BOX.w * CW; c.height = GHOST_BOX.h * CH;
    $('canvas-wrap').append(c);
    // a loose double loop, like a signature
    for (let i = 0; i <= 600; i++) {
        const t = i / 600, x = Math.round(6 + t * (GHOST_BOX.w - 14) + 5 * Math.sin(t * 6 * Math.PI)), y = Math.round(mid - 0.72 * mid * Math.cos(t * 6 * Math.PI) * (1 - t * 0.35));
        const last = path[path.length - 1];
        if (!last || last[0] !== x || last[1] !== y) path.push([x, y]);
    }
    const still = stillMotion(), ctx = c.getContext('2d'), STEP = 45, TAIL = 26, REST = 30;
    const put = () => {                                        // over the box, at whatever zoom the art has
        const a = overlay.getBoundingClientRect(), w = $('canvas-wrap').getBoundingClientRect(), k = a.width / state.doc.w, m = a.height / state.doc.h;
        Object.assign(c.style, { left: a.left - w.left + GHOST_BOX.x * k + 'px', top: a.top - w.top + GHOST_BOX.y * m + 'px', width: GHOST_BOX.w * k + 'px', height: GHOST_BOX.h * m + 'px' });
    };
    const draw = () => {
        if (state.doc.meta.title !== START.demo || state.undo.length) { stopGhost(); return; }
        put();
        const head = still ? path.length - 1 : Math.floor((performance.now() - ghost.t0) / STEP) % (path.length + TAIL + REST);
        ctx.clearRect(0, 0, c.width, c.height);
        for (let i = still ? 0 : Math.max(0, head - TAIL); i <= Math.min(head, path.length - 1); i++) {
            const age = still ? TAIL / 2 : head - i;
            const color = age < 9 ? 14 : age < 18 ? 6 : 8;     // cools down through the palette, no see-through
            drawGlyph(ctx, state.glyph, color, null, path[i][0] * CW, path[i][1] * CH);
        }
    };
    ghost = { c, t0: performance.now(), timer: still ? 0 : setInterval(draw, STEP) };
    draw();
}
function stopGhost() {
    if (!ghost) return;
    clearInterval(ghost.timer); ghost.c.remove(); ghost = null;
}

function setupStartup() {
    const box = $('title');
    $('title-coin').addEventListener('click', e => { e.stopPropagation(); insertCoin(); });
    $('title-sound').addEventListener('click', e => { e.stopPropagation(); flipSound(); });
    box.addEventListener('click', insertCoin);
    for (const [id, name] of [['title-coin', 'coin'], ['title-sound', 'sound']]) {
        $(id).addEventListener('pointerenter', () => { title.hover = name; drawTitle(); });
        $(id).addEventListener('pointerleave', () => { title.hover = ''; drawTitle(); });
        $(id).addEventListener('focus', () => { if ($(id).matches(':focus-visible') && name === 'sound') { title.hover = name; drawTitle(); } });
        $(id).addEventListener('blur', () => { title.hover = ''; if (!title.credit) drawTitle(); });
    }
    window.addEventListener('resize', () => {
        if (box.hidden || title.credit) return;
        const p = title.phone;
        if (BP_PHONE.fits() !== !!p) showTitle();              // turned on its side, or upright again
        else if (p && p.draw && p.rows !== BP_PHONE.rowsNow()) startPhoneTitle(p.name);
        else drawTitle();
    });
    // any key inserts the coin, S flips the sound; keys don't reach the editor while this is up
    window.addEventListener('keydown', e => {
        if (box.hidden || title.credit || getComputedStyle($('small-screen')).display !== 'none') return;
        if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Shift|Control|Alt|Meta|Tab)$/.test(e.key)) { e.stopPropagation(); return; }
        e.stopPropagation(); e.preventDefault();
        if (e.repeat) return;
        if (e.key.toLowerCase() === 's' || (document.activeElement === $('title-sound') && (e.key === 'Enter' || e.key === ' '))) flipSound();
        else insertCoin();
    }, true);
    overlay.addEventListener('pointerenter', stopGhost);
    overlay.addEventListener('pointerdown', stopGhost);
    window.addEventListener('keydown', () => { if (box.hidden) stopGhost(); });
    // Without the title screen: straight to the canvas, with the usual short intro.
    if (titleAtStart.on) showTitle();
    else requestAnimationFrame(() => { canvasIntro(); setTimeout(startGhost, stillMotion() ? 0 : 1700); });
}
