// bitpainter - app.js
// A browser-based ANSI/ASCII art painter inspired by the DOS demoscene.
// - PC (VGA/EGA/CGA, CP437), Amiga (Topaz & co, ISO-8859-1), C64 (PETSCII), Atari ST, Atari 8-bit
//   (ATASCII), Apple II and ZX Spectrum text modes
// - 16 colours, iCE colours (bright backgrounds)
// - Designed around 80 columns; any size works
'use strict';

let CW = 8, CH = 16;            // cell size in pixels: set by the font (8x16, 8x14, 8x8 or the Apple II's 7x8)
const UNDO_LIMIT = 500;
const AUTOSAVE_KEY = 'bitpainter.autosave.v2';

// Glyphs the tools need, found by their Unicode look in the current character set.
// Each role lists look-alikes in order of preference.
// F1-F10, like ACiDDraw / PabloDraw: PC blocks ░ ▒ ▓ █ ▀ ▄ ▌ ▐ ■ ·, Amiga ascii strokes, C64 blocks.
const FKEY_SETS = {
    cp437: ['░', '▒', '▓', '█', '▀', '▄', '▌', '▐', '■', '·'],
    latin1: ['_', '¯', '/', '\\', '|', '-', '.', ':', '·', "'"],
    petscii: ['█', '▒', '▀', '▄', '▌', '▐', '▖', '▗', '▘', '▝'],
    'atari-st': ['_', '¯', '/', '\\', '|', '-', '.', ':', '·', "'"],
    atascii: ['█', '▀', '▄', '▌', '▐', '▖', '▗', '▘', '▝', '•'],
    spectrum: ['█', '▀', '▄', '▌', '▐', '▖', '▗', '▘', '▝', '▚'],
    apple2: ['█', '_', '-', '/', '\\', '!', '.', ':', '*', '+'],
    apple2e: ['█', '▒', '▔', '_', '▏', '▕', '─', '/', '\\', '◆'],
};
const BOX_ROLES = {
    single: { tl: ['┌', '+'], tr: ['┐', '+'], bl: ['└', '+'], br: ['┘', '+'], t: ['─', '-'], b: ['─', '-'], l: ['│', '┃', '|'], r: ['│', '┃', '|'] },
    double: { tl: ['╔', '╭', '┌', '.'], tr: ['╗', '╮', '┐', '.'], bl: ['╚', '╰', '└', '`'], br: ['╝', '╯', '┘', "'"],
        t: ['═', '─', '_'], b: ['═', '─', '¯'], l: ['║', '│', '┃', '|'], r: ['║', '│', '┃', '|'] },
};
let G = {};                     // the current font's glyph codes for each role, see setFontGlyphs()
let FKEY_GLYPHS = [];
let BOX = {};

const $ = id => document.getElementById(id);
/** The current document's 16 colours. */
const pal = () => state.doc.meta.palette;

const state = {
    doc: new Doc(80, 30),
    tool: 'brush',
    glyph: 219,          // █
    fg: 7,
    bg: 0,
    affect: { ch: true, fg: true, bg: true },
    zoom: 2,
    grid: false,
    fontName: DEFAULT_FONT,
    hover: null,         // {x, y, half}
    drag: null,          // active pointer gesture
    textCursor: null,    // {x, y, startX}
    brushSize: 1,        // the brush paints an n×n block of cells
    spray: { size: 4, flow: 3, build: true },
    text: { font: 'normal', case: 'typed', shadow: false, leet: false },
    fill: { pattern: 'solid', spacing: 3, invert: false, gaps: true },
    sel: null,           // the select tool's box, see select.js
    clip: null,          // what it copied
    undo: [],
    redo: [],
};

// ------------------------------------------------------------------ font atlas
// One atlas per colour: 256 glyphs side by side, drawn in that colour on transparent.
let atlases = [];

function decodeFont(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

const curFont = () => BP_FONTS[state.fontName] || BP_FONTS[DEFAULT_FONT];
const curTable = () => charTable(state.fontName);

/** Looks up the codes the tools use (half blocks, box lines, F-keys) in the current character set. */
function setFontGlyphs() {
    const m = uniMap(state.fontName);
    const find = alts => { for (const c of alts) if (m.has(c) && curTable()[m.get(c)] === c) return m.get(c); return null; };
    G = { full: find(['█']), upper: find(['▀']), lower: find(['▄']) };
    // Spraycan shading ramp, light to solid.
    G.shades = (curFont().charset === 'cp437' ? ['░', '▒', '▓', '█'] : ['.', ':', '▒', '█']).map(c => find([c])).filter(c => c != null);
    G.blank = new Set(curTable().map((c, i) => (c === ' ' || c === '\u0000' || c === '\u00a0') ? i : -1).filter(i => i >= 0));
    const cs = curFont().charset;
    FKEY_GLYPHS = FKEY_SETS[cs.startsWith('petscii') ? 'petscii' : cs].map(c => find([c])).map(c => (c == null ? 32 : c));
    BOX = {};
    for (const [style, roles] of Object.entries(BOX_ROLES)) {
        BOX[style] = {};
        for (const [k, alts] of Object.entries(roles)) BOX[style][k] = find(alts) ?? 32;
    }
}

function buildAtlases(fontName) {
    const f = BP_FONTS[fontName] || BP_FONTS[DEFAULT_FONT];
    const bits = decodeFont(f.data);
    CW = f.w; CH = f.h;
    atlases = pal().map(hex => {
        const c = document.createElement('canvas');
        c.width = 256 * CW; c.height = CH;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(c.width, c.height);
        const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        for (let ch = 0; ch < 256; ch++) {
            for (let y = 0; y < CH; y++) {
                const row = bits[ch * CH + y];
                for (let x = 0; x < CW; x++) {
                    if (row & (0x80 >> x)) {
                        const p = (y * c.width + ch * CW + x) * 4;
                        img.data[p] = r; img.data[p + 1] = g; img.data[p + 2] = b; img.data[p + 3] = 255;
                    }
                }
            }
        }
        ctx.putImageData(img, 0, 0);
        return c;
    });
}

function drawGlyph(ctx, ch, fg, bg, px, py, scale = 1) {
    if (bg != null) {
        ctx.fillStyle = pal()[bg];
        ctx.fillRect(px, py, CW * scale, CH * scale);
    }
    ctx.drawImage(atlases[fg], ch * CW, 0, CW, CH, px, py, CW * scale, CH * scale);
}

// ------------------------------------------------------------------ rendering

// The document is drawn 1:1 (one art pixel per canvas pixel) on an offscreen canvas, `art`, which
// the preview and exports copy. What you see, #art (`screenCanvas`), is drawn in real screen pixels
// at the zoom, so the browser never has to rescale it: rescaling by a hair (a canvas 1279.99 screen
// pixels wide) is what made dithered blocks shimmer into moire.
const screenCanvas = $('art'), overlay = $('overlay');
const art = document.createElement('canvas');
const artCtx = art.getContext('2d');
const screenCtx = screenCanvas.getContext('2d');
const ovCtx = overlay.getContext('2d');

// Zoom is counted in real screen (device) pixels per art pixel, not CSS pixels.
// With Windows display scaling at 125% / 150%, one CSS pixel is 1.25 / 1.5 screen
// pixels, so a plain "2x in CSS" would smear each art pixel over 2.5 or 3 screen
// pixels unevenly (moire on dithered blocks). Dividing by devicePixelRatio and
// snapping to the device-pixel grid keeps every art pixel a whole number of screen pixels.
const dpr = () => window.devicePixelRatio || 1;

/** The smallest canvas size, from n screen pixels up, whose CSS size the browser can lay out exactly
 *  (layout works in 1/64ths of a CSS pixel), so the canvas lands on the screen 1:1. */
function exactDevicePx(n) {
    const d = dpr();
    for (let m = n; m < n + 64; m++) {
        const css = m / d * 64;
        if (Math.abs(css - Math.round(css)) < 1e-6) return m;
    }
    return n;
}

function sizeCanvases() {
    const { w, h } = state.doc, z = state.zoom, d = dpr();
    if (art.width !== w * CW || art.height !== h * CH) { art.width = w * CW; art.height = h * CH; }
    if (overlay.width !== w * CW || overlay.height !== h * CH) { overlay.width = w * CW; overlay.height = h * CH; }
    const sw = exactDevicePx(w * CW * z), sh = exactDevicePx(h * CH * z);
    // the overlay covers just the art (the screen canvas may be a pixel or two bigger)
    overlay.style.width = (w * CW * z) / d + 'px';
    overlay.style.height = (h * CH * z) / d + 'px';
    $('canvas-wrap').style.width = sw / d + 'px';
    $('canvas-wrap').style.height = sh / d + 'px';
    padStage();
    snapToDevicePixels($('canvas-wrap'));
    placeAnts();
    placeScreen(true);
}

/** How many cells (n screen px each) make a length the browser can lay out exactly, so a screen
 *  canvas that starts on a multiple of them still lands on the screen 1:1. */
function cellQuantum(n) {
    const d = dpr();
    for (let k = 1; k <= 64; k++) { const v = k * n * 64 / d; if (Math.abs(v - Math.round(v)) < 1e-6) return k; }
    return 1;
}

// The screen canvas covers only the part of the art in view, plus half a view of margin round it,
// not the whole piece: a tall piece at 8x made a canvas of hundreds of megapixels, which is what
// made zooming lag and the spraycan crawl. It moves along as you scroll. Cells, at the zoom.
let screenWin = { x: 0, y: 0, cols: 0, rows: 0, z: 0 };
function placeScreen(force) {
    const { w, h } = state.doc, z = state.zoom, d = dpr(), cw = CW * z, ch = CH * z;
    const sr = $('stage').getBoundingClientRect(), wr = $('canvas-wrap').getBoundingClientRect();
    // what the stage shows, in screen px from the art's top-left, kept inside the art
    const vx0 = Math.max(0, (sr.left - wr.left) * d), vx1 = Math.min(w * cw, (sr.right - wr.left) * d);
    const vy0 = Math.max(0, (sr.top - wr.top) * d), vy1 = Math.min(h * ch, (sr.bottom - wr.top) * d);
    const win = screenWin;
    if (!force && win.z === z && vx0 >= win.x * cw && vx1 <= (win.x + win.cols) * cw
        && vy0 >= win.y * ch && vy1 <= (win.y + win.rows) * ch) return;
    const kx = cellQuantum(cw), ky = cellQuantum(ch), mx = sr.width * d / 2, my = sr.height * d / 2;
    const span = (a, b, m, size, k, n) => {
        let lo = Math.max(0, Math.floor((a - m) / size / k) * k);
        lo = Math.min(lo, Math.floor((n - 1) / k) * k);   // the view can be off the art altogether
        const hi = Math.min(n, Math.max(lo + 1, Math.ceil((b + m) / size / k) * k));
        return [lo, hi - lo];
    };
    const [x, cols] = span(vx0, vx1, mx, cw, kx, w), [y, rows] = span(vy0, vy1, my, ch, ky, h);
    if (!force && win.z === z && win.x === x && win.y === y && win.cols === cols && win.rows === rows) return;
    BP_TRANSITIONS.stop();   // an intro is drawn for the old window
    screenWin = { x, y, cols, rows, z };
    const pw = exactDevicePx(cols * cw), ph = exactDevicePx(rows * ch);
    screenCanvas.width = pw; screenCanvas.height = ph;
    Object.assign(screenCanvas.style, { width: pw / d + 'px', height: ph / d + 'px', left: x * cw / d + 'px', top: y * ch / d + 'px' });
    screenCtx.imageSmoothingEnabled = false;
    screenCtx.fillStyle = '#000'; screenCtx.fillRect(0, 0, pw, ph);   // the spare pixel or two at the edge
    screenCtx.drawImage(art, x * CW, y * CH, cols * CW, rows * CH, 0, 0, cols * cw, rows * ch);
}

/** Room around the canvas, like a pasteboard, so it can always be panned out from under the
 *  preview, even when it fits on screen. Keeps the view where it was. */
function padStage() {
    const stage = $('stage'), wrap = $('canvas-wrap');
    const px = Math.round(stage.clientWidth * 0.6), py = Math.round(stage.clientHeight * (phone.on ? 0.8 : 0.6));   // small art sits near the top of a tall phone
    const ox = parseFloat(wrap.style.marginLeft) || 0, oy = parseFloat(wrap.style.marginTop) || 0;
    if (px === ox && py === oy) return;
    wrap.style.margin = `${py}px ${px}px`;
    stage.scrollLeft += px - ox;
    stage.scrollTop += py - oy;
}

/** Nudges an element by a fraction of a CSS pixel so its top-left sits exactly on a screen pixel. */
function snapToDevicePixels(el, zoom = 1) {
    // zoom: the CSS zoom the element's own px are scaled by (a translate inside a zoomed box is zoomed too)
    el.style.transform = '';
    const r = el.getBoundingClientRect(), d = dpr();
    const fx = (Math.round(r.left * d) - r.left * d) / d / zoom;
    const fy = (Math.round(r.top * d) - r.top * d) / d / zoom;
    if (fx || fy) el.style.transform = `translate(${fx}px, ${fy}px)`;
}

// Browser zoom (Ctrl +/-) or moving the window to another monitor changes devicePixelRatio.
function watchDpr() {
    const mq = matchMedia(`(resolution: ${dpr()}dppx)`);
    mq.addEventListener('change', () => { sizeCanvases(); sizePreview(); updateStatus(); applyUiZoom(); drawToolTiles(); drawLogo(); drawGlyphPicker(); closeGalleries(); watchDpr(); }, { once: true });
}
watchDpr();
window.addEventListener('resize', () => { snapToDevicePixels($('canvas-wrap')); snapToDevicePixels(previewCanvas); snapToDevicePixels($('logo-canvas'), uiZoom); if (window.drawSoundIcon) drawSoundIcon(); if (window.drawFanIcon) drawFanIcon(); snapUi(); document.querySelectorAll('canvas.tile').forEach(snapToDevicePixels); });

function renderCell(x, y) {
    const d = state.doc, i = d.idx(x, y);
    drawGlyph(artCtx, d.ch[i], d.fg[i], d.bg[i], x * CW, y * CH);
    const z = state.zoom, win = screenWin;
    if (x >= win.x && x < win.x + win.cols && y >= win.y && y < win.y + win.rows) {
        drawGlyph(screenCtx, d.ch[i], d.fg[i], d.bg[i], (x - win.x) * CW * z, (y - win.y) * CH * z, z);
    }
    schedulePreview();
}

// ------------------------------------------------------------------ 1x preview
const previewCanvas = $('preview');
let previewQueued = false;
function schedulePreview() {
    if (previewQueued || !previewOn) return;
    previewQueued = true;
    requestAnimationFrame(() => {
        previewQueued = false;
        sizePreview();
        previewCanvas.getContext('2d').drawImage(art, 0, 0);
    });
}
/** The preview shows one art pixel per screen pixel, whatever the display scaling. */
function sizePreview() {
    const pw = exactDevicePx(art.width), ph = exactDevicePx(art.height);   // laid out exactly, so never rescaled
    if (previewCanvas.width !== pw || previewCanvas.height !== ph) {
        previewCanvas.width = pw; previewCanvas.height = ph;
        schedulePreview();
    }
    previewCanvas.style.width = (pw / dpr()) + 'px';
    previewCanvas.style.height = (ph / dpr()) + 'px';
    snapToDevicePixels(previewCanvas);
    placePreview();
}
// Floating, "off" hides the preview. Docked, it folds to its title bar instead, so the panel
// keeps its width and nothing below it jumps sideways.
let previewOn = true;
function setPreview(on) {
    previewOn = on;
    const box = $('preview-box');
    box.hidden = !on && !previewDocked;
    box.classList.toggle('collapsed', !on && previewDocked);
    $('preview-stub').hidden = on || previewDocked;   // a closed floating preview leaves a bar to reopen it
    if (!on && !previewDocked) $('panel').style.width = '';
    try { localStorage.setItem('bitpainter.preview', on ? '1' : '0'); } catch (e) { /* ignore */ }
    schedulePreview();
    placePreview();
}
// A piece wider than the docked preview (80 columns) scrolls inside it: the preview follows the
// main view, and you can drag it to look around. A click without a drag still jumps there.
const previewScroll = $('preview-scroll');
let previewDrag = null, previewDragged = false;
previewCanvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    previewDrag = { x: e.clientX, y: e.clientY, sl: previewScroll.scrollLeft, st: previewScroll.scrollTop, id: e.pointerId };
    previewDragged = false;
});
previewCanvas.addEventListener('pointermove', e => {
    const dr = previewDrag;
    if (!dr || e.pointerId !== dr.id) return;
    if (!(e.buttons & 1)) return endPreviewDrag();   // released outside the preview before the drag began
    const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
    if (!previewDragged && Math.hypot(dx, dy) < 4) return;
    if (!previewDragged) { previewDragged = true; previewCanvas.setPointerCapture(dr.id); previewCanvas.classList.add('dragging'); }
    const d = dpr();   // whole screen pixels, so the 1x art never lands between them
    previewScroll.scrollLeft = Math.round((dr.sl - dx) * d) / d;
    previewScroll.scrollTop = Math.round((dr.st - dy) * d) / d;
});
const endPreviewDrag = () => { previewDrag = null; previewCanvas.classList.remove('dragging'); };
previewCanvas.addEventListener('pointerup', endPreviewDrag);
previewCanvas.addEventListener('pointercancel', endPreviewDrag);
previewScroll.addEventListener('scroll', () => snapToDevicePixels(previewCanvas));
/** Scrolls the preview so the middle of the main view is in the middle of it (when it doesn't all fit). */
function followPreview() {
    if ($('preview-box').hidden || !previewOn) return;
    const sc = previewScroll, sr = $('stage').getBoundingClientRect(), ar = overlay.getBoundingClientRect();
    if (sc.scrollWidth <= sc.clientWidth + 1 && sc.scrollHeight <= sc.clientHeight + 1) return;
    const fx = ((sr.left + sr.right) / 2 - ar.left) / ar.width, fy = ((sr.top + sr.bottom) / 2 - ar.top) / ar.height;
    const pw = previewCanvas.offsetWidth, ph = previewCanvas.offsetHeight, d = dpr();
    sc.scrollLeft = Math.round((Math.max(0, Math.min(1, fx)) * pw - sc.clientWidth / 2) * d) / d;
    sc.scrollTop = Math.round((Math.max(0, Math.min(1, fy)) * ph - sc.clientHeight / 2) * d) / d;
}
previewCanvas.addEventListener('click', e => {
    if (previewDragged) { previewDragged = false; return; }   // that was a look around, not a jump
    // Jump the zoomed main view to the clicked spot.
    const r = previewCanvas.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const stage = $('stage'), sr = stage.getBoundingClientRect(), ar = overlay.getBoundingClientRect();
    // where the art sits inside the scrolled content (it has the pasteboard margins round it)
    const artX = ar.left - sr.left - stage.clientLeft + stage.scrollLeft;
    const artY = ar.top - sr.top - stage.clientTop + stage.scrollTop;
    stage.scrollTo({
        left: artX + fx * ar.width - stage.clientWidth / 2,
        top: artY + fy * ar.height - stage.clientHeight / 2,
        behavior: 'smooth',
    });
});
$('preview-close').addEventListener('click', () => setPreview(false));
// The 1x preview floats over the stage. It remembers which corner of the stage it is nearest to and
// its distance from that corner's two edges, and is clamped inside the stage, so resizing the window
// can never push it out of sight.
let previewPos = { corner: 'br', dx: 16, dy: 16 };
try { const p = JSON.parse(localStorage.getItem('bitpainter.previewPos') || 'null'); if (p && p.corner) previewPos = p; } catch (e) { /* ignore */ }
/** The canvas area a floating preview may use: the stage, less the zoom buttons' strip at the bottom. */
function stageRect() {
    const r = $('stage').getBoundingClientRect(), barH = $('zoom-bar').offsetHeight * uiZoom + 12;
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom - barH, width: r.width, height: r.height - barH };
}
let previewDocked = true;   // docked unless you floated it: floating, it covers part of the art
try { previewDocked = localStorage.getItem('bitpainter.previewDock') !== '0'; } catch (e) { /* ignore */ }
/** Docked, the side panel widens so the 1x preview fits, up to 80 columns (and half the window):
 *  a wider piece scrolls inside it rather than squeezing the canvas. */
const PREVIEW_DOCK_COLS = 80;
function fitPanelToPreview() {
    const panel = $('panel');
    if (!previewDocked) { panel.style.width = ''; return; }
    const pw = Math.min(art.width, PREVIEW_DOCK_COLS * CW) / dpr() + 2;                                // the 1x art in screen css px, plus the box border
    const pad = 24 + 10;                                              // panel padding + a thin scrollbar
    const want = pw / uiZoom + pad, max = innerWidth * 0.5 / uiZoom;
    panel.style.width = Math.round(Math.max(330, Math.min(max, want))) + 'px';
}

