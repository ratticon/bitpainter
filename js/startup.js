// The start: a title screen (edit, preferences turns it off), and the canvas that invites you to draw.
// setupStartup() is called at the end of init() in app.js.
'use strict';

// ------------------------------------------------------------------ preferences (the menu is in menu.js)
function readPref(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function writePref(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* ignore */ } }

/** Transitions, melting, blinking. Until someone chooses, the system's reduced motion setting decides. */
const screenEffects = {
    choice: readPref('bitpainter.effects'),
    get on() { return this.choice ? this.choice === '1' : !matchMedia('(prefers-reduced-motion: reduce)').matches; },
    flip() { this.choice = this.on ? '0' : '1'; writePref('bitpainter.effects', this.choice); },
};
const stillMotion = () => !screenEffects.on;

/** Start with the last session on the canvas instead of the startup canvas? Off, unless someone turns it on. */
const reopenLast = {
    on: readPref('bitpainter.reopen') === '1',
    flip() { this.on = !this.on; writePref('bitpainter.reopen', this.on ? '1' : '0'); },
};

/** Does bitpainter start with a title screen? On, unless someone turned it off here or on the old welcome screen. */
const titleAtStart = {
    on: readPref('bitpainter.title') === 'show' || (readPref('bitpainter.title') !== 'skip' && readPref('bitpainter.splash') !== 'skip'),
    flip() { this.on = !this.on; writePref('bitpainter.title', this.on ? 'show' : 'skip'); },
};

// ------------------------------------------------------------------ 1. the title screen
// One of the title screens at random (the green ones, or BitPainter DOS in one of its colors), in whole screen pixels over the entire window.
// INSERT COIN (or a click anywhere, or any key) starts; that click is also what browsers want before
// they allow sound. The switch in the bottom line chooses sound or silence.
const title = { art: null, colors: null, sound: true, credit: 0, blink: 0, hover: '', timer: 0, last: '' };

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
    ctx.fillStyle = color;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        if (bits[code * f.h + y] & (0x80 >> x)) ctx.fillRect(px + x * s, py + y * s, s, s);
    }
}

function titleLayout() {
    const d = dpr(), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    const s = Math.max(1, Math.floor(Math.min(w / 640, h / 400)));
    return { d, w, h, s, x: Math.floor((w - 640 * s) / 2), y: Math.floor((h - 400 * s) / 2) };
}

function drawTitle() {
    const L = titleLayout(), c = $('title').querySelector('canvas'), ctx = c.getContext('2d');
    if (c.width !== L.w || c.height !== L.h) { c.width = L.w; c.height = L.h; }
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, L.w, L.h);
    ctx.drawImage(title.art, L.x, L.y, 640 * L.s, 400 * L.s);
    const f = BP_FONTS['IBM CGA 8x8'], bits = decodeFont(f.data), map = uniMap('IBM CGA 8x8');
    /** Text at art pixels, k times the normal size; returns its box. inverse: lit up. */
    const text = (str, x, y, k, color, inverse) => {
        const s = L.s, box = { x: L.x + x * s, y: L.y + y * s, w: str.length * 8 * k * s, h: 8 * k * s };
        if (inverse) { ctx.fillStyle = color; ctx.fillRect(box.x - 8 * s, box.y - 3 * s, box.w + 16 * s, box.h + 5 * s); }
        [...str].forEach((ch, i) => glyphBits(ctx, bits, f, map.get(ch) ?? 32, inverse ? '#000' : color, box.x + i * 8 * k * s, box.y, k * s));
        return box;
    };
    const [wet, gray] = [title.colors[14], title.colors[7]];
    const lit = title.hover === 'coin' && !title.credit;
    const coin = 'INSERT COIN', cx = (640 - coin.length * 16) / 2;
    if (lit || title.credit || title.blink % 4 !== 3) text(coin, cx, 362, 2, wet, lit);
    place($('title-coin'), { x: L.x + (cx - 8) * L.s, y: L.y + 359 * L.s, w: (coin.length * 16 + 16) * L.s, h: 21 * L.s });
    text('(C) 1993 X0PTIS', 16, 388, 1, gray);
    text('CREDIT 0' + title.credit, 552, 388, 1, title.credit ? wet : gray);
    const sound = `♪ SOUND ${title.sound ? 'ON' : 'OFF'}`, sx = 320 - 5 * 8;
    place($('title-sound'), text(sound, sx, 388, 1, title.hover === 'sound' ? wet : title.sound ? title.colors[15] : gray));
    function place(b, r) {
        const m = b.id === 'title-sound' ? 6 * L.s : 0;       // a bit of room round the small one
        Object.assign(b.style, { left: (r.x - m) / L.d + 'px', top: (r.y - m) / L.d + 'px', width: (r.w + 2 * m) / L.d + 'px', height: (r.h + 2 * m) / L.d + 'px' });
    }
}