/** Moves the 1x preview between floating over the stage and docked at the top of the side panel. */
function setPreviewDock(on) {
    previewDocked = on;
    const box = $('preview-box'), panel = $('panel');
    box.classList.toggle('docked', on);
    if (on) panel.prepend(box); else $('stage').appendChild(box);
    box.style.zoom = on && uiZoom !== 1 ? 1 / uiZoom : '';   // inside the zoomed panel, stay 1x
    if (on) { box.style.left = box.style.top = box.style.right = box.style.bottom = ''; }
    $('preview-dock').textContent = on ? 'float' : 'dock';
    $('preview-dock').title = on ? 'Float over the canvas' : 'Dock at the top of the side panel';
    try { localStorage.setItem('bitpainter.previewDock', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (!on) $('panel').style.width = '';
    setPreview(previewOn);
    sizePreview();
    snapUi();
    requestAnimationFrame(followPreview);
}
/** Docked in a folded panel, the preview is out of sight even when it's on. */
const previewShown = () => previewOn && (panelOpen || !previewDocked);
function togglePreview() {
    if (phone.on) return phone.flip('preview');
    const on = !previewShown();
    if (on && previewDocked && !panelOpen) setPanelOpen(true);
    setPreview(on);
}
function togglePreviewDock() {
    if (phone.on) return phone.flip('preview');   // it has no room to float
    setPreviewDock(!previewDocked);
    if (previewDocked && !panelOpen) setPanelOpen(true);
}
$('preview-dock').addEventListener('click', e => { e.stopPropagation(); togglePreviewDock(); });
document.querySelector('#preview-box .preview-head').addEventListener('click', e => {
    if (previewDocked && e.target.tagName !== 'BUTTON') setPreview(!previewOn);
});

function placePreview() {
    const box = $('preview-box');
    if (box.hidden) return;
    if (previewDocked) { box.style.zoom = uiZoom !== 1 ? 1 / uiZoom : ''; fitPanelToPreview(); snapToDevicePixels(previewCanvas); return; }
    const S = stageRect(), w = box.offsetWidth, h = box.offsetHeight;
    let x = previewPos.corner[1] === 'l' ? S.left + previewPos.dx : S.right - previewPos.dx - w;
    let y = previewPos.corner[0] === 't' ? S.top + previewPos.dy : S.bottom - previewPos.dy - h;
    x = Math.max(S.left, Math.min(S.right - w, x)); y = Math.max(S.top, Math.min(S.bottom - h, y));
    x = Math.max(0, x); y = Math.max(0, y);   // a stage smaller than the box: keep the title bar reachable
    const d = dpr();
    box.style.left = Math.round(x * d) / d + 'px'; box.style.top = Math.round(y * d) / d + 'px';
    box.style.right = 'auto'; box.style.bottom = 'auto';
}
function rememberPreviewPos() {
    const S = stageRect(), r = $('preview-box').getBoundingClientRect();
    const left = r.left - S.left, right = S.right - r.right, top = r.top - S.top, bottom = S.bottom - r.bottom;
    previewPos = { corner: (top <= bottom ? 't' : 'b') + (left <= right ? 'l' : 'r'),
        dx: Math.max(0, Math.round(left <= right ? left : right)), dy: Math.max(0, Math.round(top <= bottom ? top : bottom)) };
    try { localStorage.setItem('bitpainter.previewPos', JSON.stringify(previewPos)); } catch (e) { /* ignore */ }
}
// Drag the preview window around by its title bar.
document.querySelector('#preview-box .preview-head').addEventListener('pointerdown', e => {
    if (e.target.tagName === 'BUTTON' || previewDocked) return;
    const box = $('preview-box'), r = box.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = ev => {
        const S = stageRect();
        box.style.left = Math.max(S.left, Math.min(S.right - box.offsetWidth, ev.clientX - dx)) + 'px';
        box.style.top = Math.max(S.top, Math.min(S.bottom - box.offsetHeight, ev.clientY - dy)) + 'px';
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); rememberPreviewPos(); placePreview(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
});
$('preview-stub').addEventListener('click', () => setPreview(true));

function renderAll() {
    sizeCanvases();
    schedulePreview();
    const d = state.doc;
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const i = d.idx(x, y); drawGlyph(artCtx, d.ch[i], d.fg[i], d.bg[i], x * CW, y * CH); }
    placeScreen(true);
    renderOverlay();
}

let cursorBlinkOn = true;

function renderOverlay() {
    const { w, h } = state.doc;
    ovCtx.clearRect(0, 0, overlay.width, overlay.height);
    if (state.grid) {
        ovCtx.fillStyle = 'rgba(4, 236, 4, 0.18)';
        for (let x = 1; x < w; x++) ovCtx.fillRect(x * CW, 0, 1, h * CH);
        for (let y = 1; y < h; y++) ovCtx.fillRect(0, y * CH, w * CW, 1);
    }
    // Shape preview (line / rect) while dragging
    if (state.drag && state.drag.preview) {
        for (const [x, y, c] of state.drag.preview) {
            if (!state.doc.inBounds(x, y)) continue;
            const cur = state.doc.get(x, y);
            const ch = c.ch != null ? c.ch : cur.ch;
            const fg = c.fg != null ? c.fg : cur.fg;
            const bg = c.bg != null ? c.bg : cur.bg;
            drawGlyph(ovCtx, ch, fg, bg, x * CW, y * CH);
        }
    }
    // Hover marker
    const hv = state.hover;
    if (hv && state.tool !== 'text' && !(state.tool === 'select' && (state.drag || inBox(state.sel, hv.x, hv.y)))) {
        ovCtx.strokeStyle = state.drag ? '#ffffff' : 'rgb(4, 236, 4)';
        ovCtx.lineWidth = 1;
        if (state.tool === 'half') {
            ovCtx.strokeRect(hv.x * CW + 0.5, hv.y * CH + hv.half * (CH / 2) + 0.5, CW - 1, CH / 2 - 1);
        } else {
            if (state.tool === 'brush') {
                // Ghost of what the brush will paint, and its outline
                const cells = brushCells(hv.x, hv.y);
                if (!state.drag) {
                    ovCtx.globalAlpha = 0.75;
                    for (const [x, y] of cells) {
                        const cur = state.doc.get(x, y);
                        drawGlyph(ovCtx, state.affect.ch ? state.glyph : cur.ch,
                            state.affect.fg ? state.fg : cur.fg, state.affect.bg ? state.bg : cur.bg, x * CW, y * CH);
                    }
                    ovCtx.globalAlpha = 1;
                }
                const o = brushOrigin(hv.x, hv.y), n = state.brushSize;
                ovCtx.strokeRect(o.x * CW - 0.5, o.y * CH - 0.5, n * CW + 1, n * CH + 1);
            } else if (state.tool === 'spray') {
                // Dotted ellipse showing the spray area (round on screen, so fewer rows than columns for tall cells)
                const r = state.spray.size, cx = (hv.x + 0.5) * CW, cy = (hv.y + 0.5) * CH;
                ovCtx.setLineDash([2, 3]);
                ovCtx.beginPath(); ovCtx.ellipse(cx, cy, (r + 0.5) * CW, (r + 0.5) * CW, 0, 0, Math.PI * 2); ovCtx.stroke();
                ovCtx.setLineDash([]);
            } else {
                ovCtx.strokeRect(hv.x * CW - 0.5, hv.y * CH - 0.5, CW + 1, CH + 1);
            }
        }
    }
    // Text cursor
    const tc = state.textCursor;
    if (tc && state.tool === 'text' && cursorBlinkOn) {
        ovCtx.fillStyle = pal()[state.fg === state.doc.bg[state.doc.idx(tc.x, tc.y)] ? 15 - state.fg : state.fg];
        const { w, h } = textStep();
        ovCtx.fillRect(tc.x * CW, (tc.y + h) * CH - 3, CW * w, 2);
        ovCtx.strokeStyle = 'rgb(4, 236, 4)';
        ovCtx.strokeRect(tc.x * CW - 0.5, tc.y * CH - 0.5, CW * w + 1, CH * h + 1);
    }
}

setInterval(() => {
    if (state.tool === 'text' && state.textCursor) { cursorBlinkOn = !cursorBlinkOn; renderOverlay(); }
}, 530);

// ------------------------------------------------------------------ editing primitives

/** Writes a cell honouring the glyph/fg/bg toggles, and redraws it. */
function paint(x, y, cell = brushCell()) {
    if (state.doc.set(x, y, cell.ch, cell.fg, cell.bg)) {
        renderCell(x, y);
        markDirty();
    }
}

/** Top-left cell of the n×n brush centred (as near as it can be) on x, y. */
function brushOrigin(x, y) {
    const k = Math.floor((state.brushSize - 1) / 2);
    return { x: x - k, y: y - k };
}
function brushCells(x, y) {
    const o = brushOrigin(x, y), out = [];
    for (let dy = 0; dy < state.brushSize; dy++) for (let dx = 0; dx < state.brushSize; dx++) {
        if (state.doc.inBounds(o.x + dx, o.y + dy)) out.push([o.x + dx, o.y + dy]);
    }
    return out;
}
function stamp(x, y, cell) { for (const [cx, cy] of brushCells(x, y)) paint(cx, cy, cell); }

/** One puff of the spraycan: a few random cells inside a circle (on screen) around x, y.
 *  The right button passes the cell to scatter; otherwise it sprays shades or the brush. */
function sprayPuff(x, y, cell = null) {
    const s = state.spray, rx = s.size + 0.5, ry = (s.size + 0.5) * CW / CH;
    for (let n = 0; n < s.flow; n++) {
        let dx, dy;
        do { dx = Math.random() * 2 - 1; dy = Math.random() * 2 - 1; } while (dx * dx + dy * dy > 1);
        const cx = Math.round(x + dx * rx), cy = Math.round(y + dy * ry);
        if (!state.doc.inBounds(cx, cy)) continue;
        if (cell) { paint(cx, cy, cell); continue; }
        if (s.build && G.shades.length) {
            const cur = state.doc.get(cx, cy), k = G.shades.indexOf(cur.ch);
            // Spraying a different colour over shading starts that cell's ramp again.
            const next = (k < 0 || cur.fg !== state.fg) ? 0 : Math.min(G.shades.length - 1, k + 1);
            paint(cx, cy, { ch: G.shades[next], fg: state.fg, bg: null });
        } else {
            paint(cx, cy, brushCell());
        }
    }
}
let sprayTimer = null;

function brushCell() {
    return {
        ch: state.affect.ch ? state.glyph : null,
        fg: state.affect.fg ? state.fg : null,
        bg: state.affect.bg ? state.bg : null,
    };
}

/** Shift + right button: a cell as it is on an empty canvas, whatever the toggles say. */
const eraseCell = () => ({ ch: 32, ...docDefaults(state.doc.meta.font) });

/** Right button: a blank in the background color, honouring the toggles (grayed-out ones count as on).
 *  With the glyph kept it recolors the background, or the glyph itself if only "color" is ticked. */
function backCell() {
    const on = (part, id) => state.affect[part] || $(id).disabled;
    const ch = on('ch', 'affect-char'), fg = on('fg', 'affect-fg'), bg = on('bg', 'affect-bg') ? state.bg : null;
    // A blank gets the default foreground, so blanks that look the same also fill the same.
    if (ch) return { ch: 32, fg: fg ? eraseCell().fg : null, bg };
    return { ch: null, fg: fg && bg == null ? state.bg : null, bg };
}

/** Half-block painting: each cell holds a top and bottom "pixel". */
function cellHalves(x, y) {
    const c = state.doc.get(x, y);
    if (c.ch === G.full) return [c.fg, c.fg];
    if (c.ch === G.upper) return [c.fg, c.bg];
    if (c.ch === G.lower) return [c.bg, c.fg];
    if (G.blank.has(c.ch)) return [c.bg, c.bg];
    return null;                                  // some other glyph: overwrite both halves
}
const hasHalfBlocks = () => G.full != null && G.upper != null && G.lower != null;

function paintHalf(x, y, half, color) {
    if (!state.doc.inBounds(x, y)) return;
    let halves = cellHalves(x, y);
    if (!halves) { const b = state.doc.get(x, y).bg; halves = [b, b]; }
    halves[half] = color;
    const [top, bot] = halves;
    let cell;
    if (top === bot) cell = { ch: G.full, fg: top, bg: state.doc.get(x, y).bg };
    // Keep bright colours in the foreground where possible, so the art works without iCE colours.
    else if (bot > 7 && top <= 7) cell = { ch: G.lower, fg: bot, bg: top };
    else cell = { ch: G.upper, fg: top, bg: bot };
    paint(x, y, cell);
}

/** Rubs out one half of a cell; a cell with nothing left in it goes back to a plain blank. */
function eraseHalf(x, y, half) {
    if (!state.doc.inBounds(x, y)) return;
    const blank = eraseCell();
    paintHalf(x, y, half, blank.bg);
    if (cellHalves(x, y).every(c => c === blank.bg)) paint(x, y, blank);
}
/** The half-block tool's stroke, by button: foreground, background or erase. */
function dabHalf(x, y, half, dr) {
    if (dr.erase) eraseHalf(x, y, half);
    else paintHalf(x, y, half, dr.secondary ? state.bg : state.fg);
}

function lineCells(x0, y0, x1, y1) {
    const pts = [];
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
        pts.push([x0, y0]);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return pts;
}

/** Whether colours 8-15 are brighter versions of 0-7. The C64, Atari ST and Apple II mix them freely. */
const brightsPaired = font => !['C64', 'Atari ST', 'Apple II'].includes(fontGroup(font));

/** "Sparkle" crop marks, after jp!'s SCINET piece: a + at each corner with dashed arms that
 *  thin out away from it (--------- -- -), dots above and below, and the arms nearest each +
 *  in the bright colour. Uses plain ascii, so it works in every font. */
function sparkleCells(l, r, t, b, fg) {
    const m = uniMap(state.fontName), code = c => (m.has(c) ? m.get(c) : 32);
    const hi = fg, lo = (brightsPaired(state.fontName) && fg > 7) ? fg - 8 : fg;
    const out = [], put = (x, y, ch, f) => { if (ch !== ' ') out.push([x, y, { ch: code(ch), fg: f, bg: null }]); };
    const outer = '--------- -- -', inner = '--- -- -';
    const halfW = Math.floor((r - l) / 2), halfH = Math.floor((b - t) / 2);
    for (const [cx, dx] of [[l, -1], [r, 1]]) {
        for (const [cy, dy] of [[t, -1], [b, 1]]) {
            put(cx, cy, '+', hi);
            [...outer].forEach((ch, k) => put(cx + dx * (k + 1), cy, ch, k < 3 ? hi : lo));
            [...inner].forEach((ch, k) => { if (k + 1 < halfW) put(cx - dx * (k + 1), cy, ch, k < 3 ? hi : lo); });
            [':', ' ', '.'].forEach((ch, k) => put(cx, cy + dy * (k + 1), ch, k ? lo : hi));
            if (halfH > 1) put(cx, cy - dy, '|', lo);
        }
    }
    return out;
}

function rectCells(x0, y0, x1, y1, style, filled, cell) {
    const l = Math.min(x0, x1), r = Math.max(x0, x1), t = Math.min(y0, y1), b = Math.max(y0, y1);
    if (style === 'sparkle') return sparkleCells(l, r, t, b, cell.fg != null ? cell.fg : state.fg);
    const out = [];
    const boxCell = ch => ({ ch, fg: cell.fg != null ? cell.fg : state.fg, bg: cell.bg });
    for (let y = t; y <= b; y++) {
        for (let x = l; x <= r; x++) {
            const edge = x === l || x === r || y === t || y === b;
            if (!edge && !filled) continue;
            if (style === 'brush' || !edge) { out.push([x, y, cell]); continue; }
            out.push([x, y, boxCell(boxGlyph(style, x, y, l, r, t, b))]);
        }
    }
    return out;
}

function boxGlyph(style, x, y, l, r, t, b) {
    if (style === 'block' && hasHalfBlocks()) {
        if (t === b) return G.full;
        if (y === t) return G.lower;          // ▄ along the top
        if (y === b) return G.upper;          // ▀ along the bottom
        return G.full;                        // █ down the sides
    }
    const bx = BOX[style] || BOX.single;
    if (t === b) return bx.t;
    if (l === r) return bx.l;
    if (y === t) return x === l ? bx.tl : x === r ? bx.tr : bx.t;
    if (y === b) return x === l ? bx.bl : x === r ? bx.br : bx.b;
    return x === l ? bx.l : bx.r;
}

/** The cells a flood fill from sx, sy reaches: every connected cell that looks like the clicked one. */
function floodRegion(sx, sy) {
    const d = state.doc, target = d.get(sx, sy), seen = new Set(), out = [];
    const stack = [[sx, sy]];
    while (stack.length) {
        const [x, y] = stack.pop();
        if (!d.inBounds(x, y)) continue;
        const i = d.idx(x, y);
        if (seen.has(i) || d.ch[i] !== target.ch || d.fg[i] !== target.fg || d.bg[i] !== target.bg) continue;
        seen.add(i);
        out.push([x, y]);
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return out;
}

// Fill patterns. Cells are tall (8×16), so `a` (2 there, 1 for 8×8 fonts) stretches columns to keep
// stripes at 45° and dots and rings round on screen. Pattern cells get the brush, gaps get the
// background color (or are left alone with "fill gaps" off); shades dither ░▒▓█ with a 4×4 Bayer matrix.
const FILL_SHADES = ['radial', 'vshade', 'hshade'];
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const mod = (n, m) => ((n % m) + m) % m;

/** For each cell of the region, true (pattern), false (gap) or a shade level 0..1. */
function fillPattern(kind, cells, sx, sy, s) {
    const a = Math.max(1, Math.round(CH / CW)), dist = (x, y) => Math.hypot(x - sx, (y - sy) * a);
    let far = 1;
    if (FILL_SHADES.includes(kind)) for (const [x, y] of cells) {
        far = Math.max(far, kind === 'radial' ? dist(x, y) : kind === 'vshade' ? Math.abs(y - sy) : Math.abs(x - sx));
    }
    const k = s - 1;   // checker block size
    return cells.map(([x, y]) => {
        switch (kind) {
            case 'hstripes': return mod(y, s) === 0;
            case 'vstripes': return mod(x, s * a) < 1;
            case 'diag1':    return mod(x + y * a, s * a) < a;
            case 'diag2':    return mod(x - y * a, s * a) < a;
            case 'cross':    return mod(x + y * a, s * a * 2) < a || mod(x - y * a, s * a * 2) < a;
            case 'grid':     return mod(y, s) === 0 || mod(x, s * a) < 1;
            case 'checker':  return (Math.floor(x / (k * a)) + Math.floor(y / k)) % 2 === 0;
            case 'dots': {
                const row = Math.floor(y / s);
                return mod(y, s) === 0 && mod(x + (row % 2) * Math.floor(s * a / 2), s * a) === 0;
            }
            case 'rings':    return mod(Math.round(dist(x, y)), s * a) < Math.max(1, a - 0.5);
            case 'scatter':  return leetRoll(x, y, 7) < 1 / (s + 1);
            case 'radial':   return 1 - dist(x, y) / far;
            case 'vshade':   return 1 - Math.abs(y - sy) / far;
            case 'hshade':   return 1 - Math.abs(x - sx) / far;
            default:         return true;
        }
    });
}

/** What to write in each region cell: [x, y, cell] (a null cell leaves that one alone). */
function fillPlan(cells, sx, sy, brush) {
    const f = state.fill;
    if (f.pattern === 'solid') return cells.map(([x, y]) => [x, y, brush]);
    const blankBrush = brush.ch == null || G.blank.has(brush.ch);
    const on = { ...brush, ch: brush.ch == null ? null : blankBrush && G.full != null ? G.full : brush.ch };
    const gap = f.gaps ? { ch: brush.ch == null ? null : 32, fg: null, bg: state.bg } : null;
    const marks = fillPattern(f.pattern, cells, sx, sy, f.spacing);
    const ramp = G.shades.length ? G.shades : [G.full ?? state.glyph];
    return cells.map(([x, y], i) => {
        let m = marks[i];
        if (typeof m === 'number') {
            if (f.invert) m = 1 - m;
            const v = Math.max(0, Math.min(1, m)) * ramp.length, base = Math.floor(v);
            const level = Math.min(ramp.length, base + ((v - base) * 16 > BAYER4[mod(y, 4) * 4 + mod(x, 4)] + 0.5 ? 1 : 0));
            return [x, y, level === 0 ? gap : { ch: ramp[level - 1], fg: state.fg, bg: state.bg }];
        }
        if (f.invert) m = !m;
        return [x, y, m ? on : gap];
    });
}

function floodFill(sx, sy, cell, secondary) {
    const d = state.doc, cells = floodRegion(sx, sy);
    const plan = secondary ? cells.map(([x, y]) => [x, y, cell]) : fillPlan(cells, sx, sy, cell);
    let changed = false;
    for (const [x, y, c] of plan) if (c && d.set(x, y, c.ch, c.fg, c.bg)) changed = true;
    if (!changed) return;
    renderAll();
    markDirty();
}

/** A canvas of whole cells, w x h font pixels, on the screen-pixel grid of the zoomed interface, for a gallery's samples. */
function sampleCanvas(c, w, h) {
    const cols = Math.floor(w / CW), rows = Math.floor(h / CH), d = dpr(), k = Math.max(1, Math.round(d * uiZoom)), ctx = c.getContext('2d');
    c.width = cols * CW * k; c.height = rows * CH * k;
    c.style.width = c.width / d / uiZoom + 'px'; c.style.height = c.height / d / uiZoom + 'px';
    ctx.imageSmoothingEnabled = false;
    const paper = { ch: 32, fg: state.fg, bg: docDefaults(state.doc.meta.font).bg };
    const put = (x, y, cell) => { const v = cell || paper; drawGlyph(ctx, v.ch ?? paper.ch, v.fg ?? paper.fg, v.bg ?? paper.bg, x * CW * k, y * CH * k, k); };
    const all = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { all.push([x, y]); put(x, y); }
    return { cols, rows, all, put };
}
/** A fill pattern in the current glyph and colors. */
function drawPatternSample(c, pattern) {
    const { cols, rows, all, put } = sampleCanvas(c, 96, 64), was = state.fill;
    state.fill = { ...was, pattern };
    for (const [x, y, cell] of fillPlan(all, Math.floor(cols / 2), Math.floor(rows / 2), { ch: state.glyph, fg: state.fg, bg: state.bg })) put(x, y, cell);
    state.fill = was;
}
/** A rectangle style in the current glyph and colors, filled or not as the tick says. */
function drawRectSample(c, style) {
    const { cols, rows, put } = sampleCanvas(c, 112, 80), crop = style === 'sparkle';
    const mx = crop ? 3 : 1, my = crop ? Math.max(1, Math.floor(rows / 4)) : 1;   // the arms of the crop marks stick out
    const cells = rectCells(mx, my, cols - 1 - mx, rows - 1 - my, style, $('rect-filled').checked, { ch: state.glyph, fg: state.fg, bg: state.bg });
    for (const [x, y, cell] of cells) if (x >= 0 && y >= 0 && x < cols && y < rows) put(x, y, cell);
}

function pickFrom(x, y) {
    const c = state.doc.get(x, y);
    state.glyph = c.ch; state.fg = c.fg; state.bg = c.bg;
    updateBrushUI();
}

// ------------------------------------------------------------------ undo / redo

/** An undo step: the art as it is, and the select tool's box on it. */
const stepNow = () => Object.assign(state.doc.snapshot(), { sel: state.sel });

/** Grays out the undo and redo buttons when there is nothing to undo or redo. */
function syncUndo() {
    $('undo-button').disabled = !state.undo.length;
    $('redo-button').disabled = !state.redo.length;
}

function pushUndo() {
    state.undo.push(stepNow());
    if (state.undo.length > UNDO_LIMIT) state.undo.shift();
    state.redo = [];
    syncUndo();
}

/** Drops the last undo step if nothing actually changed since it was taken. */
function settleUndo() {
    const last = state.undo[state.undo.length - 1];
    if (last && state.doc.sameAs(last)) { state.undo.pop(); syncUndo(); }
}

function undo() {
    if (state.drag && state.drag.select) return;   // the box is still in your hand
    if (!state.undo.length) return toast('nothing to undo', 'warning');
    state.redo.push(stepNow());
    restoreStep(state.undo.pop());
}

function redo() {
    if (state.drag && state.drag.select) return;
    if (!state.redo.length) return toast('nothing to redo', 'warning');
    state.undo.push(stepNow());
    restoreStep(state.redo.pop());
}

function restoreStep(step) {
    state.doc.restore(step);
    afterDocReplaced();
    if (state.tool === 'select') setSel(step.sel);
}

function afterDocReplaced() {
    state.sel = null;   // its box was on the old art
    syncSelect();
    syncFormFromMeta();
    useFont(state.doc.meta.font);
    applyPalette(false);
    if (state.textCursor && !state.doc.inBounds(state.textCursor.x, state.textCursor.y)) state.textCursor = null;
    renderAll();
    markDirty();
}

// ------------------------------------------------------------------ autosave

let saveTimer = null;
function markDirty() {
    updateStatus();
    syncUndo();
    editedThisVisit = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        try { localStorage.setItem(AUTOSAVE_KEY, docToJSON(state.doc)); } catch (e) { /* storage full or blocked */ }
    }, 800);
}

// The last session is only loaded at startup if the preferences say so: "last session" in the file menu offers it.
let pendingRestore = null;
let editedThisVisit = false;
function readAutosave() {
    try {
        const s = localStorage.getItem(AUTOSAVE_KEY);
        if (s) { docFromJSON(s); return s; }
    } catch (e) { console.warn('autosave unreadable', e); }
    return null;
}

// A demo with color versions opens in a random one, never the same one twice running. The startup canvas has
// another piece for the phone layout, always in the same colors.
const lastVersion = new Map();
function demoVersion(d) {
    if (phone.on && d.phone) return d.phone;
    const all = [d.doc, ...(d.variants || [])];
    const rest = all.filter(v => all.length === 1 || v !== lastVersion.get(d));
    const pick = rest[Math.floor(Math.random() * rest.length)];
    lastVersion.set(d, pick);
    return pick;
}

// What everyone starts with: a canvas that is plainly made of typed characters, with an empty box to draw in,
// in one of its four palettes (a phone held upright gets its own, with a big b), and a smiley in that palette's gold (slot 14) on the brush, so the first click is a fun one.
const START = { demo: 'Your tag here', fg: 14, glyph: 2 };   // 2 = ☻

function defaultDoc() {
    const demo = BP_DEMOS.find(d => d.name === START.demo) || BP_DEMOS[0];
    const doc = docFromJSON(JSON.stringify(demoVersion(demo)));
    doc.meta.fileName = `${demo.name} (demo)`;
    signPiece(doc.meta);   // it's yours to draw on
    return doc;
}

function restoreSession() {
    if (!pendingRestore) return;
    openDoc(docFromJSON(pendingRestore));
    pendingRestore = null;
    BP_SOUND.play('disk'); toast('restored your last session (undo goes back)', null);
}

// ------------------------------------------------------------------ pointer input

function cellFromEvent(e) {
    const r = overlay.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width * state.doc.w;
    const fy = (e.clientY - r.top) / r.height * state.doc.h;
    const x = Math.floor(fx), y = Math.floor(fy);
    return { x, y, half: (fy - y) >= 0.5 ? 1 : 0, inside: state.doc.inBounds(x, y) };
}

overlay.addEventListener('contextmenu', e => e.preventDefault());

// On a touch screen these wait until the finger lifts: it could be the first finger of a pinch.
const TAP_TOOLS = new Set(['pick', 'fill', 'text']);
let tap = null;   // the touch that is waiting

overlay.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && (pinch || state.drag || tap)) return;   // another finger is at work (see touch, below)
    BP_TRANSITIONS.stop();   // drawing straight away skips the intro
    const p = cellFromEvent(e);
    if (!p.inside) return;
    overlay.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch' && TAP_TOOLS.has(state.tool)) tap = { id: e.pointerId, run: () => startTool(e, p) };
    else startTool(e, p);
});

function startTool(e, p) {
    const as = phone.finger();   // on a phone, a finger can stand in for the right button
    const secondary = e.button === 2 || !!as, erase = secondary && (e.shiftKey || as === 'erase');
    if (e.altKey || state.tool === 'pick') { pickFrom(p.x, p.y); return; }

    if (state.tool === 'text') {
        state.textCursor = { x: p.x, y: p.y, startX: p.x };
        cursorBlinkOn = true;
        renderOverlay();
        return;
    }
    if (state.tool === 'select') { startSelect(e, p, secondary); renderOverlay(); return; }
    const redo = state.redo;
    pushUndo();
    const cell = erase ? eraseCell() : secondary ? backCell() : brushCell();
    state.drag = { start: p, last: p, secondary, erase, cell, redo, time: performance.now() };
    switch (state.tool) {
        case 'brush': stamp(p.x, p.y, cell); break;
        case 'spray':
            sprayPuff(p.x, p.y, secondary ? cell : null);
            clearInterval(sprayTimer);
            // Keep spraying while the button is held, even without moving.
            sprayTimer = setInterval(() => { const d = state.drag; if (d) sprayPuff(d.last.x, d.last.y, d.secondary ? d.cell : null); }, 40);
            break;
        case 'half': dabHalf(p.x, p.y, p.half, state.drag); break;
        case 'fill': floodFill(p.x, p.y, cell, secondary); state.drag = null; settleUndo(); break;
        case 'line': case 'rect': updateShapePreview(p); break;
    }
    renderOverlay();
}

overlay.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' && pinch) return;
    const p = cellFromEvent(e);
    const prev = state.hover;
    state.hover = p.inside ? p : null;
    const dr = state.drag;
    if (state.tool === 'select') overlay.style.cursor = (dr ? dr.select === 'move' : inBox(state.sel, p.x, p.y)) ? 'move' : 'crosshair';
    if (dr) {
        if (dr.select) {
            dragSelect(p);
        } else if (state.tool === 'brush') {
            // Interpolate so fast strokes don't leave gaps.
            for (const [x, y] of lineCells(dr.last.x, dr.last.y, p.x, p.y)) stamp(x, y, dr.cell);
        } else if (state.tool === 'half') {
            const a = [dr.last.x, dr.last.y * 2 + dr.last.half], b = [p.x, p.y * 2 + p.half];
            for (const [x, hy] of lineCells(a[0], a[1], b[0], b[1])) dabHalf(x, hy >> 1, hy & 1, dr);
        } else if (state.tool === 'line' || state.tool === 'rect') {
            updateShapePreview(p);
        }
        dr.last = p;
    }
    if (!prev || !state.hover || prev.x !== p.x || prev.y !== p.y || prev.half !== p.half || dr) {
        renderOverlay();
        updateStatus();
    }
});

function updateShapePreview(p) {
    const dr = state.drag, s = dr.start;
    if (state.tool === 'line') {
        dr.preview = lineCells(s.x, s.y, p.x, p.y).map(([x, y]) => [x, y, dr.cell]);
    } else {
        const style = dr.secondary ? 'brush' : $('rect-style').value;
        dr.preview = rectCells(s.x, s.y, p.x, p.y, style, $('rect-filled').checked, dr.cell);
    }
}

function endDrag() {
    clearInterval(sprayTimer); sprayTimer = null;
    const dr = state.drag;
    if (!dr) return;
    if (dr.select) { endSelect(); renderOverlay(); return; }
    if (dr.preview) for (const [x, y, c] of dr.preview) paint(x, y, c);
    state.drag = null;
    settleUndo();
    renderOverlay();
}

/** Takes back the stroke in progress, as if it never started. */
function cancelDrag() {
    clearInterval(sprayTimer); sprayTimer = null;
    const dr = state.drag;
    if (!dr) return;
    if (dr.select) { cancelSelect(); return; }
    state.drag = null;
    state.doc.restore(state.undo.pop());
    state.redo = dr.redo;
    renderAll();
    markDirty();
}

overlay.addEventListener('pointerup', e => {
    if (tap && tap.id === e.pointerId) { const t = tap; tap = null; t.run(); }
    endDrag();
});
overlay.addEventListener('pointercancel', () => { tap = null; endDrag(); });
overlay.addEventListener('pointerleave', () => { state.hover = null; renderOverlay(); updateStatus(); });

// ------------------------------------------------------------------ hand tool
// Hold Space and drag (or drag with the middle mouse button) to pan, like Photoshop.
// While the text tool has a cursor, Space types a space instead.
let spaceHeld = false, pan = null;
const stageEl = $('stage');
function setSpaceHeld(on) {
    spaceHeld = on;
    stageEl.classList.toggle('hand', on);
    if (!on && pan) endPan();
}
document.addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isFormField(document.activeElement) || document.querySelector('dialog[open]') || $('menus').contains(document.activeElement)) return;
    if (state.tool === 'text' && state.textCursor) return;
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();   // Space would click it
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) setSpaceHeld(true);
}, true);
document.addEventListener('keyup', e => { if (e.code === 'Space' && spaceHeld) { e.preventDefault(); setSpaceHeld(false); } }, true);
window.addEventListener('blur', () => setSpaceHeld(false));
function endPan() {
    if (!pan) return;
    try { stageEl.releasePointerCapture(pan.id); } catch (e) { /* already released */ }
    pan = null;
    stageEl.classList.remove('panning');
}
stageEl.addEventListener('pointerdown', e => {
    if (!(spaceHeld && e.button === 0) && e.button !== 1) return;
    if (e.target.closest('#preview-box')) return;
    e.preventDefault(); e.stopPropagation();   // keep the tools from painting
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY, sl: stageEl.scrollLeft, st: stageEl.scrollTop };
    stageEl.setPointerCapture(e.pointerId);
    stageEl.classList.add('panning');
}, true);
stageEl.addEventListener('pointermove', e => {
    if (!pan || e.pointerId !== pan.id) return;
    e.stopPropagation();
    stageEl.scrollLeft = pan.sl - (e.clientX - pan.x);
    stageEl.scrollTop = pan.st - (e.clientY - pan.y);
}, true);
stageEl.addEventListener('pointerup', e => { if (pan && e.pointerId === pan.id) { e.stopPropagation(); endPan(); } }, true);
stageEl.addEventListener('pointercancel', endPan, true);
stageEl.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
stageEl.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });   // no middle-click autoscroll / paste

// ------------------------------------------------------------------ touch
// Two fingers on the canvas area zoom the art, in the editor's own whole steps, and drag it around.
// One finger still paints. After a pinch nothing paints until every finger has lifted.
// This runs on touch events, not pointer events: on iPhones (every browser there is Safari inside)
// only stopping the touch itself reliably keeps the page from zooming and taking the fingers away.
let pinch = null;
const fingersOnCanvas = e => [...e.touches].filter(t => t.target === stageEl || $('canvas-wrap').contains(t.target));

function pinchSpan([a, b]) {
    return {
        x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
        dist: Math.max(40, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    };
}
function startPinch(fingers) {
    tap = null;
    const dr = state.drag;
    if (dr) {
        // the first finger's dab wasn't meant, but a real stroke is worth keeping
        const real = performance.now() - dr.time > 500 && (dr.last.x !== dr.start.x || dr.last.y !== dr.start.y);
        if (real) endDrag(); else cancelDrag();
    }
    state.hover = null;
    renderOverlay();
    const s = pinchSpan(fingers), r = $('canvas-wrap').getBoundingClientRect();
    // the spot of the art between the fingers, which stays between them
    pinch = { dist: s.dist, zoom: state.zoom, fx: (s.x - r.left) / r.width, fy: (s.y - r.top) / r.height };
}
function movePinch(fingers) {
    const s = pinchSpan(fingers), want = pinch.zoom * s.dist / pinch.dist;
    // steps a bit past the middle between two zooms, so it doesn't flicker between them
    let z = state.zoom;
    while (z < 8 && want > Math.sqrt(z * (z + 1)) * 1.04) z++;
    while (z > 1 && want < Math.sqrt(z * (z - 1)) / 1.04) z--;
    if (z !== state.zoom) setZoom(z, s.x, s.y);
    const r = $('canvas-wrap').getBoundingClientRect();
    stageEl.scrollLeft += r.left + pinch.fx * r.width - s.x;
    stageEl.scrollTop += r.top + pinch.fy * r.height - s.y;
}
stageEl.addEventListener('touchstart', e => {
    if (e.touches.length === 1) pinch = null;   // the first finger down: forget a pinch whose end got lost
    const f = fingersOnCanvas(e);
    if (f.length < 2) return;
    if (e.cancelable) e.preventDefault();
    startPinch(f);
}, { passive: false });
stageEl.addEventListener('touchmove', e => {
    if (!pinch) return;
    if (e.cancelable) e.preventDefault();
    const f = fingersOnCanvas(e);
    if (f.length >= 2) movePinch(f);
}, { passive: false });
function liftFinger(e) {
    if (!pinch) return;
    const f = fingersOnCanvas(e);
    if (f.length >= 2) startPinch(f);        // a third finger lifted: carry on with the two left
    else if (!f.length) pinch = null;
}
stageEl.addEventListener('touchend', liftFinger);
stageEl.addEventListener('touchcancel', liftFinger);
stageEl.addEventListener('gesturestart', e => e.preventDefault());   // Safari's own name for a pinch

// Quick taps are clicks, not the browser's double-tap zoom. The CSS says so too (touch-action), but
// iPhones don't always listen, so the second of two quick taps is stopped here and clicked by hand.
// Lists and text boxes keep their own taps: a click by hand wouldn't open them.
let lastTap = -1e9, tapStart = null;
document.addEventListener('touchstart', e => {
    const t = e.changedTouches[0];
    tapStart = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, time: e.timeStamp } : null;
}, { capture: true, passive: true });
document.addEventListener('touchend', e => {
    const t = e.changedTouches[0], s = tapStart;
    tapStart = null;
    // a drag, a long press or several fingers isn't a tap
    if (!s || Math.hypot(t.clientX - s.x, t.clientY - s.y) > 12 || e.timeStamp - s.time > 500) { lastTap = -1e9; return; }
    const quick = e.timeStamp - lastTap < 500;
    lastTap = e.timeStamp;
    if (!quick || !e.cancelable || e.target.closest('select, textarea, input:not([type=checkbox])')) return;
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: t.clientX, clientY: t.clientY }));
}, { capture: true, passive: false });

// ------------------------------------------------------------------ keyboard

// ---- text tool options: big letters, case, drop shadow

const BIG_W = 8, BIG_H = 4;          // a big letter: the CGA 8×8 glyph drawn with half blocks
const bigText = () => state.text.font === 'big' && hasHalfBlocks();
const textStep = () => bigText() ? { w: BIG_W, h: BIG_H } : { w: 1, h: 1 };
let cgaBits = null;
const shadowCells = new Map();       // idx -> 'ch,fg' of cells the drop shadow drew (so letters may cover them)

function isShadowCell(x, y) {
    const i = state.doc.idx(x, y), c = state.doc.get(x, y);
    return shadowCells.get(i) === c.ch + ',' + c.fg;
}
function isEmptyCell(x, y) {
    return G.blank.has(state.doc.get(x, y).ch) || isShadowCell(x, y);
}

/** The palette entry nearest to a darkened foreground, never the fg or bg itself. */
function shadowColour() {
    const p = pal(), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const want = rgb(p[state.fg]).map(v => v * 0.45);
    let best = 8, bd = Infinity;
    p.forEach((h, i) => {
        if (i === state.fg || i === state.bg) return;
        const d = rgb(h).reduce((s, v, k) => s + (v - want[k]) ** 2, 0);
        if (d < bd) { bd = d; best = i; }
    });
    return best;
}