/** Any title screen but the last one shown, also after a reload. */
function pickTitle() {
    const KEY = 'bitpainter.lastTitle', all = BP_DEMOS.filter(d => d.title || d.name === 'BitPainter DOS');
    let last = title.last;
    try { last = localStorage.getItem(KEY) || last; } catch (e) { /* ignore */ }
    const rest = all.filter(d => d.name !== last), pick = rest[Math.floor(Math.random() * rest.length)];
    title.last = pick.name;
    try { localStorage.setItem(KEY, pick.name); } catch (e) { /* ignore */ }
    return pick;
}

function showTitle() {
    const demo = pickTitle(), doc = docFromJSON(JSON.stringify(demoVersion(demo)));
    let heard = null;
    try { heard = localStorage.getItem('bitpainter.sound'); } catch (e) { /* ignore */ }
    Object.assign(title, { art: pieceCanvas(doc, [46, 47, 48, 49]), colors: doc.meta.palette, sound: heard !== '0', credit: 0, blink: 0, hover: '' });
    const box = $('title');
    box.classList.remove('melting');
    box.hidden = false;
    clearInterval(title.timer);
    if (!stillMotion()) title.timer = setInterval(() => { title.blink++; drawTitle(); }, 250);
    labelSound(); drawTitle();
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (!box.hidden) $('title-coin').focus({ preventScroll: true }); })));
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
    if (title.sound) { BP_SOUND.play('coin'); BP_SOUND.announce(); }
    drawTitle();
    canvasFocus();
    const done = () => { box.hidden = true; BP_SOUND.boot(); startGhost(); };
    if (stillMotion()) { setTimeout(done, 300); return; }
    setTimeout(() => meltTitle(done), 250);                    // long enough to see CREDIT 01
}

/** The whole title screen runs down the window like wet paint, with the editor behind it. */
function meltTitle(done) {
    const box = $('title'), c = box.querySelector('canvas'), ctx = c.getContext('2d'), L = titleLayout();
    const old = document.createElement('canvas');
    old.width = c.width; old.height = c.height; old.getContext('2d').drawImage(c, 0, 0);
    box.classList.add('melting');                              // clicks already reach the editor
    const sw = 2 * L.s, n = Math.ceil(c.width / sw), offs = [];
    let o = Math.random() * 0.25;
    for (let i = 0; i < n; i++) { o = Math.max(0, Math.min(0.3, o + (Math.random() - 0.5) * 0.07)); offs.push(o); }
    const t0 = performance.now(), T = 1.0;
    const tick = now => {
        const t = Math.max(0, (now - t0) / 1000 / T);
        if (t >= 1) { done(); return; }
        ctx.clearRect(0, 0, c.width, c.height);
        for (let i = 0; i < n; i++) {
            const p = Math.max(0, Math.min(1, (t - offs[i]) / 0.7)), dy = Math.round(p * p * c.height / L.s) * L.s;
            if (dy < c.height) ctx.drawImage(old, i * sw, 0, sw, c.height - dy, i * sw, dy, sw, c.height - dy);
        }
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ 2. the canvas that invites you in
// Until the mouse reaches the art, a ghost brush draws in the empty box and its trail fades again. It is
// only an overlay: nothing of it lands in the art or in undo.
const GHOST_BOX = { x: 3, y: 12, w: 48, h: 11 };                    // the inside of the frame, in cells
let ghost = null;
function startGhost() {
    stopGhost();
    if (state.doc.meta.title !== START.demo || state.undo.length) return;   // never over someone's own work
    const c = document.createElement('canvas'), path = [];
    c.id = 'ghost'; c.setAttribute('aria-hidden', 'true');
    c.width = GHOST_BOX.w * CW; c.height = GHOST_BOX.h * CH;
    $('canvas-wrap').append(c);
    // a loose double loop, like a signature
    for (let i = 0; i <= 600; i++) {
        const t = i / 600, x = Math.round(6 + t * 34 + 5 * Math.sin(t * 6 * Math.PI)), y = Math.round(5 - 3.6 * Math.cos(t * 6 * Math.PI) * (1 - t * 0.35));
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
    window.addEventListener('resize', () => { if (!box.hidden && !title.credit) drawTitle(); });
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