// 1337 5p34k, after the BBS / warez / IRC scene. Real leet was never a 1:1 cipher, so it stays
// inconsistent on purpose: only some letters swap for digits (picked by a hash of where the word
// sits, so a word always comes out the same), and when a word ends it gets its scene spelling:
// the -> teh, hacker -> haxx0r, owned -> pwnt, plurals -> z, -er -> 0r, -cks -> x, and so on.
const LEET_CHARS = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', g: '9' };
const LEET_DENSITY = 0.5;
const LEET_WORDS = {
    the: 'teh', and: '&', you: ['j00', 'u'], your: 'ur', are: 'r', to: '2', too: '2', for: '4', before: 'b4',
    because: 'cuz', cause: 'cuz', please: 'plz', thanks: 'thx', okay: 'k', ok: 'k', like: 'liek', that: 'taht',
    elite: ['1337', 'l33t', '31337'], eleet: '31337', leet: 'l33t', newbie: 'n00b', newbies: 'n00bz', noob: 'n00b',
    woot: 'w00t', zeroday: '0day', cool: ['kewl', 'k00l'], crew: 'krew', clan: 'klan', dude: 'd00d', dudes: 'd00dz',
    hacker: ['haxx0r', 'h4x0r'], hackers: ['haxx0rz', 'h4x0rz'], hack: 'hax', hacks: 'hax', hacked: 'hax0r3d',
    cracker: 'kr4x0r', crackers: 'kr4x0rz', own: 'pwn', owns: 'pwnz', owned: ['pwnt', 'pwnd', 'pwn3d'], owner: 'pwn0r',
    rock: 'r0xx0r', rocks: ['r0xx0rz', 'rox'], suck: 'suxx0r', sucks: ['suxx0rz', 'sux'], lamer: ['l4m3r', 'lam0r'],
    lamers: ['lam0rz', 'l4m3rz'], loser: 'l0s0r', losers: 'l0s0rz', porn: 'pr0n', box: 'b0x', boxes: 'b0x3n',
    fear: 'ph34r', fat: 'phat', freak: 'phreak', freaks: 'phreakz', file: 'phile', files: ['filez', 'philez'],
    phone: 'f0n3', skills: 'skillz', kiddie: 'kiddie', kiddies: 'kiddiez', rules: 'rulez', banned: 'bann3d',
    greets: 'gr33tz', greetings: 'gr33tz', later: 'l8r', great: 'gr8', warez: 'warez', omg: 'OMG', wtf: 'WTF',
};
/** A stable 0..1 number for a spot in a word, so the same word in the same place always looks the same. */
function leetRoll(x0, y, k) {
    let h = (x0 * 73856093) ^ (y * 19349663) ^ ((k + 1) * 83492791);
    h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function leetLetter(c, x0, y, k) {
    const n = LEET_CHARS[c.toLowerCase()];
    return n && leetRoll(x0, y, k) < LEET_DENSITY ? n : c.toLowerCase();
}
function leetWord(raw, x0 = 0, y = 0) {
    const w = raw.toLowerCase(), pick = v => Array.isArray(v) ? v[Math.floor(leetRoll(x0, y, 99) * v.length)] : v;
    if (LEET_WORDS[w]) return pick(LEET_WORDS[w]);
    let base = w, plural = false;
    if (base.length > 3 && base.endsWith('s') && !base.endsWith('ss')) { base = base.slice(0, -1); plural = true; }
    const r = leetRoll(x0, y, 98);
    base = base.replace(/cker$/, r < 0.5 ? 'xx0r' : 'x0r').replace(/(ck|k)s?$/, m => plural || m.endsWith('s') ? 'x' : m)
        .replace(/([^aeiou])(er|or)$/, '$10r');
    if (base.length > 4 && base.endsWith('ed')) base = base.slice(0, -2) + ['3d', 'd', 't'][Math.floor(r * 3)];
    if (plural && base.endsWith('x')) plural = false;
    const out = [...base].map((c, k) => /[a-z]/.test(c) ? leetLetter(c, x0, y, k) : c).join('');
    return plural ? out + 'z' : out;
}

/** Applies the case option to one typed character. Elite case: words start lowercase, the rest is upper, i stays small.
 *  1337: a e t o s i g b become 4 3 7 0 5 1 6 8, the rest lowercase. */
function applyCase(c, wordStart) {
    switch (state.text.case) {
        case 'upper': return c.toUpperCase();
        case 'lower': return c.toLowerCase();
        case 'elite':
            if (!/\p{L}/u.test(c)) return c;
            if (c.toLowerCase() === 'i' || wordStart) return c.toLowerCase();
            return c.toUpperCase();
        default: return c;
    }
}
function atWordStart() {
    const tc = state.textCursor, w = textStep().w;
    if (tc.x <= tc.startX || tc.x - w < 0) return true;
    for (let dx = 1; dx <= w; dx++) if (!isEmptyCell(tc.x - dx, tc.y)) return false;
    return true;
}

// Big letters are drawn as pixels: each cell holds two (▀ top, ▄ bottom). The drop shadow of a
// big letter is the same shape one pixel right and one down, so it hugs the letter.
const shadowPx = new Map();          // 'x,py' -> colour of pixels the big-letter shadow drew

function cgaPixel(code, px, py) {
    if (!cgaBits) cgaBits = decodeFont(BP_FONTS['IBM CGA 8x8'].data);
    if (px < 0 || py < 0 || px >= 8 || py >= 8) return 0;
    return (cgaBits[code * 8 + py] >> (7 - px)) & 1;
}

/** Writes a cell from its two pixel colours, keeping bright colours in front (no iCE needed). */
function paintPixels(x, y, t, b, sc) {
    const bg = state.bg;
    if (t !== b && t !== bg && b !== bg && t > 7 && b > 7) { if (b === sc) b = bg; else t = bg; }
    let cell;
    if (t === b) cell = t === bg ? { ch: 32, fg: null, bg } : { ch: G.full, fg: t, bg };
    else if (t === bg || (b > 7 && t <= 7)) cell = { ch: G.lower, fg: b, bg: t };
    else cell = { ch: G.upper, fg: t, bg: b };
    paint(x, y, cell);
}
function pixelsOf(x, y) {
    return cellHalves(x, y) || null;
}

/** Stamps one big letter (a CP437 code of the CGA font) at the text cursor. */
function stampBig(code) {
    const tc = state.textCursor, doc = state.doc, fg = state.fg, bg = state.bg;
    const shadow = state.text.shadow, sc = shadow ? shadowColour() : null;
    const W = BIG_W + (shadow ? 1 : 0), H = BIG_H + (shadow ? 1 : 0);
    for (let dy = 0; dy < H; dy++) for (let dx = 0; dx < W; dx++) {
        const x = tc.x + dx, y = tc.y + dy;
        if (!doc.inBounds(x, y)) continue;
        const inBox = dx < BIG_W && dy < BIG_H, cur = pixelsOf(x, y);
        if (!inBox && !cur) continue;                        // a text glyph next door: leave it
        const out = [0, 1].map(h => {
            const px = dx, py = dy * 2 + h, key = x + ',' + (y * 2 + h);
            const was = cur ? cur[h] : bg;
            const keptShadow = shadowPx.get(key) === was;
            if (inBox && cgaPixel(code, px, py)) { shadowPx.delete(key); return fg; }
            if (shadow && cgaPixel(code, px - 1, py - 1) && (was === bg || keptShadow || inBox)) { shadowPx.set(key, sc); return sc; }
            if (inBox) return keptShadow ? was : bg;
            return was;
        });
        if (cur && !inBox && out[0] === cur[0] && out[1] === cur[1]) continue;
        paintPixels(x, y, out[0], out[1], sc);
    }
}

/** Draws cells (with a drop shadow if wanted) at the cursor. cells: [dx, dy, code|null]. */
function stampText(cells) {
    const tc = state.textCursor, doc = state.doc;
    if (state.text.shadow) {
        const sc = shadowColour(), cover = new Set(cells.filter(c => c[2] != null).map(([dx, dy]) => dx + ',' + dy));
        for (const [dx, dy, code] of cells) {
            const x = tc.x + dx + 1, y = tc.y + dy + 1;
            if (code == null || code === 32 || cover.has((dx + 1) + ',' + (dy + 1)) || !doc.inBounds(x, y) || !isEmptyCell(x, y)) continue;
            paint(x, y, { ch: code, fg: sc, bg: null });
            const c = doc.get(x, y);
            shadowCells.set(doc.idx(x, y), c.ch + ',' + c.fg);
        }
    }
    for (const [dx, dy, code] of cells) {
        const x = tc.x + dx, y = tc.y + dy;
        if (!doc.inBounds(x, y)) continue;
        if (code == null) {
            // the empty parts of a big letter: clear old art, but keep a neighbour's shadow
            if (!isShadowCell(x, y)) paint(x, y, { ch: 32, fg: null, bg: state.bg });
            continue;
        }
        shadowCells.delete(doc.idx(x, y));
        paint(x, y, { ch: code, fg: state.fg, bg: state.bg });
    }
}

/** Types a Unicode character at the text cursor, with the case, big-letter and shadow options. */
/** The case option on top of a 1337 word (UPPER makes TEH H4X0R, eLiTE makes tEH H4X0R). */
const leetCased = w => [...w].map((c, k) => applyCase(c, k === 0)).join('');

/** The word being typed in 1337 mode: where it starts and what was actually typed. */
let leetWordState = null;
function leetCurrent() {
    const tc = state.textCursor, lw = leetWordState;
    if (!tc || !lw || lw.y !== tc.y || tc.x !== Math.min(state.doc.w - 1, lw.x0 + lw.raw.length * lw.step)) return null;
    return lw;
}
/** At the end of a word, rewrites it in its full 1337 spelling (it may get shorter or longer). */
function finishLeetWord() {
    const lw = leetCurrent(), tc = state.textCursor;
    leetWordState = null;
    if (!lw || !lw.raw || !state.text.leet) return;
    const typed = leetCased([...lw.raw].map((c, k) => leetLetter(c, lw.x0, lw.y, k)).join('')), word = leetCased(leetWord(lw.raw, lw.x0, lw.y));
    if (word === typed) return;
    pushUndo();
    tc.x = lw.x0;
    for (let k = 0; k < typed.length; k++) eraseText(lw.x0 + k * lw.step, tc.y);
    for (const ch of word) putText(ch);
    settleUndo();
}

/** Draws one character (already cased) at the cursor and moves on, without undo bookkeeping. */
function putText(c) {
    const tc = state.textCursor;
    if (bigText()) {
        const code = uniMap('IBM CGA 8x8').get(c);
        if (code == null) return false;
        stampBig(code);
        tc.x = Math.min(state.doc.w - 1, tc.x + BIG_W);
    } else {
        const m = uniMap(state.fontName);
        if (!m.has(c)) return false;
        stampText([[0, 0, m.get(c)]]);
        if (tc.x < state.doc.w - 1) tc.x++;
    }
    return true;
}

function typeText(c) {
    const tc = state.textCursor;
    if (!tc) return;
    if (state.text.leet) {
        if (/\p{L}/u.test(c)) {
            let lw = leetCurrent();
            if (!lw) lw = leetWordState = { x0: tc.x, y: tc.y, raw: '', step: textStep().w };
            const k = lw.raw.length;
            lw.raw += c;
            return putTyped(applyCase(leetLetter(c, lw.x0, lw.y, k), k === 0));
        } else {
            finishLeetWord();
            // the shift-key slip of an excited typist: !!!!! comes out !!1!11
            const prev = tc.x > 0 ? curTable()[state.doc.get(tc.x - textStep().w, tc.y).ch] : '';
            if (c === '!' && (prev === '!' || prev === '1') && leetRoll(tc.x, tc.y, 7) < 0.5) c = '1';
        }
        return putTyped(c);
    }
    c = applyCase(c, atWordStart());
    return putTyped(c);
}

/** Types an already-cased character with its own undo step. */
function putTyped(c) {
    const tc = state.textCursor;
    if (bigText()) {
        const code = uniMap('IBM CGA 8x8').get(c);
        if (code == null) return;
        pushUndo();
        stampBig(code);
        tc.x = Math.min(state.doc.w - 1, tc.x + BIG_W);
    } else {
        const m = uniMap(state.fontName);
        if (!m.has(c)) return;
        return typeChar(m.get(c));
    }
    cursorBlinkOn = true;
    renderOverlay();
}

function typeChar(code) {
    const tc = state.textCursor;
    if (!tc) return;
    pushUndo();
    if (bigText()) {
        // a glyph from the picker or F-keys: draw that code's CGA letter if the charsets agree, else skip
        const u = charTable(state.fontName)[code], cga = u != null ? uniMap('IBM CGA 8x8').get(u) : null;
        if (cga != null) { stampBig(cga); tc.x = Math.min(state.doc.w - 1, tc.x + BIG_W); }
    } else {
        stampText([[0, 0, code]]);
        if (tc.x < state.doc.w - 1) tc.x++;
    }
    cursorBlinkOn = true;
    renderOverlay();
}

function eraseText(x, y) {
    const { w, h } = textStep(), big = bigText();
    for (let dy = 0; dy <= h; dy++) for (let dx = 0; dx <= w; dx++) {
        const cx = x + dx, cy = y + dy;
        if (!state.doc.inBounds(cx, cy)) continue;
        if (dx < w && dy < h) {
            shadowCells.delete(state.doc.idx(cx, cy));
            for (const k of [0, 1]) shadowPx.delete(cx + ',' + (cy * 2 + k));
            paint(cx, cy, { ch: 32, fg: null, bg: state.bg });
        } else if (big) {
            // the letter's shadow spilling out of its box
            const cur = pixelsOf(cx, cy);
            if (!cur) continue;
            const out = [0, 1].map(k => {
                const key = cx + ',' + (cy * 2 + k);
                if (shadowPx.get(key) === cur[k]) { shadowPx.delete(key); return state.bg; }
                return cur[k];
            });
            if (out[0] !== cur[0] || out[1] !== cur[1]) paintPixels(cx, cy, out[0], out[1], null);
        } else if (dx === w && dy === h && isShadowCell(cx, cy)) {
            // only this letter's own shadow, one down and right; it never changed the background, so leave that
            shadowCells.delete(state.doc.idx(cx, cy));
            paint(cx, cy, { ch: 32, fg: null, bg: null });
        }
    }
}

function moveTextCursor(dx, dy) {
    const tc = state.textCursor;
    tc.x = Math.max(0, Math.min(state.doc.w - 1, tc.x + dx));
    tc.y = Math.max(0, Math.min(state.doc.h - 1, tc.y + dy));
    cursorBlinkOn = true;
    renderOverlay();
    updateStatus();
}

function isFormField(el) {
    return el && el.id !== 'phone-keys' && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA');
}

document.addEventListener('keydown', e => {
    if (isFormField(document.activeElement) || document.querySelector('dialog[open]')) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key;

    if (ctrl && (k === 'z' || k === 'Z')) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (ctrl && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
    if (ctrl && (k === 's' || k === 'S')) { e.preventDefault(); actions.save(); return; }

    const f = /^F(\d+)$/.exec(k);
    if (f && +f[1] >= 1 && +f[1] <= 10) {
        e.preventDefault();
        const code = FKEY_GLYPHS[+f[1] - 1];
        chooseGlyph(code);
        return;
    }

    if (state.tool === 'text' && state.textCursor && !ctrl) {
        const tc = state.textCursor;
        switch (k) {
            case 'ArrowLeft': e.preventDefault(); return moveTextCursor(-1, 0);
            case 'ArrowRight': e.preventDefault(); return moveTextCursor(1, 0);
            case 'ArrowUp': e.preventDefault(); return moveTextCursor(0, -1);
            case 'ArrowDown': e.preventDefault(); return moveTextCursor(0, 1);
            case 'Home': e.preventDefault(); tc.x = 0; return moveTextCursor(0, 0);
            case 'End': e.preventDefault(); tc.x = state.doc.w - 1; return moveTextCursor(0, 0);
            case 'Enter': e.preventDefault(); finishLeetWord(); tc.x = tc.startX; return moveTextCursor(0, textStep().h);
            case 'Backspace': {
                e.preventDefault();
                const lw = leetCurrent();
                if (lw) { lw.raw = lw.raw.slice(0, -1); if (!lw.raw) leetWordState = null; }
                if (bigText() && tc.x > tc.startX) tc.x -= (tc.x - tc.startX) % BIG_W || BIG_W;   // back to the last letter, even after the edge clipped one
                else tc.x = Math.max(0, tc.x - textStep().w);
                pushUndo(); eraseText(tc.x, tc.y);
                return moveTextCursor(0, 0);
            }
            case 'Delete':
                e.preventDefault();
                pushUndo(); eraseText(tc.x, tc.y);
                return renderOverlay();
            case 'Escape': finishLeetWord(); state.textCursor = null; return renderOverlay();
        }
        if (k.length === 1 || [...k].length === 1) {
            e.preventDefault();
            typeText(k);
            return;
        }
        return;
    }
    if ((ctrl || state.tool === 'select') && selectKey(k, ctrl, e.altKey)) { e.preventDefault(); return; }
    if (ctrl || e.altKey) return;

    const toolKeys = { m: 'select', b: 'brush', h: 'half', t: 'text', l: 'line', r: 'rect', s: 'spray', f: 'fill', i: 'pick' };
    if (['1', '2', '3'].includes(k) && ['brush', 'spray', 'fill'].includes(state.tool)) {
        const i = +k - 1;
        if (state.tool === 'brush') setBrushSize(i + 1);
        else if (state.tool === 'fill') setFill({ spacing: i + 2 });
        else setSpray({ size: [2, 4, 7][i] });
        return;
    }
    const lk = k.toLowerCase();
    if (toolKeys[lk]) { setTool(toolKeys[lk]); return; }
    switch (k) {
        case 'x': case 'X': swapColours(); break;
        case 'p': case 'P': togglePreview(); break;
        case 'g': case 'G': state.grid = !state.grid; renderOverlay(); break;
        case '[': state.fg = (state.fg + 15) % 16; updateBrushUI(); break;
        case ']': state.fg = (state.fg + 1) % 16; updateBrushUI(); break;
        case '{': state.bg = (state.bg + 15) % 16; updateBrushUI(); break;
        case '}': state.bg = (state.bg + 1) % 16; updateBrushUI(); break;
        case '+': case '=': setZoom(Math.min(8, state.zoom + 1)); break;
        case '-': setZoom(Math.max(1, state.zoom - 1)); break;
    }
});

document.addEventListener('paste', e => {
    if (isFormField(document.activeElement)) return;
    const text = e.clipboardData.getData('text');
    if (isOurBlock(text)) { e.preventDefault(); pasteBlock(state.hover); return; }
    if (!text) return;
    e.preventDefault();
    if (state.tool !== 'text' || !state.textCursor) {
        toast('pick the text tool (T) and click where the paste should go');
        return;
    }
    const tc = state.textCursor, m = uniMap(state.fontName);
    pushUndo();
    text.replace(/\r\n?/g, '\n').split('\n').forEach((line, dy) => {
        Array.from(line).forEach((c, dx) => {
            if (m.has(c)) paint(tc.startX + dx, tc.y + dy, { ch: m.get(c), fg: state.fg, bg: state.bg });
        });
    });
    settleUndo();
});

// ------------------------------------------------------------------ palettes

const CUSTOM = 'custom';
function buildPaletteSelect() {
    const sel = $('palette-select');
    sel.innerHTML = '';
    Object.keys(PALETTES).forEach(n => sel.add(new Option(n, n)));
    sel.add(new Option(CUSTOM, CUSTOM));
    // The visible picker: each palette's name over a strip of its 16 colours.
    const list = $('pal-list');
    list.innerHTML = '';
    for (const n of Object.keys(PALETTES)) {
        const item = document.createElement('button');
        item.type = 'button'; item.className = 'pal-item'; item.dataset.name = n;
        item.append(n, paletteStrip(PALETTES[n]));
        item.addEventListener('click', () => {
            closePaletteList();
            sel.value = n;
            sel.dispatchEvent(new Event('change'));
        });
        list.appendChild(item);
    }
}
function paletteStrip(colours) {
    const strip = document.createElement('span');
    strip.className = 'pal-strip';
    colours.forEach(c => { const s = document.createElement('span'); s.style.background = c; strip.appendChild(s); });
    return strip;
}
function updatePaletteButton() {
    const n = state.doc.meta.paletteName;
    $('pal-button').replaceChildren(n === CUSTOM ? 'custom' : n);   // the swatches below already show the colours
    document.querySelectorAll('.pal-item').forEach(i => i.classList.toggle('current', i.dataset.name === n));
}
function closePaletteList() { $('pal-list').hidden = true; }
$('pal-button').addEventListener('click', e => {
    e.stopPropagation();
    const list = $('pal-list');
    list.hidden = !list.hidden;
    if (!list.hidden) { const cur = list.querySelector('.current'); if (cur) cur.scrollIntoView({ block: 'nearest' }); }
});
document.addEventListener('click', e => { if (!$('pal-picker').contains(e.target)) closePaletteList(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePaletteList(); });

/** The die beside the picker: a random palette, never the one you already have. */
$('pal-die').addEventListener('click', e => {
    const names = Object.keys(PALETTES).filter(n => n !== state.doc.meta.paletteName);
    const sel = $('palette-select');
    sel.value = names[Math.floor(Math.random() * names.length)];
    sel.dispatchEvent(new Event('change'));
    BP_DIE.roll(!stillMotion());
    if (e.detail) e.currentTarget.blur();   // after a mouse click the keys go back to the canvas; from the keyboard you can keep rolling
});

/** Re-renders everything after the document's palette changed. */
function applyPalette(dirty = true) {
    const m = state.doc.meta;
    if (!PALETTES[m.paletteName] || PALETTES[m.paletteName].join() !== m.palette.join()) {
        // Recognise a preset by its colours, otherwise it's custom.
        const match = Object.keys(PALETTES).find(n => PALETTES[n].join() === m.palette.join());
        m.paletteName = match || CUSTOM;
    }
    $('palette-select').value = m.paletteName;
    updatePaletteButton();
    buildAtlases(state.fontName);
    buildPalette();
    renderAll();
    updateBrushUI();
    if (dirty) markDirty();
}

$('palette-select').addEventListener('change', e => {
    const n = e.target.value;
    e.target.blur();
    if (n === CUSTOM) { toast('shift-click a swatch to change a color'); applyPalette(false); return; }
    pushUndo();
    state.doc.meta.palette = PALETTES[n].slice();
    state.doc.meta.paletteName = n;
    applyPalette();
});

let editingSwatch = -1;
let swatchUndoPending = false;
function editSwatch(i, swatch) {
    editingSwatch = i;
    swatchUndoPending = true;   // one undo step per colour-picker session, not one per drag of the picker
    const input = $('color-edit'), r = swatch.getBoundingClientRect();
    input.style.left = r.left + 'px'; input.style.top = r.bottom + 'px';   // the browser's color picker opens beside it
    input.value = pal()[i];
    if (input.showPicker) { try { input.showPicker(); return; } catch (e) { /* fall back */ } }
    input.click();
}
$('color-edit').addEventListener('input', e => {
    if (editingSwatch < 0) return;
    if (swatchUndoPending) { pushUndo(); swatchUndoPending = false; }
    state.doc.meta.palette = pal().slice();
    state.doc.meta.palette[editingSwatch] = e.target.value;
    applyPalette();
});

// ------------------------------------------------------------------ UI: tools, palette, glyphs

// The options bar (under the title bar) shows the current tool's options. Patterns and rectangle styles open as a
// gallery of samples under their button, which only covers the art while you choose. The hidden list keeps the value.
const galleries = [];
function addGallery(name, sel, draw) {
    const btn = $(name + '-button'), list = $(name + '-list');
    const items = [...sel.options].map(o => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.value = o.value;
        b.append(document.createElement('canvas'), o.text);
        b.addEventListener('click', () => { sel.value = o.value; sel.dispatchEvent(new Event('change')); show(false); b.blur(); });
        return b;
    });
    list.append(...items);
    const refresh = () => {
        btn.firstElementChild.textContent = sel.selectedOptions[0].text;
        if (list.hidden) return;
        for (const b of items) {
            draw(b.firstElementChild, b.dataset.value);
            b.classList.toggle('on', b.dataset.value === sel.value);
            b.setAttribute('aria-pressed', String(b.dataset.value === sel.value));
        }
    };
    const show = on => {
        list.hidden = !on;
        btn.setAttribute('aria-expanded', String(on));
        if (!on) return;
        refresh();
        const r = btn.getBoundingClientRect(), d = dpr(), at = v => Math.round(v * d) / d / uiZoom;
        list.style.left = at(Math.max(4, Math.min(r.left, innerWidth - list.offsetWidth * uiZoom - 4))) + 'px';
        list.style.top = at($('tool-options').getBoundingClientRect().bottom - 1 / d) + 'px';
    };
    btn.addEventListener('click', e => { e.preventDefault(); show(list.hidden); });
    document.addEventListener('pointerdown', e => { if (!list.contains(e.target) && !btn.contains(e.target)) show(false); });
    galleries.push({ refresh, show });
}
addGallery('pattern', $('fill-pattern'), drawPatternSample);
addGallery('rect', $('rect-style'), drawRectSample);
const refreshGalleries = () => galleries.forEach(g => g.refresh());
const closeGalleries = () => galleries.forEach(g => g.show(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGalleries(); });
window.addEventListener('resize', closeGalleries);

/** Grays out the options that do nothing right now (their ticks stay, for when they count again), and says in
 *  words what the "changes" ticks leave alone. */
function syncOptions() {
    const off = (id, on, why) => {
        const box = $(id), label = box.parentElement;
        label.dataset.title ??= label.title;
        box.disabled = on;
        label.classList.toggle('off', on);
        label.title = on ? why : label.dataset.title;
    };
    const style = $('rect-style').value, rect = state.tool === 'rect', crop = rect && style === 'sparkle';
    off('rect-filled', style === 'sparkle', 'Crop marks have no inside to fill');
    const solid = state.fill.pattern === 'solid';
    off('fill-invert', solid, 'A solid fill has no pattern to invert');
    off('fill-gaps', solid, 'A solid fill has no gaps');
    // crop marks and built-up shades bring their own glyphs and colors, an empty frame its own glyphs
    const shades = state.tool === 'spray' && state.spray.build && G.shades.length > 0;
    const frame = rect && style !== 'brush' && !crop && !$('rect-filled').checked;
    const why = crop ? 'Crop marks always draw their own characters in the foreground color'
        : shades ? 'Building up shades always changes the glyph and its color, never the background'
        : 'A frame always draws its own characters in the foreground color';
    off('affect-char', crop || shades || frame, why);
    off('affect-fg', crop || shades || frame, why);
    off('affect-bg', crop || shades, why);
    const { ch, fg, bg } = state.affect;
    const says = { 111: '', 110: 'keeps the backgrounds', 101: 'keeps the color each glyph had', 100: 'swaps glyphs, keeps their colors',
        '011': 'recolors, keeps the glyphs', '010': 'recolors glyphs, keeps the rest', '001': 'recolors backgrounds, keeps the glyphs', '000': 'nothing ticked, nothing changes' };
    $('affect-say').textContent = crop || shades || frame ? '' : says[`${+ch}${+fg}${+bg}`];
    refreshGalleries();
}
$('rect-style').addEventListener('change', () => { syncOptions(); drawToolTiles(); });
function setBrushSize(n) {
    state.brushSize = n;
    document.querySelectorAll('#brush-size button').forEach(b => b.classList.toggle('on', +b.dataset.size === n));
    renderOverlay();
}
function setSpray(opts) {
    Object.assign(state.spray, opts);
    document.querySelectorAll('#spray-size button').forEach(b => b.classList.toggle('on', +b.dataset.size === state.spray.size));
    document.querySelectorAll('#spray-flow button').forEach(b => b.classList.toggle('on', +b.dataset.flow === state.spray.flow));
    $('spray-build').checked = state.spray.build;
    syncOptions();
    renderOverlay();
}
document.querySelectorAll('#brush-size button').forEach(b => b.addEventListener('click', () => { setBrushSize(+b.dataset.size); b.blur(); }));
document.querySelectorAll('#spray-size button').forEach(b => b.addEventListener('click', () => { setSpray({ size: +b.dataset.size }); b.blur(); }));
document.querySelectorAll('#spray-flow button').forEach(b => b.addEventListener('click', () => { setSpray({ flow: +b.dataset.flow }); b.blur(); }));
$('spray-build').addEventListener('change', e => { setSpray({ build: e.target.checked }); e.target.blur(); });
function setFill(opts) {
    Object.assign(state.fill, opts);
    const f = state.fill;
    $('fill-pattern').value = f.pattern;
    document.querySelectorAll('#fill-spacing button').forEach(b => b.classList.toggle('on', +b.dataset.spacing === f.spacing));
    $('fill-spacing').classList.toggle('off', f.pattern === 'solid' || FILL_SHADES.includes(f.pattern));
    $('fill-invert').checked = f.invert;
    $('fill-gaps').checked = f.gaps;
    syncOptions();
    drawToolTiles();
}
$('fill-pattern').addEventListener('change', e => { setFill({ pattern: e.target.value }); e.target.blur(); });
document.querySelectorAll('#fill-spacing button').forEach(b => b.addEventListener('click', () => { setFill({ spacing: +b.dataset.spacing }); b.blur(); }));
$('fill-invert').addEventListener('change', e => { setFill({ invert: e.target.checked }); e.target.blur(); });
$('fill-gaps').addEventListener('change', e => { setFill({ gaps: e.target.checked }); e.target.blur(); });
$('text-font').addEventListener('change', e => {
    if (e.target.value === 'big' && !hasHalfBlocks()) {
        toast(`${state.fontName} has no half-block characters for big letters`, 'error');
        e.target.value = 'normal';
    }
    state.text.font = e.target.value; e.target.blur(); renderOverlay();
});
$('text-case').addEventListener('change', e => { state.text.case = e.target.value; e.target.blur(); });
$('text-leet').addEventListener('change', e => { finishLeetWord(); state.text.leet = e.target.checked; e.target.blur(); });
$('text-shadow').addEventListener('change', e => { state.text.shadow = e.target.checked; e.target.blur(); });
$('rect-filled').addEventListener('change', e => { e.target.blur(); syncOptions(); drawToolTiles(); });

// The UI text uses the 8x16 VGA webfont at 16px. On a 150% display that is 1.5 screen pixels per
// font pixel, so glyphs blur and spacing goes uneven. Zooming the text areas (header, side panel,
// status bar, pop-ups) by ceil(dpr)/dpr makes it a whole 2 screen pixels per font pixel.
// The canvas area and toolbar tiles are not zoomed: they do their own pixel snapping.
const UI_ZOOMED = ['header', '#panel', '#mini', '#panel-tab span', '#status', '#options-row', '#pattern-list', '#rect-list', '#toast', '#confirm', '#name-dlg', '#canvas-dlg', '#prefs-dlg', '#about', '#zoom-bar', '#phone-bar'];
let uiZoom = 1;
function applyUiZoom() {
    const d = dpr();
    uiZoom = Math.max(1, Math.ceil(d - 0.001)) / d;
    for (const sel of UI_ZOOMED) { const el = document.querySelector(sel); if (el) el.style.zoom = uiZoom === 1 ? '' : uiZoom; }
    document.documentElement.style.setProperty('--ui', uiZoom);
    snapUi();
    placeZoomBar();
    if (window.drawSoundIcon) drawSoundIcon();
    if (window.drawFanIcon) drawFanIcon();
    BP_DIE.attach($('pal-die').firstElementChild, uiZoom);
    drawPixelIcon($('undo-button').firstElementChild, BP_UNDO, 'rgb(4, 236, 4)', uiZoom);
    drawPixelIcon($('redo-button').firstElementChild, BP_REDO, 'rgb(4, 236, 4)', uiZoom);
}
/** Puts the zoomed text areas on whole screen pixels, so their text lands on the pixel grid. */
function snapUi() {
    // A zoomed panel stretched by the grid would come out uiZoom times too tall: size it to its row.
    const panel = $('panel'), main = document.querySelector('main');
    if (panel && main) {
        const st = $('status'), bottom = st ? st.getBoundingClientRect().top : innerHeight;
        for (const el of [panel, $('mini')]) el.style.height = Math.max(120, bottom - main.getBoundingClientRect().top) / uiZoom + 'px';
        // on a phone the panel may cover the stage, but not push itself off the screen
        panel.style.maxWidth = Math.floor((document.documentElement.clientWidth - $('toolbar').offsetWidth - $('panel-tab').offsetWidth) / uiZoom) + 'px';
    }
    placePreview();
    drawMini();
    for (const sel of ['#panel', '#mini', '#panel-tab span', '#status']) { const el = document.querySelector(sel); if (el) snapToDevicePixels(el, uiZoom); }
    snapToDevicePixels($('canvas-wrap'));   // the header or panel may have moved the stage by a fraction of a pixel
}

// The side panel folds down to a narrow bar (see drawMini) with the long, thin tab on its edge, which
// leaves the rest of its room to the art.
let panelOpen = true;
function setPanelOpen(on) {
    const stage = $('stage'), fitted = state.zoom === fitZoom();
    const middle = () => { const r = stage.getBoundingClientRect(); return [r.left + stage.clientWidth / 2, r.top + stage.clientHeight / 2]; };
    const frac = v => Math.max(0, Math.min(1, v || 0));
    const [mx, my] = middle(), was = overlay.getBoundingClientRect();
    const fx = frac((mx - was.left) / was.width), fy = frac((my - was.top) / was.height);
    panelOpen = on;
    document.querySelector('main').classList.toggle('panel-closed', !on);
    const tab = $('panel-tab');
    tab.title = on ? 'Fold the side panel to a narrow bar' : 'Open the whole side panel';
    tab.setAttribute('aria-expanded', String(on));
    snapUi();
    if (on) drawGlyphPicker();   // it couldn't measure its room while folded away
    if (fitted) {                // art that filled the window still does
        const z = fitZoom();
        if (z !== state.zoom) setZoom(z);
        centerView();
    } else {                     // else the middle of the view stays the middle
        padStage();
        const [nx, ny] = middle(), now = overlay.getBoundingClientRect();
        stage.scrollLeft += now.left + fx * now.width - nx;
        stage.scrollTop += now.top + fy * now.height - ny;
        snapToDevicePixels($('canvas-wrap'));
        placeScreen();
    }
    placeZoomBar();
}
function togglePanel() {
    if (phone.on) return phone.flip('glyphs');
    setPanelOpen(!panelOpen);
    try { localStorage.setItem('bitpainter.panel', panelOpen ? '1' : '0'); } catch (e) { /* ignore */ }
}
$('panel-tab').addEventListener('click', togglePanel);
/** MORE, under the folded bar's glyphs: opens the panel at the full glyph picker. */
$('mini-more').addEventListener('click', () => {
    togglePanel();
    if (phone.on) return;
    const sec = $('glyph-section');
    if (sec.classList.contains('collapsed')) sec.querySelector('h2').click();
    sec.scrollIntoView({ block: 'nearest' });
});
/** How the panel starts: the way you last left it, else open, but folded where the "screen too small"
 *  note shows (the same test as in the CSS), so a phone has room for the art. */
function startPanel() {
    if (phone.on) return setPanelOpen(false);
    let saved = null;
    try { saved = localStorage.getItem('bitpainter.panel'); } catch (e) { /* ignore */ }
    const small = matchMedia('(max-width: 900px), (max-height: 500px), (pointer: coarse) and (not (any-pointer: fine))').matches;
    setPanelOpen(saved === null ? !small : saved === '1');
}

// Header logo: the app name in a bitmap font, glyphs trimmed and set 1px apart (no DOS cell gaps).
const LOGO = { text: 'bitpainter', font: 'IBM VGA 8x16', bold: false, gap: 1 };

/** The logo as rows of '#' and '.', one character per pixel. */
function logoBits(opt = LOGO) {
    const f = BP_FONTS[opt.font], bits = decodeFont(f.data), fh = f.h;
    const code = ch => { const t = charTable(opt.font); const i = t ? t.indexOf(ch) : -1; return i >= 0 ? i : ch.charCodeAt(0); };
    let y0 = fh, y1 = -1;
    const glyphs = [...opt.text].map(ch => {
        const k = code(ch), rows = [];
        for (let y = 0; y < fh; y++) { const r = bits[k * fh + y]; rows.push(opt.bold ? (r | (r >> 1)) & 0xff : r); }
        let l = 8, r = -1;
        rows.forEach((v, y) => { for (let x = 0; x < 8; x++) if (v & (0x80 >> x)) { l = Math.min(l, x); r = Math.max(r, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
        return r < 0 ? { rows, l: 0, w: 3 } : { rows, l, w: r - l + 1 };
    });
    const out = [];
    for (let y = y0; y <= y1; y++) {
        out.push(glyphs.map(g => { let t = ''; for (let x = 0; x < g.w; x++) t += g.rows[y] & (0x80 >> (g.l + x)) ? '#' : '.'; return t; }).join('.'.repeat(opt.gap)));
    }
    return out;
}

function drawLogo(opt = LOGO) {
    stopSheen();
    const c = $('logo-canvas'), d = dpr(), s = Math.max(1, Math.round(d * uiZoom));   // one pixel of the zoomed UI font
    const rows = logoBits(opt), W = rows[0].length, h = rows.length;
    c.width = W * s; c.height = h * s;
    // The header is zoomed by uiZoom, so divide it back out to keep whole screen pixels.
    c.style.width = (W * s / d / uiZoom) + 'px'; c.style.height = (h * s / d / uiZoom) + 'px';
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    rows.forEach((r, y) => { for (let x = 0; x < W; x++) if (r[x] === '#') ctx.fillRect(x * s, y * s, s, s); });
    snapToDevicePixels(c, uiZoom);   // a canvas off the screen-pixel grid would blur
}

// The sheen on the logo (js/sheen.js), on a canvas of its own over it that is only there while it plays.
let sheen = null, sheenRun = null;
function stopSheen() {
    if (!sheenRun) return;
    cancelAnimationFrame(sheenRun.frame);
    sheenRun.canvas.remove();
    sheenRun = null;
}
/** beats: when the announcer's syllables start (js/sound.js). */
function playSheen(beats) {
    stopSheen();
    if (stillMotion()) return;
    if (!sheen) {
        const f = BP_FONTS[LOGO.font], bits = decodeFont(f.data), bin = v => v.toString(2).padStart(8, '0').replace(/0/g, '.').replace(/1/g, '#');
        const noise = [1, 3, 4, 6, 15, 21, 35, 36, 38, 63, 64, 88, 157, 171, 206, 224, 232, 234, 237, 240].map(k => Array.from(bits.slice(k * f.h + 2, k * f.h + f.h), bin));
        sheen = titleSheen(logoBits(), noise);
    }
    const logo = $('logo-canvas'), c = document.createElement('canvas'), d = dpr(), s = Math.max(1, Math.round(d * uiZoom)), unit = s / d / uiZoom;
    c.id = 'logo-sheen';
    c.width = (sheen.W + 2 * sheen.MX) * s; c.height = (sheen.H + 2 * sheen.MY) * s;
    c.style.width = c.width / s * unit + 'px'; c.style.height = c.height / s * unit + 'px';
    $('logo').append(c);
    const a = logo.getBoundingClientRect(), b = c.getBoundingClientRect();   // exactly over the logo, on its pixel grid
    c.style.left = (a.left - b.left) / uiZoom - sheen.MX * unit + 'px';
    c.style.top = (a.top - b.top) / uiZoom - sheen.MY * unit + 'px';
    snapToDevicePixels(c, uiZoom);
    const ctx = c.getContext('2d'), name = sheen.next(), seed = Math.floor(Math.random() * 1000), start = performance.now();
    const run = sheenRun = { canvas: c, frame: 0 };
    const step = now => {
        const px = sheen.frame(name, Math.max(0, now - start), beats, seed);
        if (sheenRun !== run) return;
        if (!px) { stopSheen(); return; }
        ctx.clearRect(0, 0, c.width, c.height);
        for (const [at, color] of px) {
            const [x, y] = at.split(',').map(Number);
            ctx.fillStyle = color;
            ctx.fillRect((x + sheen.MX) * s, (y + sheen.MY) * s, s, s);
        }
        run.frame = requestAnimationFrame(step);
    };
    run.frame = requestAnimationFrame(step);
}

/** Toolbar buttons are drawn as pixel "build tiles" (see icons.js). */
function drawToolTiles() {
    document.querySelectorAll('.tool').forEach(b => {
        let c = b.querySelector('canvas.tile');
        if (!c) {
            c = document.createElement('canvas');
            c.className = 'tile';
            b.replaceChildren(c);
        }
        let name = b.dataset.tool;
        if (name === 'rect' && $('rect-filled').checked && $('rect-style').value !== 'sparkle') name = 'rectFilled';
        const on = b.dataset.tool === state.tool;
        drawToolTile(c, name, phone.on ? '' : b.dataset.key, on, pal()[state.fg], phone.tileScale());
        snapToDevicePixels(c);
        if (phone.on && on) phone.toolTile(name);
    });
}

function setTool(t) {
    if (t === 'half' && !hasHalfBlocks()) {
        toast(`${state.fontName} has no half-block characters: try the brush with F1-F10`, 'error');
        t = 'brush';
    }
    if (state.drag && state.drag.select) endDrag();
    state.tool = t;
    if (t !== 'select' && state.sel) setSel(null);   // what floated stays where it is
    if (t !== 'text') state.textCursor = null;
    document.querySelectorAll('.tool').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
    drawToolTiles();
    document.querySelectorAll('#tool-options .opts').forEach(o => { o.hidden = o.dataset.for !== t; });
    $('affects').hidden = !['brush', 'spray', 'line', 'rect', 'fill'].includes(t);   // the others have their own rules
    closeGalleries();
    syncOptions();
    overlay.style.cursor = t === 'text' ? 'text' : 'crosshair';
    renderOverlay();
    updateStatus();
    phone.toolChanged();
}

function setZoom(z, clientX, clientY) {
    // Keep the art under the anchor point (the mouse, or the middle of the view) in place.
    const stage = $('stage'), wrap = $('canvas-wrap');
    const sr = stage.getBoundingClientRect();
    if (clientX === undefined) { clientX = sr.left + stage.clientWidth / 2; clientY = sr.top + stage.clientHeight / 2; }
    const before = wrap.getBoundingClientRect();
    const fx = (clientX - before.left) / Math.max(1, before.width);
    const fy = (clientY - before.top) / Math.max(1, before.height);
    BP_TRANSITIONS.stop();   // a running intro is sized for the old zoom
    state.zoom = z;
    $('zoom-reset').textContent = z + '×';
    sizeCanvases();
    const after = wrap.getBoundingClientRect();
    stage.scrollLeft += after.left + fx * after.width - clientX;
    stage.scrollTop += after.top + fy * after.height - clientY;
    snapToDevicePixels(wrap);
    placeScreen();
    drawGlyphPicker();
    updateStatus();   // the status bar names the zoom too
}

let wheelAcc = 0;
function onWheelZoom(e) {
    // Scroll wheel over the canvas zooms in and out around the pointer.
    e.preventDefault();
    wheelAcc += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    if (Math.abs(wheelAcc) < 60) return;
    const step = wheelAcc < 0 ? 1 : -1;
    wheelAcc = 0;
    const z = Math.max(1, Math.min(8, state.zoom + step));
    if (z !== state.zoom) setZoom(z, e.clientX, e.clientY);
}

/** The biggest whole zoom (1x to 8x) at which the whole canvas fits in the stage with a margin round it. */
function fitZoom() {
    if (phone.on) return phone.fitZoom();
    const stage = $('stage'), d = dpr(), { w, h } = state.doc;
    const bar = $('zoom-bar').offsetHeight * uiZoom + 12;                  // keep clear of the zoom buttons
    const room = { w: stage.clientWidth - 2 * 32, h: stage.clientHeight - 2 * 6 - bar };
    let z = 1;
    while (z < 8 && w * CW * (z + 1) / d <= room.w && h * CH * (z + 1) / d <= room.h) z++;
    return z;
}

function centerView() {
    const stage = $('stage');
    padStage();   // the pasteboard margins must be there, or the scroll gets clamped
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
    stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
    // a piece taller than the view starts at its top, the way you'd read it, not halfway down
    const wrap = $('canvas-wrap'), wr = wrap.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    if (wr.height > sr.height - 2 * 6) stage.scrollTop += wr.top - sr.top - 6;
    if (phone.on) phone.placeArt();
    snapToDevicePixels(wrap);
    placeScreen();
    requestAnimationFrame(followPreview);   // after the preview has taken the new piece's size
}

function buildPalette() {
    for (const box of [$('palette'), $('mini-palette')]) fillPalette(box);
}
function fillPalette(box) {
    box.innerHTML = '';
    pal().forEach((c, i) => {
        const s = document.createElement('button');
        s.className = 'swatch';
        s.dataset.color = i;
        s.style.background = c;
        const ice = i > 7 && !machineColors(state.fontName);
        s.title = `${i}: ${c}${ice ? ' (bright: as background this needs iCE colors)' : ''}  ·  shift-click to edit`;
        s.addEventListener('click', e => {
            if (e.shiftKey) return editSwatch(i, s);
            if (phone.on && phone.aim === 'bg') state.bg = i; else state.fg = i;
            updateBrushUI();
        });
        s.addEventListener('contextmenu', e => { e.preventDefault(); state.bg = i; updateBrushUI(); });
        box.appendChild(s);
    });
}

/** A glyph picked from a list or an F-key: the text cursor types it, any other tool takes it as its brush. */
function chooseGlyph(code) {
    if (state.tool === 'text' && state.textCursor) { typeChar(code); noteGlyph(code); }
    else state.glyph = code;
    updateBrushUI();
}

// The folded panel's bar: colors, swatches and the last glyphs used, so painting goes on without the
// full panel. Codes mean different things on different machines, so each character set has its own list.
const RECENT_MAX = 10;
let recentGlyphs = {}, recentTick = 0;   // charset -> [{ code, used }]
try {
    for (const [cs, saved] of Object.entries(JSON.parse(localStorage.getItem('bitpainter.recentGlyphs') || '{}'))) {
        const list = saved.filter(g => Number.isInteger(g.code) && g.code >= 0 && g.code < 256 && Number.isFinite(g.used)).slice(0, RECENT_MAX);
        if (list.length) recentGlyphs[cs] = list;
        recentTick = Math.max(recentTick, ...list.map(g => g.used));
    }
} catch (e) { recentGlyphs = {}; }
/** This character set's list. A new one starts with the F-key glyphs, so the bar is useful straight away. */
function recentList() {
    const cs = curFont().charset;
    if (!recentGlyphs[cs]) recentGlyphs[cs] = [...new Set(FKEY_GLYPHS)].map((code, i) => ({ code, used: -100 - i }));
    return recentGlyphs[cs];
}
/** Remembers a used glyph. One that's already listed keeps its place, so nothing moves under the mouse;
 *  a new one goes on top and the one unused for longest drops out. */
function noteGlyph(code) {
    const list = recentList(), known = list.find(g => g.code === code), newest = Math.max(...list.map(g => g.used));
    if (!known || known.used < newest) {
        if (known) known.used = ++recentTick;
        else list.unshift({ code, used: ++recentTick });
        if (list.length > RECENT_MAX) list.splice(list.indexOf(list.reduce((a, g) => (g.used < a.used ? g : a))), 1);
        try { localStorage.setItem('bitpainter.recentGlyphs', JSON.stringify(recentGlyphs)); } catch (e) { /* ignore */ }
    }
    drawMini();
}
/** The buttons of the recent glyphs, made once: the folded bar on a desktop and the row on a phone share them. */
function miniButtons() {
    const box = $('mini-glyphs');
    while (box.children.length < RECENT_MAX) {
        const b = document.createElement('button');
        b.type = 'button';
        b.appendChild(document.createElement('canvas'));
        b.addEventListener('click', e => { chooseGlyph(+b.dataset.code); if (e.detail) b.blur(); });
        box.appendChild(b);
    }
    return [...box.children];
}
/** Sizes the bar like the toolbar's tiles, and shows as many of the recent glyphs as fit under the swatches. */
function drawMini() {
    if (phone.on) return phone.drawGlyphs();
    if (panelOpen) return;
    const bar = $('mini'), box = $('mini-glyphs'), d = dpr(), s = Math.max(1, Math.round(2 * d)), px = v => v * s / d / uiZoom;
    bar.style.setProperty('--mini-w', px(TILE_W) + 'px');
    bar.style.setProperty('--mini-gap', px(2) + 'px');
    const w = (TILE_W - 2) / 2, h = Math.max(CH + 4, w);   // a cell, in font pixels
    // whole rows of two; the glyphs used last are the ones that stay when there's room for fewer
    const more = $('mini-more'), room = bar.clientHeight - box.offsetTop - parseFloat(getComputedStyle(bar).paddingBottom)
        - more.offsetHeight - parseFloat(getComputedStyle(more).marginTop);   // MORE always stays in view
    const n = 2 * Math.max(1, Math.floor((room + px(2) + 0.5) / px(h + 2)));
    const list = recentList(), shown = new Set(list.slice().sort((a, b) => b.used - a.used).slice(0, n));
    const buttons = miniButtons();
    const glyphs = list.filter(g => shown.has(g)), fg = pickerFg();
    buttons.forEach((b, i) => {
        b.hidden = i >= glyphs.length;
        if (b.hidden) return;
        const code = glyphs[i].code, on = code === state.glyph, c = b.firstElementChild, ctx = c.getContext('2d');
        b.dataset.code = code;
        b.title = `${hex(code)} (${code}) · ${glyphName(code)}`;
        b.setAttribute('aria-label', glyphName(code));
        b.setAttribute('aria-pressed', String(on));
        c.width = w * s; c.height = h * s;
        c.style.width = px(w) + 'px'; c.style.height = px(h) + 'px';
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = on ? 'rgb(4, 236, 4)' : '#333'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = pal()[state.bg]; ctx.fillRect(s, s, c.width - 2 * s, c.height - 2 * s);
        drawGlyph(ctx, code, fg, null, Math.floor((w - CW) / 2) * s, (h - CH) / 2 * s, s);
        snapToDevicePixels(c, uiZoom);
    });
}
$('mini-swap').addEventListener('click', e => { swapColours(); e.currentTarget.blur(); });
$('mini').addEventListener('scroll', () => document.querySelectorAll('#mini canvas').forEach(c => snapToDevicePixels(c, uiZoom)));

const glyphCanvas = $('glyphs');
/** Screen pixels per font pixel in the glyph picker: the same as the canvas at its default 2x zoom. */
const pickerScale = () => phone.on ? phone.pickerScale() : Math.max(2, Math.round(dpr() >= 2 ? dpr() : 2));

/** The picker lays the 256 glyphs out 32 wide when the panel has room (8 rows, no scrolling), else 16. */
let pickerCols = 16;
function drawGlyphPicker() {
    const ctx = glyphCanvas.getContext('2d'), s = pickerScale(), d = dpr();
    const gap = s, cw = CW * s + gap, chh = CH * s + gap;   // one font pixel of space between glyphs
    const avail = ($('glyph-section').clientWidth || 300) * uiZoom * d;   // the section's width in screen pixels
    pickerCols = avail >= 32 * cw + gap ? 32 : 16;
    const rows = 256 / pickerCols;
    glyphCanvas.width = pickerCols * cw + gap; glyphCanvas.height = rows * chh + gap;
    // drawn in screen pixels: the panel is zoomed, so divide that back out
    glyphCanvas.style.width = (glyphCanvas.width / d / uiZoom) + 'px';
    glyphCanvas.style.height = (glyphCanvas.height / d / uiZoom) + 'px';
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, glyphCanvas.width, glyphCanvas.height);
    const pfg = pickerFg();
    for (let i = 0; i < 256; i++) {
        const x = (i % pickerCols) * cw + gap, y = Math.floor(i / pickerCols) * chh + gap;
        drawGlyph(ctx, i, pfg, state.bg, x, y, s);
        if (i === state.glyph || i === pickerHover) {
            ctx.strokeStyle = i === state.glyph ? 'rgb(4, 236, 4)' : '#ffffff'; ctx.lineWidth = gap;
            ctx.strokeRect(x - gap / 2, y - gap / 2, CW * s + gap, CH * s + gap);
        }
    }
    snapToDevicePixels(glyphCanvas, uiZoom);
    drawFkeyRow(pfg);
    showGlyphInfo(pickerHover >= 0 ? pickerHover : state.glyph);
}

// F1-F10 quick picks: a row of slots above the grid, each glyph labelled with its key.
const fkeyCanvas = $('fkeys');
let fkeyHover = -1;
function fkeyGeom() {
    const s = pickerScale(), gap = s;
    const slotW = Math.max(CW * s, 11 * s) + 2 * gap;   // wide enough for the glyph or "F10" in the 3x5 font
    return { s, gap, slotW, slotH: CH * s + 2 * gap + 7 * s };
}
function drawFkeyRow(pfg) {
    const d = dpr(), { s, gap, slotW, slotH } = fkeyGeom(), ctx = fkeyCanvas.getContext('2d');
    fkeyCanvas.width = 10 * slotW + gap; fkeyCanvas.height = slotH;
    fkeyCanvas.style.width = (fkeyCanvas.width / d / uiZoom) + 'px';
    fkeyCanvas.style.height = (fkeyCanvas.height / d / uiZoom) + 'px';
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, fkeyCanvas.width, fkeyCanvas.height);
    const px = (x, y, w = 1, h = 1) => ctx.fillRect(x * s, y * s, w * s, h * s);
    FKEY_GLYPHS.forEach((code, i) => {
        const x0 = i * slotW + gap, gx = x0 + Math.floor((slotW - gap - CW * s) / 2);
        ctx.fillStyle = pal()[state.bg]; ctx.fillRect(x0, gap, slotW - gap, CH * s);
        drawGlyph(ctx, code, pfg, state.bg, gx, gap, s);
        if (code === state.glyph || i === fkeyHover) {
            ctx.strokeStyle = code === state.glyph ? 'rgb(4, 236, 4)' : '#ffffff'; ctx.lineWidth = gap;
            ctx.strokeRect(x0 - gap / 2, gap / 2, slotW, CH * s + gap);
        }
        const label = 'F' + (i + 1), lw = label.length * 4 - 1;
        ctx.fillStyle = '#777';
        miniText((x, y, w, h) => ctx.fillRect(x * s, y * s, (w || 1) * s, (h || 1) * s), ctx, label,
            Math.round((x0 + (slotW - gap) / 2) / s - lw / 2), Math.round((CH * s + 2 * gap) / s) + 1);
    });
    snapToDevicePixels(fkeyCanvas, uiZoom);
}
function fkeyIndex(e) {
    const r = fkeyCanvas.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left) / r.width * 10);
    return i >= 0 && i < 10 ? i : -1;
}
fkeyCanvas.addEventListener('click', e => {
    const i = fkeyIndex(e);
    if (i < 0) return;
    chooseGlyph(FKEY_GLYPHS[i]);
});
fkeyCanvas.addEventListener('mousemove', e => {
    const i = fkeyIndex(e);
    if (i !== fkeyHover) { fkeyHover = i; drawGlyphPicker(); }
    if (i >= 0) { showMagnifier(FKEY_GLYPHS[i], e.clientX, e.clientY); showGlyphInfo(FKEY_GLYPHS[i]); }
});
fkeyCanvas.addEventListener('mouseleave', () => { fkeyHover = -1; $('glyph-mag').hidden = true; drawGlyphPicker(); });

/** The glyphs' color: fg, or the most contrasting color if fg and bg are the same (they'd vanish). */
function pickerFg() {
    let pfg = state.fg;
    if (pal()[pfg] === pal()[state.bg]) {
        const [r, g, b] = hexRGB(pal()[state.bg]);
        let best = -1;
        pal().forEach((c, i) => { const [r2, g2, b2] = hexRGB(c), dd = 2 * (r - r2) ** 2 + 4 * (g - g2) ** 2 + 3 * (b - b2) ** 2; if (dd > best) { best = dd; pfg = i; } });
    }
    return pfg;
}

// Small glyphs, big targets: each glyph's hit cell includes the gaps around it, the cell under the
// mouse gets an outline, and a crisp magnifier follows the mouse.
let pickerHover = -1;
function pickerCode(e) {
    const r = glyphCanvas.getBoundingClientRect(), rows = 256 / pickerCols;
    const gx = Math.min(pickerCols - 1, Math.floor((e.clientX - r.left) / r.width * pickerCols));
    const gy = Math.min(rows - 1, Math.floor((e.clientY - r.top) / r.height * rows));
    return gx < 0 || gy < 0 ? -1 : gy * pickerCols + gx;
}
glyphCanvas.addEventListener('click', e => {
    const code = pickerCode(e);
    if (code < 0 || code > 255) return;
    chooseGlyph(code);
});
glyphCanvas.addEventListener('mousemove', e => {
    const code = pickerCode(e);
    if (code !== pickerHover) { pickerHover = code; drawGlyphPicker(); }
    showMagnifier(code, e.clientX, e.clientY);
});
glyphCanvas.addEventListener('mouseleave', () => { pickerHover = -1; $('glyph-mag').hidden = true; drawGlyphPicker(); });

/** Under the grid: the hovered (or selected) glyph's codes and F-key, then its name. */
function showGlyphInfo(code) {
    const fk = FKEY_GLYPHS.indexOf(code);
    const u = curTable()[code].codePointAt(0), isPrivate = u >= 0xE000 && u <= 0xF8FF;
    const uni = u && !isPrivate ? ` · U+${u.toString(16).toUpperCase().padStart(4, '0')}` : '';
    $('glyph-line').textContent = `${hex(code)} (${code})${uni}${fk >= 0 ? ' · F' + (fk + 1) : ''}${code === state.glyph ? ' · selected' : ''}\n${glyphName(code)}`;
}

/** The magnifier lives outside the zoomed panel and is drawn in whole screen pixels, so it stays sharp. */
function showMagnifier(code, mx, my) {
    const m = $('glyph-mag');
    if (code < 0) { m.hidden = true; return; }
    const d = dpr(), s = pickerScale() * 4, pad = s;
    m.width = CW * s + 2 * pad; m.height = CH * s + 2 * pad;
    m.style.width = (m.width / d) + 'px'; m.style.height = (m.height / d) + 'px';
    const ctx = m.getContext('2d');
    ctx.imageSmoothingEnabled = false;   // whole pixels, no blur
    ctx.fillStyle = pal()[state.bg]; ctx.fillRect(0, 0, m.width, m.height);
    drawGlyph(ctx, code, pickerFg(), state.bg, pad, pad, s);
    m.hidden = false;
    // just outside the glyph grid's left edge (over the canvas), level with the cursor, so it
    // never hides the glyphs being hunted through; on whole screen pixels
    const w = m.width / d, h = m.height / d, grid = $('glyph-scroll').getBoundingClientRect();
    let x = grid.left - 10 - w, y = my - h / 2;
    if (x < 4) x = mx + 18;
    y = Math.max(4, Math.min(innerHeight - h - 4, y));
    m.style.left = Math.round(x * d) / d + 'px'; m.style.top = Math.round(y * d) / d + 'px';
}

/**
 * What a font holds at a code with no Unicode twin. Some Amiga fonts keep inverted letters there,
 * others leave the code blank or put a placeholder box in it.
 */
const glyphKinds = {};
function glyphKind(font, code) {
    if (fontGroup(font) === 'C64') return code > 127 ? 'inverted' : 'special';
    if (/[\ue000-\uf8ff]/.test(charTable(font)[code]) && BP_GLYPH_NAMES[charTable(font)[code]]) return 'special';   // a logo
    const kinds = glyphKinds[font] || (glyphKinds[font] = {});
    if (kinds[code]) return kinds[code];
    const f = BP_FONTS[font], bits = decodeFont(f.data), twin = uniMap(font).get(plainChar(font, code));
    let ink = 0, off = 0;   // pixels set, and pixels that differ from the plain letter turned inside out
    for (let y = 0; y < f.h; y++) {
        const row = bits[code * f.h + y], flipped = bits[twin * f.h + y] ^ 0xFF;
        for (let x = 8 - f.w; x < 8; x++) { ink += row >> x & 1; off += (row ^ flipped) >> x & 1; }
    }
    // hand-drawn twins can sit a pixel off the plain letter, so allow a loose match
    return kinds[code] = !ink ? 'blank' : off < f.h * f.w * 0.45 ? 'inverted' : 'special';
}

/**
 * A glyph's official name (Unicode's), lowercase. Turned-inside-out glyphs go by the plain character's
 * name: "inverse" as in Unicode's own INVERSE BULLET, or "reverse" on the C64, after its RVS ON key.
 */
function glyphName(code) {
    const c = curTable()[code], p = plainChar(state.fontName, code), c64 = fontGroup(state.fontName) === 'C64';
    if (c === '\u0000') return 'blank';
    const own = BP_GLYPH_NAMES[c];
    if (own && (c !== '\u00a0' || c64 || glyphKind(state.fontName, code) !== 'inverted')) return own;
    const kind = glyphKind(state.fontName, code);
    if (kind !== 'inverted') return kind === 'blank' ? 'blank' : 'placeholder box';
    return (c64 ? 'reverse ' : 'inverse ') + (own || BP_GLYPH_NAMES[p]);
}

function hex(n) { return '0x' + n.toString(16).toUpperCase().padStart(2, '0'); }

function swapColours() { [state.fg, state.bg] = [state.bg, state.fg]; updateBrushUI(); }
$('swap-colours').addEventListener('click', e => { swapColours(); e.currentTarget.blur(); });

function updateBrushUI() {
    document.querySelectorAll('.fg-chip').forEach(c => { c.style.background = pal()[state.fg]; });
    document.querySelectorAll('.bg-chip').forEach(c => { c.style.background = pal()[state.bg]; });
    document.querySelectorAll('.swatch').forEach(s => {
        const i = +s.dataset.color;
        s.classList.toggle('fg', i === state.fg);
        s.classList.toggle('bg', i === state.bg);
        s.textContent = i === state.fg && i === state.bg ? 'FB' : i === state.fg ? 'F' : i === state.bg ? 'B' : '';
        const [r, g, b] = hexRGB(pal()[i]);
        s.style.color = r * 0.3 + g * 0.59 + b * 0.11 > 110 ? '#000' : '#fff';
    });
    drawGlyphPicker();
    noteGlyph(state.glyph);
    drawToolTiles();   // the brush tile's bristles show the foreground colour
    refreshGalleries();
    renderOverlay();
    updateStatus();
}

function updateStatus() {
    const d = state.doc;
    const pos = state.textCursor && state.tool === 'text' ? state.textCursor : state.hover;
    let s = `${state.tool}  │  ${d.w}×${d.h}`;
    if (pos && d.inBounds(pos.x, pos.y)) {
        const c = d.get(pos.x, pos.y);
        s += `  │  col ${pos.x + 1} row ${pos.y + 1}  │  ${plainChar(state.fontName, c.ch)} ${hex(c.ch)} fg ${c.fg} bg ${c.bg}`;
    }
    if (d.usesIceColors()) s += '  │  iCE colors on';
    s += `  │  ${state.fontName}`;
    s += `  │  zoom ${state.zoom}× screen px${dpr() !== 1 ? ` (display scale ${Math.round(dpr() * 100)}%)` : ''}`;
    s += `  │  undo ${state.undo.length}`;
    $('status').textContent = s;
}

let toastTimer = null;
/** kind: 'info' (blip), 'warning', 'error', or null for no sound (the action made its own). */
function toast(msg, kind = 'info') {
    if (kind) BP_SOUND.play(kind);
    const t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2500);
}

function confirmBox(message) {
    return new Promise(resolve => {
        const dlg = $('confirm');
        $('confirm-message').textContent = message;
        const done = v => { dlg.close(); resolve(v); };
        $('confirm-ok').onclick = () => done(true);
        $('confirm-cancel').onclick = () => done(false);
        dlg.oncancel = () => resolve(false);
        BP_SOUND.play('warning');
        dlg.showModal();
    });
}

// ------------------------------------------------------------------ files

// Before the first save or export of a piece with no title of its own (empty, or still a demo's),
// ask for one. Asked once per piece: saving it untitled is respected after that.
const titleAsked = new WeakSet();
const isDemoTitle = t => BP_DEMOS.some(d => d.doc.meta && d.doc.meta.title === t);
function needsTitle() {
    const t = (state.doc.meta.title || '').trim();
    return !t || isDemoTitle(t);
}

/** Shows the name dialog, to 'rename', or on the way to a 'save' or 'export' of a piece with no name
 *  of its own. Resolves true to go ahead, false if cancelled. */
function nameDialog(verb) {
    return new Promise(resolve => {
        syncMetaFromForm();
        const dlg = $('name-dlg'), m = state.doc.meta;
        const t = (m.title || '').trim();
        const renaming = verb === 'rename', demo = isDemoTitle(t);
        $('name-title').value = demo && !renaming ? '' : t;
        $('name-title').placeholder = demo ? t : `bitpainter ${timestamp()}`;
        $('name-author').value = m.author || '';
        $('name-group').value = m.group || '';
        $('name-ok').textContent = verb;
        $('name-head').textContent = renaming ? 'rename' : 'name your piece';
        $('name-skip').hidden = renaming;
        $('name-skip').textContent = demo ? 'keep the old name' : `${verb} untitled`;
        $('name-why').textContent = demo && !renaming
            ? 'It still has the name of the demo you started from. Give your version its own.'
            : 'The title is also the file name. Author and group are your credits inside .ans and .html files.';
        dlg.returnValue = '';
        BP_SOUND.play('info');
        dlg.onclose = () => {
            const v = dlg.returnValue;
            if (v === 'ok') {
                pushUndo();
                $('meta-title').value = $('name-title').value.trim();
                $('meta-author').value = $('name-author').value.trim();
                $('meta-group').value = $('name-group').value.trim();
                syncMetaFromForm();
                if (state.doc.meta.title !== t) { state.doc.meta.fileName = state.doc.meta.title ? baseName() : 'untitled'; showFileName(); }
                settleUndo();
                markDirty();
            }
            if (v === 'ok' || v === 'skip') titleAsked.add(state.doc);
            resolve(v === 'ok' || v === 'skip');
        };
        dlg.showModal();
        $('name-title').focus();
        $('name-title').select();
    });
}

/** Asks for a title first if the piece needs one. False means the user backed out. */
async function nameFirst(verb) {
    syncMetaFromForm();
    if (titleAsked.has(state.doc) || !needsTitle()) return true;
    return nameDialog(verb);
}

function timestamp() {
    const t = new Date(), p = n => String(n).padStart(2, '0');
    return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} ${p(t.getHours())}${p(t.getMinutes())}`;
}

function baseName() {
    const t = (state.doc.meta.title || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
    return t || `bitpainter ${timestamp()}`;
}

function download(data, filename, type) {
    BP_SOUND.play(filename.endsWith('.json') ? 'hddWrite' : 'floppy');   // saving goes to the hard disk, exports to a floppy
    const blob = data instanceof Blob ? data : new Blob([data], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function webfontDataURL(font = 'IBM VGA 8x16') { return 'data:font/woff2;base64,' + (BP_WEBFONTS[font] || BP_WEBFONT_WOFF2); }

function syncMetaFromForm() {
    state.doc.meta.title = $('meta-title').value;
    state.doc.meta.author = $('meta-author').value;
    state.doc.meta.group = $('meta-group').value;
}
function showFileName() {
    const n = state.doc.meta.fileName || 'untitled';
    $('file-name').textContent = n;
    document.title = `${n} · bitpainter`;
}

function syncFormFromMeta() {
    showFileName();
    $('meta-title').value = state.doc.meta.title || '';
    $('meta-author').value = state.doc.meta.author || '';
    $('meta-group').value = state.doc.meta.group || '';
}

function openDoc(doc) {
    BP_LOG('doc', 'open', doc.meta.fileName || doc.meta.title || '(untitled)', doc.w + 'x' + doc.h, doc.meta.font);
    const before = snapshotScreen();
    pushUndo();
    state.doc = doc;
    state.textCursor = null;
    syncFormFromMeta();
    afterDocReplaced();
    setZoom(fitZoom());
    centerView();
    canvasIntro(before);
}

function setupCanvas(cols, rows, font) {
    const w = Math.max(1, Math.min(1000, cols | 0)), h = Math.max(1, Math.min(2000, rows | 0));
    const newSize = w !== state.doc.w || h !== state.doc.h, newFont = font !== state.fontName;
    if (!newSize && !newFont) return;
    pushUndo();   // one step for both
    if (newSize) state.doc.resize(w, h);   // before converting, so the added cells get the same colors as the rest
    if (newFont) {
        if (fontGroup(font) !== fontGroup(state.fontName)) convertDoc(font);
        useFont(font);
    }
    afterDocReplaced();
}

// The sizes offered in canvas setup: what scene art usually comes in, then the text screens of the old
// machines, as [columns, rows, name, font]. The group for the font's machine is preferred when several fit.
const CANVAS_SIZES = {
    'scene art': [[80, 25, 'one screen'], [80, 50, 'two screens'], [80, 100, 'tall scroller'], [160, 50, 'wide'], [45, 10, 'FILE_ID.DIZ']],
    'DOS': [[80, 25, 'DOS screen', 'IBM VGA 8x16'], [40, 25, 'DOS 40 columns', 'IBM VGA 8x16'],
        [80, 43, 'EGA', 'IBM CGA 8x8'], [80, 50, 'VGA', 'IBM CGA 8x8'], [132, 43, 'SVGA', 'IBM CGA 8x8']],
    'Amiga': [[80, 25, 'Amiga NTSC', 'Amiga Topaz 2+'], [80, 32, 'Amiga PAL', 'Amiga Topaz 2+'], [80, 64, 'Amiga PAL laced', 'Amiga Topaz 2+']],
    'Commodore': [[40, 25, 'C64', 'C64 PETSCII unshifted'], [80, 25, 'C128', 'C64 PETSCII unshifted'], [22, 23, 'VIC-20', 'C64 PETSCII unshifted']],
    'Atari': [[40, 24, 'Atari 800, XL, XE', 'Atari ATASCII'], [40, 25, 'Atari ST low', 'Atari ST 8x8'],
        [80, 25, 'Atari ST medium', 'Atari ST 8x8'], [80, 25, 'Atari ST high', 'Atari ST 8x16']],
    'others': [[40, 24, 'Apple II', 'Apple II'], [80, 24, 'Apple II 80 columns', 'Apple IIe'], [32, 24, 'ZX Spectrum', 'ZX Spectrum']],
};
{
    const sel = $('doc-size');
    sel.add(new Option('custom', ''));
    for (const [group, sizes] of Object.entries(CANVAS_SIZES)) {
        const og = document.createElement('optgroup');
        og.label = group;
        for (const [w, h, name, font] of sizes) {
            const o = new Option(`${w}×${h}`.padEnd(8, '\u00a0') + name, `${w}x${h}`);
            if (font) o.dataset.font = font;
            og.append(o);
        }
        sel.append(og);
    }
    sel.addEventListener('change', () => {
        if (!sel.value) return;
        [$('doc-w').value, $('doc-h').value] = sel.value.split('x');
        // a machine's size brings its font, unless the one picked is already from that machine and as tall
        const want = sel.selectedOptions[0].dataset.font, now = $('doc-font').value;
        if (want && (fontGroup(want) !== fontGroup(now) || BP_FONTS[want].h !== BP_FONTS[now].h)) $('doc-font').value = want;
        showCanvasConvert();
    });
    for (const id of ['doc-w', 'doc-h', 'doc-font']) $(id).addEventListener('input', () => { matchCanvasSize(); showCanvasConvert(); });
}
/** Says so when the font picked in canvas setup belongs to another machine: the art gets converted. */
function showCanvasConvert() {
    const to = fontGroup($('doc-font').value), from = fontGroup(state.fontName);
    $('canvas-convert').hidden = to === from;
    $('canvas-convert').textContent = `Your art will be redrawn with look-alike ${to} characters${changesColors(state.fontName, $('doc-font').value) ? ' and colors' : ''}. You can undo it.`;
}
/** Points the size list at the entry for the columns and rows typed in, or at "custom". */
function matchCanvasSize() {
    const sel = $('doc-size'), size = `${$('doc-w').value}x${$('doc-h').value}`;
    const machine = { PC: 'DOS', Amiga: 'Amiga', C64: 'Commodore', 'Atari ST': 'Atari', 'Atari 8-bit': 'Atari' }[fontGroup($('doc-font').value)] || 'others';
    const fits = [...sel.options].filter(o => o.value === size);
    (fits.find(o => o.dataset.font === $('doc-font').value) || fits.find(o => o.parentElement.label === machine) || fits[0] || sel.options[0]).selected = true;
}

const actions = {
    async new() {
        if (!(await confirmBox('Clear the canvas? (You can still undo.)'))) return;
        pushUndo();
        const meta = { ...state.doc.meta, title: '', fileName: 'untitled' };
        signPiece(meta);
        state.doc.meta = meta;
        titleAsked.delete(state.doc);   // a fresh piece: ask for its name when it's saved
        state.doc.clear();
        ({ fg: state.fg, bg: state.bg } = docDefaults(meta.font));
        syncFormFromMeta();
        afterDocReplaced();
    },
    open() { $('file-input').click(); },
    async save() {
        if (!(await nameFirst('save'))) return;
        syncMetaFromForm();
        state.doc.meta.fileName = baseName() + '.json';
        showFileName();
        download(docToJSON(state.doc), baseName() + '.json', 'application/json');
    },
    async 'export-ans'() {
        if (!(await nameFirst('export'))) return;
        syncMetaFromForm();
        if (machineColors(state.fontName)) {
            toast(`.ans is a PC/Amiga format: save ${fontGroup(state.fontName)} art as .json, .png or .html`, 'error');
            return;
        }
        if (pal().join() !== PALETTE.join()) toast('note: .ans stores color numbers only, so ANSI viewers show it in VGA colors', 'warning');
        download(docToANS(state.doc), baseName() + '.ans', 'application/octet-stream');
    },
    async 'export-txt'() {
        if (!(await nameFirst('export'))) return;
        download(docToTXT(state.doc), baseName() + '.txt', 'text/plain;charset=utf-8');
    },
    async 'export-html'() {
        if (!(await nameFirst('export'))) return;
        syncMetaFromForm();
        download(docToHTML(state.doc, webfontDataURL(state.fontName)), baseName() + '.html', 'text/html;charset=utf-8');
    },
    async 'copy-html'() {
        try {
            await navigator.clipboard.writeText(docToPre(state.doc));
            toast('copied the <pre> block. Style it with the CSS from an .html export.');
        } catch (e) {
            toast('clipboard blocked by the browser; use the .html export instead', 'error');
        }
    },
    async 'export-png'(scale = 2) {
        if (!(await nameFirst('export'))) return;
        const c = document.createElement('canvas');
        c.width = art.width * scale; c.height = art.height * scale;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(art, 0, 0, c.width, c.height);
        c.toBlob(b => download(b, baseName() + '.png'), 'image/png');
    },
    'canvas-setup'() {
        const dlg = $('canvas-dlg');
        $('doc-w').value = state.doc.w; $('doc-h').value = state.doc.h;
        dlg.returnValue = '';
        $('doc-font').value = state.fontName;
        matchCanvasSize(); showCanvasConvert();
        dlg.onclose = () => { if (dlg.returnValue === 'ok') setupCanvas(+$('doc-w').value, +$('doc-h').value, $('doc-font').value); };
        dlg.showModal();
        $('doc-w').focus(); $('doc-w').select();
    },
    undo, redo,
    restore: restoreSession,
    rename: () => nameDialog('rename'),
};

$('file-input').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
        const name = file.name.toLowerCase();
        let doc;
        if (name.endsWith('.json')) doc = docFromJSON(await file.text());
        else if (name.endsWith('.txt')) doc = docFromTextBytes(new Uint8Array(await file.arrayBuffer()));
        else doc = docFromANS(new Uint8Array(await file.arrayBuffer()));
        if (!doc.meta.title) doc.meta.title = file.name.replace(/\.[^.]+$/, '');
        doc.meta.fileName = file.name;
        openDoc(doc);
        BP_SOUND.play('disk');
        toast(`opened ${file.name} (${doc.w}×${doc.h})`, null);
    } catch (err) {
        console.error(err);
        toast(`couldn't read ${file.name}: ${err.message}`, 'error');
    }
});

// Drag and drop a file onto the page to open it.
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (!f) return;
    const dt = new DataTransfer(); dt.items.add(f);
    $('file-input').files = dt.files;
    $('file-input').dispatchEvent(new Event('change'));
});

// ------------------------------------------------------------------ wiring

$('file-name').addEventListener('click', () => actions.rename());
document.querySelectorAll('[data-action]').forEach(b => b.addEventListener('click', () => actions[b.dataset.action]()));
document.querySelectorAll('.tool').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
// Keep keyboard shortcuts working after clicking a button.
document.querySelectorAll('button').forEach(b => b.addEventListener('mouseup', () => b.blur()));

$('affect-char').addEventListener('change', e => { state.affect.ch = e.target.checked; syncOptions(); renderOverlay(); });
$('affect-fg').addEventListener('change', e => { state.affect.fg = e.target.checked; syncOptions(); renderOverlay(); });
$('affect-bg').addEventListener('change', e => { state.affect.bg = e.target.checked; syncOptions(); renderOverlay(); });
$('zoom-out').addEventListener('click', e => { setZoom(Math.max(1, state.zoom - 1)); e.currentTarget.blur(); });
$('zoom-in').addEventListener('click', e => { setZoom(Math.min(8, state.zoom + 1)); e.currentTarget.blur(); });
$('zoom-reset').addEventListener('click', e => { if (phone.on) { setZoom(fitZoom()); centerView(); } else setZoom(1); e.currentTarget.blur(); });
/** Keeps the zoom buttons in the bottom-right corner of the canvas area, clear of the scrollbars. */
function placeZoomBar() {
    const bar = $('zoom-bar'), st = $('stage'), r = st.getBoundingClientRect();
    const d = dpr(), at = v => Math.round(v * d) / d / uiZoom;
    const w = bar.offsetWidth * uiZoom, h = bar.offsetHeight * uiZoom;
    bar.style.left = at(r.left + st.clientLeft + st.clientWidth - w - 10) + 'px';
    bar.style.top = at(r.top + st.clientTop + st.clientHeight - h - 10) + 'px';
}
window.addEventListener('resize', placeZoomBar);
['meta-title', 'meta-author', 'meta-group'].forEach(id => $(id).addEventListener('input', () => { syncMetaFromForm(); markDirty(); }));

// Export menu: one button that drops down the formats.
function loadDemo(d) {
    const doc = docFromJSON(JSON.stringify(demoVersion(d)));
    doc.meta.fileName = `${d.name} (demo)`;
    if (d.name === START.demo) signPiece(doc.meta);
    openDoc(doc);
    BP_SOUND.play('disk');
    toast(`loaded the ${d.name} demo (undo to go back)`, null);
}

// ------------------------------------------------------------------ fonts and modes
// The font picks the machine, and with it the character set and maybe the colours (MACHINE_COLORS in formats.js).
const fontSelect = $('font-select');
const GROUP_LABELS = { PC: 'PC (DOS)', Amiga: 'Amiga', C64: 'Commodore 64', 'Atari ST': 'Atari ST', 'Atari 8-bit': 'Atari 8-bit', 'Apple II': 'Apple II', 'ZX Spectrum': 'ZX Spectrum' };
for (const list of [fontSelect, $('doc-font')]) {   // the side panel's list, and the one in canvas setup
    for (const g of Object.keys(GROUP_LABELS)) {
        const og = document.createElement('optgroup');
        og.label = GROUP_LABELS[g];
        Object.entries(BP_FONTS).filter(([, f]) => f.group === g).forEach(([n]) => og.appendChild(new Option(n, n)));
        list.appendChild(og);
    }
}

/** Switches the editor to a font without touching the art (it is drawn with the new glyphs). */
function useFont(name) {
    if (!BP_FONTS[name]) name = DEFAULT_FONT;
    const charsetChanged = curFont().charset !== BP_FONTS[name].charset;
    state.fontName = name;
    state.doc.meta.font = name;
    fontSelect.value = name;
    setFontGlyphs();
    syncOptions();   // some fonts have no shades to build up
    if (charsetChanged || !FKEY_GLYPHS.length) state.glyph = hasHalfBlocks() ? G.full : FKEY_GLYPHS[0];
    if (state.tool === 'half' && !hasHalfBlocks()) setTool('brush');
}

/** Glyph bitmaps scaled to 8x8 greyscale, for finding look-alikes between character sets. */
function glyphShapes(name) {
    const f = BP_FONTS[name], bits = decodeFont(f.data), out = [];
    for (let c = 0; c < 256; c++) {
        const g = new Float32Array(64);
        for (let y = 0; y < f.h; y++) {
            const row = bits[c * f.h + y], gy = Math.min(7, Math.floor(y * 8 / f.h));
            for (let x = 0; x < 8; x++) if (row & (0x80 >> Math.floor(x * f.w / 8))) g[gy * 8 + x] += 8 / f.h;
        }
        out.push(g);
    }
    return out;
}

/** For each code in one font, the closest code in another: same character if it exists, else the nearest shape. */
function charMapping(from, to) {
    const tm = uniMap(to), ft = charTable(from), tt = charTable(to);
    const fs = glyphShapes(from), ts = glyphShapes(to);
    const map = new Uint8Array(256), reversed = new Map();
    for (let t = 0; t < 256; t++) {
        const p = plainChar(to, t);
        if (p !== tt[t] && !reversed.has(p) && glyphKind(to, t) === 'inverted') reversed.set(p, t);
    }
    for (let c = 0; c < 256; c++) {
        const u = ft[c], p = plainChar(from, c);
        if (tm.has(u)) { map[c] = tm.get(u); continue; }   // same character (or a typing alias, e.g. a -> A)
        if (u !== p && fontGroup(from) !== 'C64') {
            const kind = glyphKind(from, c);
            if (kind === 'blank') { map[c] = 32; continue; }
            if (kind === 'inverted' && p !== ' ' && tm.has(p) && !reversed.has(p)) { map[c] = tm.get(p); continue; }
        }
        // a reversed character: the same one reversed, if the other machine has it
        const twin = u !== p && glyphKind(from, c) === 'inverted' ? reversed.get(p) : null;
        if (twin != null) { map[c] = twin; continue; }
        let best = 32, bestD = Infinity;
        for (let t = 0; t < 256; t++) {
            let d = 0;
            for (let i = 0; i < 64; i++) { const v = fs[c][i] - ts[t][i]; d += v * v; }
            if (d < bestD) { bestD = d; best = t; }
        }
        map[c] = best;
    }
    return map;
}

const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function nearestColour(hex, palette) {
    const [r, g, b] = hexRGB(hex);
    let best = 0, bestD = Infinity;
    palette.forEach((p, i) => {
        const [r2, g2, b2] = hexRGB(p), d = 2 * (r - r2) ** 2 + 4 * (g - g2) ** 2 + 3 * (b - b2) ** 2;
        if (d < bestD) { bestD = d; best = i; }
    });
    return best;
}

/** The palette a font's machine starts with, and whether moving between two fonts means moving to other colours. */
const homePalette = font => (machineColors(font) || { palette: 'VGA (default)' }).palette;
const changesColors = (from, to) => homePalette(from) !== homePalette(to);

/** Moves the art to another machine's font, keeping its look: characters by look-alike, colours by nearest. */
function convertDoc(to) {
    const d = state.doc, from = state.fontName;
    const map = charMapping(from, to);
    for (let i = 0; i < d.ch.length; i++) d.ch[i] = map[d.ch[i]];
    if (changesColors(from, to)) {
        const name = homePalette(to);
        const old = pal(), next = PALETTES[name], cmap = old.map(h => nearestColour(h, next));
        for (let i = 0; i < d.fg.length; i++) { d.fg[i] = cmap[d.fg[i]]; d.bg[i] = cmap[d.bg[i]]; }
        // The brush starts fresh in the new machine's default colours: mapping it colour by colour
        // could squash fg and bg onto the same colour after a few round trips.
        ({ fg: state.fg, bg: state.bg } = docDefaults(to));
        d.meta.palette = next.slice(); d.meta.paletteName = name;
    }
}

fontSelect.addEventListener('change', async e => {
    const to = e.target.value, from = state.fontName;
    e.target.blur();
    if (to === from) return;
    pushUndo();
    if (fontGroup(to) !== fontGroup(from)) {
        const convert = await confirmBox(
            `Switch to ${GROUP_LABELS[fontGroup(to)]}: convert the art to look-alike ${fontGroup(to)} characters` +
            `${changesColors(from, to) ? ' and colors' : ''}?\n\n` +
            'OK converts it. Cancel keeps the character codes as they are, which is right when a file ' +
            'opened with the wrong font. (Either way you can undo.)');
        if (convert) convertDoc(to);
    }
    useFont(to);
    afterDocReplaced();
    toast(`font: ${to}`);
});

window.addEventListener('beforeunload', () => {
    if (!editedThisVisit) return;   // nothing new: keep whatever session is saved
    try { localStorage.setItem(AUTOSAVE_KEY, docToJSON(state.doc)); } catch (e) { /* ignore */ }
});

// Use the VGA webfont for the UI too.
try {
    const ff = new FontFace('Bitpainter VGA', `url(${webfontDataURL()})`);
    ff.load().then(f => document.fonts.add(f));
} catch (e) { /* older browser: falls back to monospace */ }

// Panel sections fold up when their heading is clicked; remembered between visits.
/** "?" buttons in section headings show or hide that section's hint (hidden by default, to save room). */
document.querySelectorAll('#panel h2 .help-btn').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();   // don't fold the section
    const hint = $(b.getAttribute('aria-controls')), sec = b.closest('section');
    if (sec.classList.contains('collapsed')) { sec.classList.remove('collapsed'); hint.hidden = false; }
    else hint.hidden = !hint.hidden;
    b.setAttribute('aria-expanded', String(!hint.hidden));
    b.blur();
}));

function setupPanelSections() {
    let folded = [];
    try { folded = JSON.parse(localStorage.getItem('bitpainter.folded2') || '["info"]'); } catch (e) { /* ignore */ }
    document.querySelectorAll('#panel section').forEach(sec => {
        const h = sec.querySelector('h2'), name = h.firstChild.textContent.trim();
        h.title = 'click to fold / unfold';
        if (folded.includes(name)) sec.classList.add('collapsed');
        h.addEventListener('click', () => {
            sec.classList.toggle('collapsed');
            const now = [...document.querySelectorAll('#panel section.collapsed h2')].map(e => e.firstChild.textContent.trim());
            try { localStorage.setItem('bitpainter.folded2', JSON.stringify(now)); } catch (e) { /* ignore */ }
        });
    });
}

/** A little pixel case fan in the header, 13×13: frame, hub and three wide propeller blades
 *  (three, not four: four bent arms at this size read as the wrong symbol).
 *  It revs up with the boot and winds down when the ambience (or all sound) is switched off. */
function fanFrame(angle) {
    const N = 13, c = (N - 1) / 2, rows = [];
    const RC = 3.3, RA = 2.9, RT = 1.6, TILT = 0.6;                // blade centre radius, half-length, half-width, pitch
    for (let y = 0; y < N; y++) {
        let r = '';
        for (let x = 0; x < N; x++) {
            const dx = x - c, dy = y - c;
            const edge = x === 0 || y === 0 || x === N - 1 || y === N - 1;
            const corner = (x < 2 || x > N - 3) && (y < 2 || y > N - 3);
            let on = (edge && !corner) || ((x === 1 || x === N - 2) && (y === 1 || y === N - 2));   // frame, rounded corners
            if (Math.hypot(dx, dy) <= 1.2) on = true;                   // hub
            for (let k = 0; k < 3 && !on; k++) {
                const th = angle + k * 2 * Math.PI / 3, ang = th + TILT;
                const u0 = dx - RC * Math.cos(th), v0 = dy - RC * Math.sin(th);
                const u = u0 * Math.cos(ang) + v0 * Math.sin(ang), v = -u0 * Math.sin(ang) + v0 * Math.cos(ang);
                if ((u / RA) ** 2 + (v / RT) ** 2 <= 1) on = true;
            }
            r += on ? '#' : '.';
        }
        rows.push(r);
    }
    return rows;
}
/** Full speed: the blades blur into a bowtie, like a spinning wheel under lights. */
function fanBlurFrame(angle) {
    const N = 13, c = (N - 1) / 2, rows = [];
    for (let y = 0; y < N; y++) {
        let r = '';
        for (let x = 0; x < N; x++) {
            const dx = x - c, dy = y - c, d = Math.hypot(dx, dy);
            const edge = x === 0 || y === 0 || x === N - 1 || y === N - 1;
            const corner = (x < 2 || x > N - 3) && (y < 2 || y > N - 3);
            let on = (edge && !corner) || ((x === 1 || x === N - 2) && (y === 1 || y === N - 2));
            if (d <= 1.2) on = true;
            else if (d < 5.3) {
                let a = ((Math.atan2(dy, dx) - angle) % Math.PI + Math.PI) % Math.PI;
                a = Math.min(a, Math.PI - a);
                if (a < 0.55) on = true;                                // two wedges meeting at the hub
            }
            r += on ? '#' : '.';
        }
        rows.push(r);
    }
    return rows;
}

function setupFanIcon() {
    const c = $('fan-icon'), FULL = 24;                                 // rad/s at full speed (about 4 turns a second)
    let angle = 0, speed = 0, target = 0, lastT = 0, raf = 0, lastKey = '', strobe = 0;
    const draw = () => {
        if (speed > FULL * 0.9) {                                       // third stage: the strobing bowtie
            const step = Math.round(strobe / (Math.PI / 12)) % 12;
            const key = 'b' + step + '|' + uiZoom;
            if (key !== lastKey) { drawPixelIcon(c, fanBlurFrame(step * Math.PI / 12), '#000', uiZoom); snapToDevicePixels(c, uiZoom); lastKey = key; }
            return;
        }
        const third = 2 * Math.PI / 3, step = Math.round(angle / (third / 12)) % 12;   // 12 frames per blade spacing
        const key = step + '|' + uiZoom;
        if (key !== lastKey) { drawPixelIcon(c, fanFrame(step * third / 12), '#000', uiZoom); snapToDevicePixels(c, uiZoom); lastKey = key; }
    };
    const tick = now => {
        const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
        lastT = now;
        // spin-up takes about a second, like the boot's fan surge; spin-down coasts for a few seconds
        speed += (target - speed) * Math.min(1, dt * (target > speed ? 2.2 : 0.7));
        if (target === 0 && speed < 0.05) speed = 0;
        angle = (angle + speed * dt) % (Math.PI * 2);
        strobe = ((strobe - 0.45 * dt) % Math.PI + Math.PI) % Math.PI;   // the bowtie creeps backwards, wagon-wheel style
        draw();
        raf = speed > 0 || target > 0 ? requestAnimationFrame(tick) : 0;
        if (!raf) lastT = 0;
    };
    BP_SOUND.onFan(on => {
        target = on ? FULL : 0;
        if (!raf) raf = requestAnimationFrame(tick);
    });
    window.drawFanIcon = () => { lastKey = ''; draw(); };
    // clicking the fan switches the ambience: a spinning fan stops, a still one starts (unmuting if needed)
    const toggle = () => {
        if (BP_SOUND.enabled && BP_SOUND.ambience) BP_SOUND.ambience = false;
        else {
            BP_SOUND.ambience = true;
            if (!BP_SOUND.enabled) BP_SOUND.enabled = true;   // boots the machine the first time
        }
        if (window.drawSoundIcon) drawSoundIcon();
        toast(BP_SOUND.ambience ? 'Ambience on: fan hum and the odd disk seek' : 'Ambience off', null);
    };
    $('fan').addEventListener('click', toggle);
    $('fan').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggle(); } });
    draw();
}

/** Clicking the logo calls the announcer, and the logo shines along. With the sound off nothing happens, and a note says why. */
function setupLogo() {
    const logo = $('logo');
    const announce = () => { if (!BP_SOUND.announce(playSheen)) toast('Sound is off', null); };
    logo.addEventListener('pointerenter', () => BP_SOUND.warmAnnouncer());
    logo.addEventListener('click', () => { announce(); logo.blur(); });   // blur: the space bar goes back to panning
    logo.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) announce(); } });
}

// Sound: a real mouse clicks wherever you click, a Model M clacks on every key, and the first
// click or key press powers the machine on (browsers allow no audio before that).
function setupSound() {
    const btn = $('sound-button'), pop = $('sound-pop'), vol = $('sound-vol'), mute = $('sound-mute');
    const show = () => {
        const on = BP_SOUND.enabled && BP_SOUND.volume > 0;
        drawPixelIcon($('sound-icon'), on ? BP_SPEAKER : BP_SPEAKER_MUTED, btn.matches(':hover') || !pop.hidden ? getComputedStyle(document.documentElement).getPropertyValue('--green') : '#000', uiZoom);
        snapToDevicePixels($('sound-icon'), uiZoom);
        vol.value = Math.round(BP_SOUND.volume * 100);
        $('sound-vol-val').textContent = vol.value + '%';
        mute.checked = !BP_SOUND.enabled;
        $('sound-amb').checked = BP_SOUND.ambience;
        btn.title = on ? 'Sound: volume and mute' : 'Sound is off: click for volume and mute';
    };
    window.drawSoundIcon = show;
    const setOpen = open => { pop.hidden = !open; btn.setAttribute('aria-expanded', open); show(); };
    btn.addEventListener('click', e => { e.stopPropagation(); setOpen(pop.hidden); btn.blur(); });
    btn.addEventListener('pointerenter', () => setTimeout(show));
    btn.addEventListener('pointerleave', () => setTimeout(show));
    document.addEventListener('click', e => { if (!e.target.closest('#sound-menu')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) setOpen(false); });
    vol.addEventListener('input', () => {
        BP_SOUND.volume = vol.value / 100;
        if (vol.value > 0 && !BP_SOUND.enabled) BP_SOUND.enabled = true;   // turning it up unmutes
        show();
    });
    vol.addEventListener('change', () => { BP_SOUND.play('info'); vol.blur(); });   // hear the new level
    $('sound-amb').addEventListener('change', e => { BP_SOUND.ambience = e.target.checked; e.target.blur(); });
    mute.addEventListener('change', () => {
        const wasBooted = BP_SOUND.booted;
        BP_SOUND.enabled = !mute.checked;   // switching on for the first time boots the machine
        show(); mute.blur();
        if (BP_SOUND.enabled && wasBooted) BP_SOUND.play('info');
    });
    show();
    // the mouse button clicks down when you press it and up when you let go, like the real thing
    let mouseHeld = false;
    document.addEventListener('pointerdown', e => {
        if (e.target.closest('#sound-menu, #title')) return;   // don't boot while you're reaching for the volume (or on the title screen)
        BP_SOUND.boot();
        if (e.pointerType === 'mouse') { BP_SOUND.play('clickDown'); mouseHeld = true; }
    }, true);
    const release = e => {
        if (!mouseHeld || e.pointerType !== 'mouse') return;
        mouseHeld = e.buttons !== 0;              // with two buttons down, the click up waits for the last one
        if (!mouseHeld) BP_SOUND.play('clickUp');
    };
    document.addEventListener('pointerup', release, true);
    document.addEventListener('pointercancel', release, true);
    document.addEventListener('keydown', e => {
        if (e.repeat) return;
        BP_SOUND.boot();
        BP_SOUND.play({ ' ': 'space', Enter: 'enter', Backspace: 'backspace' }[e.key] || 'key');   // repeats are skipped, so holding space to pan thunks once
    }, true);
    setupFanIcon();
    BP_SOUND.bootOnLoad();   // power on now if the browser allows audio before a click
}

/** The "screen too small" note (CSS decides when it shows); "try it anyway" puts it away for good.
 *  Opened from the home screen it never shows: whoever put the app there knows. Nor on phones held upright,
 *  which have a layout of their own (js/phone.js). */
function setupSmallScreen() {
    const ok = () => document.documentElement.classList.add('small-ok');
    if (phone.on || navigator.standalone || matchMedia('(display-mode: standalone)').matches) ok();
    try { if (localStorage.getItem('bitpainter.small') === 'ok') ok(); } catch (e) { /* ignore */ }
    $('small-anyway').addEventListener('click', () => {
        ok();
        try { localStorage.setItem('bitpainter.small', 'ok'); } catch (e) { /* ignore */ }
        // the editor was hidden until now, so it has to measure itself again
        startPanel(); drawGlyphPicker(); setZoom(fitZoom()); centerView(); renderAll();
        if (!$('title').hidden) { drawTitle(); $('title-coin').focus({ preventScroll: true }); }
    });
}

/** The tab icon is a little CRT with a block cursor, blinking like a DOS prompt (where browsers redraw favicons).
 *  Both frames are inlined as data: URLs, so the blink never touches the network or the disk cache. */
const FAVICON_FRAMES = [
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAWfmNhQlgAABZ+anVtYgAAAB5qdW1kYzJwYQARABCAAACqADibcQNjMnBhAAAAFlhqdW1iAAAAR2p1bWRjMm1hABEAEIAAAKoAOJtxA3VybjpjMnBhOmQzNzY3ZWE3LWU2NDMtNDc4NS05ZTcwLTlhZWRmZWEzNmU5NgAAAAOTanVtYgAAAClqdW1kYzJhcwARABCAAACqADibcQNjMnBhLmFzc2VydGlvbnMAAAAAuGp1bWIAAABEanVtZGNib3IAEQAQgAAAqgA4m3ETYzJwYS5pbmdyZWRpZW50LnYzAAAAABhjMnNonlRlw5l5lQatGQXdoeP/2AAAAGxjYm9yo2lkYzpmb3JtYXRpaW1hZ2UvcG5namluc3RhbmNlSUR4LHhtcDppaWQ6ZWQ4MDJkMWYtMmUzMy00MDllLWJkMTEtOWRmYTczZjFkOTU4bHJlbGF0aW9uc2hpcGhwYXJlbnRPZgAAAeJqdW1iAAAAQWp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuYWN0aW9ucy52MgAAAAAYYzJzaN2F0QRBGrsNzyI7Ygx6GB8AAAGZY2JvcqJnYWN0aW9uc4KiZmFjdGlvbmtjMnBhLm9wZW5lZGpwYXJhbWV0ZXJzoWtpbmdyZWRpZW50c4GiY3VybHgtc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5pbmdyZWRpZW50LnYzZGhhc2hYIBgm7LCwBUjyU3vHIed20p4/CbgZOl+NqXbB5Yu6XwY4pGZhY3Rpb254HWNvbS5hbnRocm9waWMuY2xhdWRlLnByb3ZpZGVkanBhcmFtZXRlcnOheB9jb20uYW50aHJvcGljLm9yaWdpbi1jb25maWRlbmNlZ3Vua25vd25rZGVzY3JpcHRpb254ZkNsYXVkZSBwcm92aWRlZCB0aGlzIGZpbGUgYXQgdGhlIHJlcXVlc3Qgb2YgYSB1c2VyIGFuZCBtYXkgaGF2ZSBjcmVhdGVkIG9yIG1vZGlmaWVkIHRoZSBmaWxlIGNvbnRlbnRzLm1zb2Z0d2FyZUFnZW50oWRuYW1lZkNsYXVkZXJhbGxBY3Rpb25zSW5jbHVkZWT1AAAAyGp1bWIAAABAanVtZGNib3IAEQAQgAAAqgA4m3ETYzJwYS5oYXNoLmRhdGEAAAAAGGMyc2g/6Rpsh6c8I7H7Xbku/tQVAAAAgGNib3KlY2FsZ2ZzaGEyNTZjcGFkTQAAAAAAAAAAAAAAAABkaGFzaFggxf5KqMCAF1ip0u38x40GV51hPKLL+e67lkxy9UyhhnhkbmFtZW5qdW1iZiBtYW5pZmVzdGpleGNsdXNpb25zgaJlc3RhcnQYIWZsZW5ndGgZFooAAAI+anVtYgAAACdqdW1kYzJjbAARABCAAACqADibcQNjMnBhLmNsYWltLnYyAAAAAg9jYm9ypWNhbGdmc2hhMjU2aXNpZ25hdHVyZXhNc2VsZiNqdW1iZj0vYzJwYS91cm46YzJwYTpkMzc2N2VhNy1lNjQzLTQ3ODUtOWU3MC05YWVkZmVhMzZlOTYvYzJwYS5zaWduYXR1cmVqaW5zdGFuY2VJRHgseG1wOmlpZDpjMjA1MDRjYy1kNDc4LTQ3NzYtYmM3Zi1jYzY5NGU2NzExOGZyY3JlYXRlZF9hc3NlcnRpb25zg6JjdXJseC1zZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmluZ3JlZGllbnQudjNkaGFzaFggGCbssLAFSPJTe8ch53bSnj8JuBk6X42pdsHli7pfBjiiY3VybHgqc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5hY3Rpb25zLnYyZGhhc2hYIE9DRPNdCLOpXUxHgOH0rYEQ6A+0yuvzsNW/LEIyutJ2omN1cmx4KXNlbGYjanVtYmY9YzJwYS5hc3NlcnRpb25zL2MycGEuaGFzaC5kYXRhZGhhc2hYIK2Bf/U3faKgcCODwY9aMFYLy1sSC/FG756bXPR6xX7jdGNsYWltX2dlbmVyYXRvcl9pbmZvo2RuYW1lb0FudGhyb3BpYyBGaWxlc2d2ZXJzaW9uZTEuMC4wa3NwZWNWZXJzaW9uZTIuNC4wAAAQOGp1bWIAAAAoanVtZGMyY3MAEQAQgAAAqgA4m3EDYzJwYS5zaWduYXR1cmUAAAAQCGNib3LShFkCEqIBJhghWQIKMIICBjCCAY2gAwIBAgIUQOWgCu7COdC+uIP6BkIFPWdVEwAwCgYIKoZIzj0EAwMwSTEXMBUGA1UEChMOQW50aHJvcGljLCBQQkMxLjAsBgNVBAMTJUFudGhyb3BpYyBDb250ZW50IENyZWRlbnRpYWxzIFJvb3QgQ0EwHhcNMjYwODA3MTg0MzU2WhcNMjgwODA2MTk0MzU2WjBEMRcwFQYDVQQKEw5BbnRocm9waWMsIFBCQzEpMCcGA1UEAxMgQW50aHJvcGljIENsYXVkZSBDb250ZW50IFNpZ25pbmcwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNCAASYegpry1AYBRTVNL1CpTlbROnY3dey+UrsF9C3phYrATN3ZHf93Mo8RQN0KOUuOn19P4oWNFWe5n2/She9N7eTo1gwVjAOBgNVHQ8BAf8EBAMCB4AwFQYDVR0lBA4wDAYKKwYBBAGD6F4CATAMBgNVHRMBAf8EAjAAMB8GA1UdIwQYMBaAFM5R4gSBTmRbI/jjxM+aPpzB11zCMAoGCCqGSM49BAMDA2cAMGQCMDFzHRSeAXrSy1WOzkbhPZ6Km2wGTmZ/2gK18k8BQGXyqz88Rdrz6CTX9flAnYNVxgIwcF9c3fVhqmJKpi+UhasNUMko69cyX6STPfta3Q8EjyzDjzoyrol46FP6VFHhvUcJoWNwYWRZDZ4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2WEAwD0yr6el5IhJ1B6sl+ApBb4okDV/HuXyruLuRoumb8GSyDZMV72hoA0q7jhNtoCZJzPdnKrn2KHUxf1/X/NwD4sd9YwAAAJZJREFUeJztl0EKgCAQRf+Etwg8jsfxMB3Hk7gWOkdtnE1kushxIh9EhsL8eSgSIeOcOyBICIEAYJEsegdx5ykl0cLWWgAKDBgexBhFC6sxMAOY+pICe+O69Xl6uIEZoBzA52dYACHKp2DLb3/5fhnFBpjOJj5g4L97oHPnjGIDnTtnFBuoUbnnWxluYAaYAYgHv/07PgG0oBeuMzxSYwAAAABJRU5ErkJggg==',
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAWfmNhQlgAABZ+anVtYgAAAB5qdW1kYzJwYQARABCAAACqADibcQNjMnBhAAAAFlhqdW1iAAAAR2p1bWRjMm1hABEAEIAAAKoAOJtxA3VybjpjMnBhOjNjYjBjYzBiLTE2YjEtNDBiNy04MTZjLTYzZDkzZGYyN2EyMAAAAAOTanVtYgAAAClqdW1kYzJhcwARABCAAACqADibcQNjMnBhLmFzc2VydGlvbnMAAAAAuGp1bWIAAABEanVtZGNib3IAEQAQgAAAqgA4m3ETYzJwYS5pbmdyZWRpZW50LnYzAAAAABhjMnNo6akJuni7mo2D6Fc0Kdg42wAAAGxjYm9yo2lkYzpmb3JtYXRpaW1hZ2UvcG5namluc3RhbmNlSUR4LHhtcDppaWQ6OTA5NDQ3MTgtOGRlOC00MDI5LTk5YjctMjJkMjE0ZDhlNjNibHJlbGF0aW9uc2hpcGhwYXJlbnRPZgAAAeJqdW1iAAAAQWp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuYWN0aW9ucy52MgAAAAAYYzJzaKdVNu/keNUBplQTZBMMelQAAAGZY2JvcqJnYWN0aW9uc4KiZmFjdGlvbmtjMnBhLm9wZW5lZGpwYXJhbWV0ZXJzoWtpbmdyZWRpZW50c4GiY3VybHgtc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5pbmdyZWRpZW50LnYzZGhhc2hYIE3XInVeIXzLQPo95Gque6wQUJk5fHDpLPtclt/gkbDCpGZhY3Rpb254HWNvbS5hbnRocm9waWMuY2xhdWRlLnByb3ZpZGVkanBhcmFtZXRlcnOheB9jb20uYW50aHJvcGljLm9yaWdpbi1jb25maWRlbmNlZ3Vua25vd25rZGVzY3JpcHRpb254ZkNsYXVkZSBwcm92aWRlZCB0aGlzIGZpbGUgYXQgdGhlIHJlcXVlc3Qgb2YgYSB1c2VyIGFuZCBtYXkgaGF2ZSBjcmVhdGVkIG9yIG1vZGlmaWVkIHRoZSBmaWxlIGNvbnRlbnRzLm1zb2Z0d2FyZUFnZW50oWRuYW1lZkNsYXVkZXJhbGxBY3Rpb25zSW5jbHVkZWT1AAAAyGp1bWIAAABAanVtZGNib3IAEQAQgAAAqgA4m3ETYzJwYS5oYXNoLmRhdGEAAAAAGGMyc2iwu4YRHhrw8zh8E6i5LrG0AAAAgGNib3KlY2FsZ2ZzaGEyNTZjcGFkTQAAAAAAAAAAAAAAAABkaGFzaFggeTv6D/qsliQ7G2ltHHq+gAI0/xK0ofXBx38BVx4Vc4pkbmFtZW5qdW1iZiBtYW5pZmVzdGpleGNsdXNpb25zgaJlc3RhcnQYIWZsZW5ndGgZFooAAAI+anVtYgAAACdqdW1kYzJjbAARABCAAACqADibcQNjMnBhLmNsYWltLnYyAAAAAg9jYm9ypWNhbGdmc2hhMjU2aXNpZ25hdHVyZXhNc2VsZiNqdW1iZj0vYzJwYS91cm46YzJwYTozY2IwY2MwYi0xNmIxLTQwYjctODE2Yy02M2Q5M2RmMjdhMjAvYzJwYS5zaWduYXR1cmVqaW5zdGFuY2VJRHgseG1wOmlpZDowYTg0M2Q2Yy1jMTgyLTQ1NmYtYTZmMC1jOWNiMzQ5NDNkZTVyY3JlYXRlZF9hc3NlcnRpb25zg6JjdXJseC1zZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmluZ3JlZGllbnQudjNkaGFzaFggTdcidV4hfMtA+j3kaq57rBBQmTl8cOks+1yW3+CRsMKiY3VybHgqc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5hY3Rpb25zLnYyZGhhc2hYIIqTCRt5piCHaaYTjPe/MXDmMp4asIBE8qVEn1gujoABomN1cmx4KXNlbGYjanVtYmY9YzJwYS5hc3NlcnRpb25zL2MycGEuaGFzaC5kYXRhZGhhc2hYIC9Br6O8lgGJWnpILPMoxeXqOs2iKybj/rKTwrvxg1nGdGNsYWltX2dlbmVyYXRvcl9pbmZvo2RuYW1lb0FudGhyb3BpYyBGaWxlc2d2ZXJzaW9uZTEuMC4wa3NwZWNWZXJzaW9uZTIuNC4wAAAQOGp1bWIAAAAoanVtZGMyY3MAEQAQgAAAqgA4m3EDYzJwYS5zaWduYXR1cmUAAAAQCGNib3LShFkCEqIBJhghWQIKMIICBjCCAY2gAwIBAgIUQOWgCu7COdC+uIP6BkIFPWdVEwAwCgYIKoZIzj0EAwMwSTEXMBUGA1UEChMOQW50aHJvcGljLCBQQkMxLjAsBgNVBAMTJUFudGhyb3BpYyBDb250ZW50IENyZWRlbnRpYWxzIFJvb3QgQ0EwHhcNMjYwODA3MTg0MzU2WhcNMjgwODA2MTk0MzU2WjBEMRcwFQYDVQQKEw5BbnRocm9waWMsIFBCQzEpMCcGA1UEAxMgQW50aHJvcGljIENsYXVkZSBDb250ZW50IFNpZ25pbmcwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNCAASYegpry1AYBRTVNL1CpTlbROnY3dey+UrsF9C3phYrATN3ZHf93Mo8RQN0KOUuOn19P4oWNFWe5n2/She9N7eTo1gwVjAOBgNVHQ8BAf8EBAMCB4AwFQYDVR0lBA4wDAYKKwYBBAGD6F4CATAMBgNVHRMBAf8EAjAAMB8GA1UdIwQYMBaAFM5R4gSBTmRbI/jjxM+aPpzB11zCMAoGCCqGSM49BAMDA2cAMGQCMDFzHRSeAXrSy1WOzkbhPZ6Km2wGTmZ/2gK18k8BQGXyqz88Rdrz6CTX9flAnYNVxgIwcF9c3fVhqmJKpi+UhasNUMko69cyX6STPfta3Q8EjyzDjzoyrol46FP6VFHhvUcJoWNwYWRZDZ4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2WEBhBrt6z9zeIc6jfhcUUNVI7caRzWumFHf5lMvTbpYZILANKj7NjutRPjqqRDBRVvVqsctVqsOlMh/9a6RCbsH++w1BIwAAAIFJREFUeJztl7ENwCAMBN8Rc3gcxmGYjMMk1F4kaXAThS4YR/gkhBGFzy8aCJ2c8wVDaq0EAIdl0zdIJxcR08bMDMBBAkmL1pppYzcJhEAIhMBYoPS1TMCINLw5+14e549xnIAyOYkfJLDvG5g8ueI4gcmTK8sTCIEQCAHSYtvf8Q1TKhaPB/SeCQAAAABJRU5ErkJggg==',
];
function setupFavicon() {
    const link = $('favicon');
    if (!link) return;
    link.href = FAVICON_FRAMES[0];
    let on = true;
    setInterval(() => { if (on && stillMotion()) return; on = !on; link.href = FAVICON_FRAMES[on ? 0 : 1]; }, 530);
}
/** The art arrives with a random flourish (never the same one twice running; no flashes). old: the
 *  picture that was there before, for the melt. The boot shows a machine's startup screen first: the
 *  machine the opened art is from, or at startup, where there is no old picture to melt, any of them. */
function canvasIntro(old) {
    const wrap = $('canvas-wrap');
    if (stillMotion()) return;
    const stored = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
    const store = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* ignore */ } };
    const pickNot = (list, last) => { const l = list.filter(k => k !== last); return l[Math.floor(Math.random() * l.length)]; };
    const last = stored('bitpainter.intro');
    // with nothing to melt, the melt's turn goes to the boot
    const kinds = old || last !== 'boot' ? BP_TRANSITIONS.kinds : BP_TRANSITIONS.kinds.filter(k => k !== 'melt');
    let kind = window.BP_FORCE_INTRO || pickNot(kinds, last);
    if (kind === 'melt' && !old) kind = 'boot';
    store('bitpainter.intro', kind);
    const z = state.zoom, opts = { old };
    placeScreen();
    if (kind === 'boot') {
        const machine = window.BP_FORCE_MACHINE || (old ? fontGroup(state.fontName) : pickNot(BP_BOOT.machines, stored('bitpainter.boot')));
        store('bitpainter.boot', machine);
        opts.old = BP_BOOT.screen(machine, screenCanvas.width, screenCanvas.height, { font: state.fontName, w: state.doc.w, h: state.doc.h });
        opts.under = old;
        opts.hold = 0.6;
        BP_LOG('intro', kind, machine);
    } else BP_LOG('intro', kind, old ? 'over the previous picture' : '');
    BP_TRANSITIONS.play(kind, { screen: screenCanvas, cols: screenWin.cols, rows: screenWin.rows, cw: CW * z, ch: CH * z, ...opts });
}
/** A copy of what the screen canvas shows now (the melt drips it away when a new piece opens). */
function snapshotScreen() {
    const c = document.createElement('canvas');
    c.width = screenCanvas.width; c.height = screenCanvas.height;
    c.getContext('2d').drawImage(screenCanvas, 0, 0);
    return c;
}
function canvasFocus() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }

function init() {
    setupPreferences();
    setupSound();
    setupLogo();
    setupPhone();
    setupSmallScreen();
    setupFavicon();
    setupPanelSections();
    setupSelect();
    syncUndo();
    pendingRestore = readAutosave();
    state.doc = reopenLast.on && pendingRestore ? docFromJSON(pendingRestore) : defaultDoc();
    if (reopenLast.on) pendingRestore = null;   // already on the canvas
    state.fg = START.fg;
    state.glyph = START.glyph;
    useFont(state.doc.meta.font);
    buildPaletteSelect();
    applyPalette(false);
    syncFormFromMeta();
    let showPreview = true;
    try { showPreview = localStorage.getItem('bitpainter.preview') !== '0'; } catch (e) { /* ignore */ }
    setPreview(showPreview);
    if (previewDocked) setPreviewDock(true);
    applyUiZoom();
    if (phone.on) foldPhone(phone.folded);
    startPanel();
    new ResizeObserver(() => snapUi()).observe(document.querySelector('main'));
    // the stage also changes size without a window resize (docked preview widening the panel, folding)
    new ResizeObserver(() => { padStage(); placeZoomBar(); snapToDevicePixels($('canvas-wrap')); }).observe($('stage'));
    // show the page once fonts and layout have settled, so nothing shifts on screen while it loads
    document.fonts.ready.then(() => requestAnimationFrame(() => {
        snapUi(); centerView();
        document.documentElement.classList.remove('booting');
        if (!$('title').hidden) $('title-coin').focus({ preventScroll: true });   // it couldn't take focus while hidden
    }));
    drawLogo();
    setBrushSize(1);
    setSpray({});
    setFill({});
    setTool('brush');
    setZoom(fitZoom());   // as big as fits the stage comfortably
    centerView();
    requestAnimationFrame(centerView);
    $('canvas-wrap').addEventListener('wheel', onWheelZoom, { passive: false });
    $('stage').addEventListener('scroll', () => { snapToDevicePixels($('canvas-wrap')); placeScreen(); followPreview(); });
    new ResizeObserver(() => placeScreen()).observe($('stage'));
    $('toolbar').addEventListener('scroll', () => document.querySelectorAll('#toolbar canvas.tile').forEach(c => snapToDevicePixels(c)));
    renderAll();
    updateBrushUI();
    setupStartup();   // the title screen, see startup.js
}

init();
