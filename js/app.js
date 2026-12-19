// bitpainter - app.js
// A browser-based ANSI/ASCII art painter inspired by the DOS demoscene.
// - 8x16 VGA text-mode glyphs (CP437), 16 colours, iCE colours (bright backgrounds)
// - Designed around 80 columns; any size works
'use strict';

const CW = 8, CH = 16;          // cell size in pixels
const UNDO_LIMIT = 500;
const AUTOSAVE_KEY = 'bitpainter.autosave.v2';
// F1-F10 block glyphs, like ACiDDraw / PabloDraw: ░ ▒ ▓ █ ▀ ▄ ▌ ▐ ■ ·
const FKEY_GLYPHS = [176, 177, 178, 219, 223, 220, 221, 222, 254, 250];
const BOX = {
    single: { tl: 218, tr: 191, bl: 192, br: 217, h: 196, v: 179 },
    double: { tl: 201, tr: 187, bl: 200, br: 188, h: 205, v: 186 },
};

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
    fontName: Object.keys(BP_FONTS)[0],
    hover: null,         // {x, y, half}
    drag: null,          // active pointer gesture
    textCursor: null,    // {x, y, startX}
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

function buildAtlases(fontName) {
    const bits = decodeFont(BP_FONTS[fontName]);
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

const art = $('art'), overlay = $('overlay');
const artCtx = art.getContext('2d');
const ovCtx = overlay.getContext('2d');

// Zoom is counted in real screen (device) pixels per art pixel, not CSS pixels.
// With Windows display scaling at 125% / 150%, one CSS pixel is 1.25 / 1.5 screen
// pixels, so a plain "2x in CSS" would smear each art pixel over 2.5 or 3 screen
// pixels unevenly (moire on dithered blocks). Dividing by devicePixelRatio and
// snapping to the device-pixel grid keeps every art pixel a whole number of screen pixels.
const dpr = () => window.devicePixelRatio || 1;

function sizeCanvases() {
    const { w, h } = state.doc;
    const cssW = (w * CW * state.zoom) / dpr(), cssH = (h * CH * state.zoom) / dpr();
    for (const c of [art, overlay]) {
        if (c.width !== w * CW || c.height !== h * CH) { c.width = w * CW; c.height = h * CH; }
        c.style.width = cssW + 'px';
        c.style.height = cssH + 'px';
    }
    $('canvas-wrap').style.width = cssW + 'px';
    $('canvas-wrap').style.height = cssH + 'px';
    snapToDevicePixels($('canvas-wrap'));
}

/** Nudges an element by a fraction of a CSS pixel so its top-left sits exactly on a screen pixel. */
function snapToDevicePixels(el) {
    el.style.transform = '';
    const r = el.getBoundingClientRect(), d = dpr();
    const fx = (Math.round(r.left * d) - r.left * d) / d;
    const fy = (Math.round(r.top * d) - r.top * d) / d;
    if (fx || fy) el.style.transform = `translate(${fx}px, ${fy}px)`;
}

// Browser zoom (Ctrl +/-) or moving the window to another monitor changes devicePixelRatio.
function watchDpr() {
    const mq = matchMedia(`(resolution: ${dpr()}dppx)`);
    mq.addEventListener('change', () => { sizeCanvases(); sizePreview(); updateStatus(); watchDpr(); }, { once: true });
}
watchDpr();
window.addEventListener('resize', () => { snapToDevicePixels($('canvas-wrap')); snapToDevicePixels(previewCanvas); });

function renderCell(x, y) {
    const d = state.doc, i = d.idx(x, y);
    drawGlyph(artCtx, d.ch[i], d.fg[i], d.bg[i], x * CW, y * CH);
    schedulePreview();
}

// ------------------------------------------------------------------ 1x preview
const previewCanvas = $('preview');
let previewQueued = false;
function schedulePreview() {
    if (previewQueued || $('preview-box').hidden) return;
    previewQueued = true;
    requestAnimationFrame(() => {
        previewQueued = false;
        sizePreview();
        previewCanvas.getContext('2d').drawImage(art, 0, 0);
    });
}
/** The preview shows one art pixel per screen pixel, whatever the display scaling. */
function sizePreview() {
    if (previewCanvas.width !== art.width || previewCanvas.height !== art.height) {
        previewCanvas.width = art.width; previewCanvas.height = art.height;
    }
    previewCanvas.style.width = (art.width / dpr()) + 'px';
    previewCanvas.style.height = (art.height / dpr()) + 'px';
    snapToDevicePixels(previewCanvas);
}
function setPreview(on) {
    $('preview-box').hidden = !on;
    $('preview-toggle').checked = on;
    try { localStorage.setItem('bitpainter.preview', on ? '1' : '0'); } catch (e) { /* ignore */ }
    schedulePreview();
}
previewCanvas.addEventListener('click', e => {
    // Jump the zoomed main view to the clicked spot.
    const r = previewCanvas.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const stage = $('stage');
    stage.scrollTo({
        left: fx * art.clientWidth - stage.clientWidth / 2,
        top: fy * art.clientHeight - stage.clientHeight / 2,
        behavior: 'smooth',
    });
});
$('preview-close').addEventListener('click', () => setPreview(false));
// Drag the preview window around by its title bar.
document.querySelector('#preview-box .preview-head').addEventListener('pointerdown', e => {
    if (e.target.tagName === 'BUTTON') return;
    const box = $('preview-box'), r = box.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = ev => {
        box.style.left = Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - dx)) + 'px';
        box.style.top = Math.max(0, Math.min(window.innerHeight - 30, ev.clientY - dy)) + 'px';
        box.style.right = 'auto'; box.style.bottom = 'auto';
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
});
$('preview-toggle').addEventListener('change', e => setPreview(e.target.checked));

function renderAll() {
    sizeCanvases();
    schedulePreview();
    for (let y = 0; y < state.doc.h; y++) for (let x = 0; x < state.doc.w; x++) renderCell(x, y);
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
    if (hv && state.tool !== 'text') {
        ovCtx.strokeStyle = state.drag ? '#ffffff' : 'rgb(4, 236, 4)';
        ovCtx.lineWidth = 1;
        if (state.tool === 'half') {
            ovCtx.strokeRect(hv.x * CW + 0.5, hv.y * CH + hv.half * 8 + 0.5, CW - 1, 8 - 1);
        } else {
            if (state.tool === 'brush' && !state.drag) {
                // Ghost of what the brush will paint
                const cur = state.doc.get(hv.x, hv.y);
                ovCtx.globalAlpha = 0.75;
                drawGlyph(ovCtx, state.affect.ch ? state.glyph : cur.ch,
                    state.affect.fg ? state.fg : cur.fg, state.affect.bg ? state.bg : cur.bg, hv.x * CW, hv.y * CH);
                ovCtx.globalAlpha = 1;
            }
            ovCtx.strokeRect(hv.x * CW - 0.5, hv.y * CH - 0.5, CW + 1, CH + 1);
        }
    }
    // Text cursor
    const tc = state.textCursor;
    if (tc && state.tool === 'text' && cursorBlinkOn) {
        ovCtx.fillStyle = pal()[state.fg === state.doc.bg[state.doc.idx(tc.x, tc.y)] ? 15 - state.fg : state.fg];
        ovCtx.fillRect(tc.x * CW, tc.y * CH + CH - 3, CW, 2);
        ovCtx.strokeStyle = 'rgb(4, 236, 4)';
        ovCtx.strokeRect(tc.x * CW - 0.5, tc.y * CH - 0.5, CW + 1, CH + 1);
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

function brushCell() {
    return {
        ch: state.affect.ch ? state.glyph : null,
        fg: state.affect.fg ? state.fg : null,
        bg: state.affect.bg ? state.bg : null,
    };
}

const ERASE = { ch: 32, fg: DEFAULT_FG, bg: DEFAULT_BG };

/** Half-block painting: each cell holds a top and bottom "pixel". */
function cellHalves(x, y) {
    const c = state.doc.get(x, y);
    switch (c.ch) {
        case 219: return [c.fg, c.fg];            // █
        case 223: return [c.fg, c.bg];            // ▀
        case 220: return [c.bg, c.fg];            // ▄
        case 32: case 0: case 255: return [c.bg, c.bg];
        default: return null;                     // some other glyph: overwrite both halves
    }
}

function paintHalf(x, y, half, color) {
    if (!state.doc.inBounds(x, y)) return;
    let halves = cellHalves(x, y);
    if (!halves) { const b = state.doc.get(x, y).bg; halves = [b, b]; }
    halves[half] = color;
    const [top, bot] = halves;
    let cell;
    if (top === bot) cell = { ch: 219, fg: top, bg: state.doc.get(x, y).bg };
    // Keep bright colours in the foreground where possible, so the art works without iCE colours.
    else if (bot > 7 && top <= 7) cell = { ch: 220, fg: bot, bg: top };
    else cell = { ch: 223, fg: top, bg: bot };
    paint(x, y, cell);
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

function rectCells(x0, y0, x1, y1, style, filled, cell) {
    const l = Math.min(x0, x1), r = Math.max(x0, x1), t = Math.min(y0, y1), b = Math.max(y0, y1);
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
    if (style === 'block') {
        if (t === b) return 219;
        if (y === t) return 220;              // ▄ along the top
        if (y === b) return 223;              // ▀ along the bottom
        return 219;                           // █ down the sides
    }
    const bx = BOX[style];
    if (t === b) return l === r ? bx.h : bx.h;
    if (l === r) return bx.v;
    if (y === t) return x === l ? bx.tl : x === r ? bx.tr : bx.h;
    if (y === b) return x === l ? bx.bl : x === r ? bx.br : bx.h;
    return bx.v;
}

function floodFill(sx, sy, cell) {
    const d = state.doc;
    const target = d.get(sx, sy);
    const match = (x, y) => {
        const i = d.idx(x, y);
        return d.ch[i] === target.ch && d.fg[i] === target.fg && d.bg[i] === target.bg;
    };
    // Filling with the exact same cell would loop forever.
    const res = { ch: cell.ch ?? target.ch, fg: cell.fg ?? target.fg, bg: cell.bg ?? target.bg };
    if (res.ch === target.ch && res.fg === target.fg && res.bg === target.bg) return;
    const stack = [[sx, sy]];
    while (stack.length) {
        const [x, y] = stack.pop();
        if (!d.inBounds(x, y) || !match(x, y)) continue;
        d.set(x, y, cell.ch, cell.fg, cell.bg);
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    renderAll();
    markDirty();
}

function pickFrom(x, y) {
    const c = state.doc.get(x, y);
    state.glyph = c.ch; state.fg = c.fg; state.bg = c.bg;
    updateBrushUI();
}

// ------------------------------------------------------------------ undo / redo

function pushUndo() {
    state.undo.push(state.doc.snapshot());
    if (state.undo.length > UNDO_LIMIT) state.undo.shift();
    state.redo = [];
}

/** Drops the last undo step if nothing actually changed since it was taken. */
function settleUndo() {
    const last = state.undo[state.undo.length - 1];
    if (last && state.doc.sameAs(last)) state.undo.pop();
}

function undo() {
    if (!state.undo.length) return toast('nothing to undo');
    state.redo.push(state.doc.snapshot());
    state.doc.restore(state.undo.pop());
    afterDocReplaced();
}

function redo() {
    if (!state.redo.length) return toast('nothing to redo');
    state.undo.push(state.doc.snapshot());
    state.doc.restore(state.redo.pop());
    afterDocReplaced();
}

function afterDocReplaced() {
    syncFormFromMeta();
    applyPalette(false);
    if (state.textCursor && !state.doc.inBounds(state.textCursor.x, state.textCursor.y)) state.textCursor = null;
    $('doc-w').value = state.doc.w; $('doc-h').value = state.doc.h;
    renderAll();
    markDirty();
}

// ------------------------------------------------------------------ autosave

let saveTimer = null;
function markDirty() {
    updateStatus();
    editedThisVisit = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        try { localStorage.setItem(AUTOSAVE_KEY, docToJSON(state.doc)); } catch (e) { /* storage full or blocked */ }
    }, 800);
}

// The last session is not loaded automatically: a bar at the top offers it.
let pendingRestore = null;
let editedThisVisit = false;
function readAutosave() {
    try {
        const s = localStorage.getItem(AUTOSAVE_KEY);
        if (s) { docFromJSON(s); return s; }
    } catch (e) { console.warn('autosave unreadable', e); }
    return null;
}

function defaultDoc() {
    const demo = BP_DEMOS.find(d => d.name === 'Graffiti wall') || BP_DEMOS[0];
    const doc = docFromJSON(JSON.stringify(demo.doc));
    doc.meta.palette = PALETTES['C64-style'].slice();
    doc.meta.paletteName = 'C64-style';
    return doc;
}

function hideRestoreBar() { $('restore-bar').hidden = true; }
$('restore-yes').addEventListener('click', () => {
    if (pendingRestore) openDoc(docFromJSON(pendingRestore));
    pendingRestore = null;
    hideRestoreBar();
    toast('restored your last session');
});
$('restore-no').addEventListener('click', () => { pendingRestore = null; hideRestoreBar(); });

// ------------------------------------------------------------------ pointer input

function cellFromEvent(e) {
    const r = art.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width * state.doc.w;
    const fy = (e.clientY - r.top) / r.height * state.doc.h;
    const x = Math.floor(fx), y = Math.floor(fy);
    return { x, y, half: (fy - y) >= 0.5 ? 1 : 0, inside: state.doc.inBounds(x, y) };
}

overlay.addEventListener('contextmenu', e => e.preventDefault());

overlay.addEventListener('pointerdown', e => {
    const p = cellFromEvent(e);
    if (!p.inside) return;
    overlay.setPointerCapture(e.pointerId);
    const secondary = e.button === 2;
    if (e.altKey || state.tool === 'pick') { pickFrom(p.x, p.y); return; }

    if (state.tool === 'text') {
        state.textCursor = { x: p.x, y: p.y, startX: p.x };
        cursorBlinkOn = true;
        renderOverlay();
        return;
    }
    pushUndo();
    const cell = secondary ? ERASE : brushCell();
    state.drag = { start: p, last: p, secondary, cell };
    switch (state.tool) {
        case 'brush': paint(p.x, p.y, cell); break;
        case 'half': paintHalf(p.x, p.y, p.half, secondary ? state.bg : state.fg); break;
        case 'fill': floodFill(p.x, p.y, cell); state.drag = null; settleUndo(); break;
        case 'line': case 'rect': updateShapePreview(p); break;
    }
    renderOverlay();
});

overlay.addEventListener('pointermove', e => {
    const p = cellFromEvent(e);
    const prev = state.hover;
    state.hover = p.inside ? p : null;
    const dr = state.drag;
    if (dr) {
        if (state.tool === 'brush') {
            // Interpolate so fast strokes don't leave gaps.
            for (const [x, y] of lineCells(dr.last.x, dr.last.y, p.x, p.y)) paint(x, y, dr.cell);
        } else if (state.tool === 'half') {
            const color = dr.secondary ? state.bg : state.fg;
            const a = [dr.last.x, dr.last.y * 2 + dr.last.half], b = [p.x, p.y * 2 + p.half];
            for (const [x, hy] of lineCells(a[0], a[1], b[0], b[1])) paintHalf(x, hy >> 1, hy & 1, color);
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
    const dr = state.drag;
    if (!dr) return;
    if (dr.preview) for (const [x, y, c] of dr.preview) paint(x, y, c);
    state.drag = null;
    settleUndo();
    renderOverlay();
}

overlay.addEventListener('pointerup', endDrag);
overlay.addEventListener('pointercancel', endDrag);
overlay.addEventListener('pointerleave', () => { state.hover = null; renderOverlay(); updateStatus(); });

// ------------------------------------------------------------------ keyboard

function typeChar(code) {
    const tc = state.textCursor;
    if (!tc) return;
    pushUndo();
    paint(tc.x, tc.y, { ch: code, fg: state.fg, bg: state.bg });
    if (tc.x < state.doc.w - 1) tc.x++;
    cursorBlinkOn = true;
    renderOverlay();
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
    return el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA');
}

document.addEventListener('keydown', e => {
    if (isFormField(document.activeElement) || $('confirm').open) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key;

    if (ctrl && (k === 'z' || k === 'Z')) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (ctrl && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
    if (ctrl && (k === 's' || k === 'S')) { e.preventDefault(); actions.save(); return; }

    const f = /^F(\d+)$/.exec(k);
    if (f && +f[1] >= 1 && +f[1] <= 10) {
        e.preventDefault();
        const code = FKEY_GLYPHS[+f[1] - 1];
        if (state.tool === 'text' && state.textCursor) typeChar(code);
        else { state.glyph = code; updateBrushUI(); }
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
            case 'Enter': e.preventDefault(); tc.x = tc.startX; return moveTextCursor(0, 1);
            case 'Backspace':
                e.preventDefault();
                if (tc.x > 0) tc.x--;
                pushUndo(); paint(tc.x, tc.y, { ch: 32, fg: null, bg: state.bg });
                return moveTextCursor(0, 0);
            case 'Delete':
                e.preventDefault();
                pushUndo(); paint(tc.x, tc.y, { ch: 32, fg: null, bg: state.bg });
                return renderOverlay();
            case 'Escape': state.textCursor = null; return renderOverlay();
        }
        if (k.length === 1 || [...k].length === 1) {
            e.preventDefault();
            if (UNI_TO_CP437.has(k)) typeChar(UNI_TO_CP437.get(k));
            return;
        }
        return;
    }
    if (ctrl || e.altKey) return;

    const toolKeys = { b: 'brush', h: 'half', t: 'text', l: 'line', r: 'rect', f: 'fill', i: 'pick' };
    const lk = k.toLowerCase();
    if (toolKeys[lk]) { setTool(toolKeys[lk]); return; }
    switch (k) {
        case 'x': case 'X': [state.fg, state.bg] = [state.bg, state.fg]; updateBrushUI(); break;
        case 'p': case 'P': setPreview($('preview-box').hidden); break;
        case 'g': case 'G': state.grid = !state.grid; $('grid').checked = state.grid; renderOverlay(); break;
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
    if (!text) return;
    e.preventDefault();
    if (state.tool !== 'text' || !state.textCursor) {
        toast('pick the text tool (T) and click where the paste should go');
        return;
    }
    const tc = state.textCursor;
    pushUndo();
    text.replace(/\r\n?/g, '\n').split('\n').forEach((line, dy) => {
        Array.from(line).forEach((c, dx) => {
            if (UNI_TO_CP437.has(c)) paint(tc.startX + dx, tc.y + dy, { ch: UNI_TO_CP437.get(c), fg: state.fg, bg: state.bg });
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
}

/** Re-renders everything after the document's palette changed. */
function applyPalette(dirty = true) {
    const m = state.doc.meta;
    if (!PALETTES[m.paletteName] || PALETTES[m.paletteName].join() !== m.palette.join()) {
        // Recognise a preset by its colours, otherwise it's custom.
        const match = Object.keys(PALETTES).find(n => PALETTES[n].join() === m.palette.join());
        m.paletteName = match || CUSTOM;
    }
    $('palette-select').value = m.paletteName;
    buildAtlases(state.fontName);
    buildPalette();
    renderAll();
    updateBrushUI();
    if (dirty) markDirty();
}

$('palette-select').addEventListener('change', e => {
    const n = e.target.value;
    e.target.blur();
    if (n === CUSTOM) { toast('shift-click a swatch to change a colour'); applyPalette(false); return; }
    state.doc.meta.palette = PALETTES[n].slice();
    state.doc.meta.paletteName = n;
    applyPalette();
});

let editingSwatch = -1;
function editSwatch(i) {
    editingSwatch = i;
    const input = $('color-edit');
    input.value = pal()[i];
    if (input.showPicker) { try { input.showPicker(); return; } catch (e) { /* fall back */ } }
    input.click();
}
$('color-edit').addEventListener('input', e => {
    if (editingSwatch < 0) return;
    state.doc.meta.palette = pal().slice();
    state.doc.meta.palette[editingSwatch] = e.target.value;
    applyPalette();
});

// ------------------------------------------------------------------ UI: tools, palette, glyphs

function setTool(t) {
    state.tool = t;
    if (t !== 'text') state.textCursor = null;
    document.querySelectorAll('.tool').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
    $('tool-options').hidden = t !== 'rect';
    overlay.style.cursor = t === 'text' ? 'text' : 'crosshair';
    renderOverlay();
    updateStatus();
}

function setZoom(z, clientX, clientY) {
    // Keep the art under the anchor point (the mouse, or the middle of the view) in place.
    const stage = $('stage'), wrap = $('canvas-wrap');
    const sr = stage.getBoundingClientRect();
    if (clientX === undefined) { clientX = sr.left + stage.clientWidth / 2; clientY = sr.top + stage.clientHeight / 2; }
    const before = wrap.getBoundingClientRect();
    const fx = (clientX - before.left) / Math.max(1, before.width);
    const fy = (clientY - before.top) / Math.max(1, before.height);
    state.zoom = z;
    $('zoom').value = z;
    sizeCanvases();
    const after = wrap.getBoundingClientRect();
    stage.scrollLeft += after.left + fx * after.width - clientX;
    stage.scrollTop += after.top + fy * after.height - clientY;
    snapToDevicePixels(wrap);
    drawGlyphPicker();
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

function centerView() {
    const stage = $('stage');
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
    stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
    snapToDevicePixels($('canvas-wrap'));
}

function buildPalette() {
    const box = $('palette');
    box.innerHTML = '';
    pal().forEach((c, i) => {
        const s = document.createElement('button');
        s.className = 'swatch';
        s.style.background = c;
        s.title = `${i}: ${c}${i > 7 ? ' (bright: as background this needs iCE colours)' : ''}  ·  shift-click to edit`;
        s.addEventListener('click', e => {
            if (e.shiftKey) return editSwatch(i);
            state.fg = i; updateBrushUI();
        });
        s.addEventListener('contextmenu', e => { e.preventDefault(); state.bg = i; updateBrushUI(); });
        box.appendChild(s);
    });
}

const glyphCanvas = $('glyphs');
const GLYPH_SCALE = 2;
function drawGlyphPicker() {
    const ctx = glyphCanvas.getContext('2d');
    const cw = CW * GLYPH_SCALE + 2, chh = CH * GLYPH_SCALE + 2;
    glyphCanvas.width = 16 * cw; glyphCanvas.height = 16 * chh;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, glyphCanvas.width, glyphCanvas.height);
    for (let i = 0; i < 256; i++) {
        const x = (i % 16) * cw + 1, y = Math.floor(i / 16) * chh + 1;
        drawGlyph(ctx, i, state.fg, state.bg, x, y, GLYPH_SCALE);
        const fk = FKEY_GLYPHS.indexOf(i);
        if (fk >= 0) {
            ctx.fillStyle = '#ff5555';
            ctx.fillRect(x, y + CH * GLYPH_SCALE - 2, CW * GLYPH_SCALE, 2);
        }
        if (i === state.glyph) {
            ctx.strokeStyle = 'rgb(4, 236, 4)'; ctx.lineWidth = 2;
            ctx.strokeRect(x - 1, y - 1, CW * GLYPH_SCALE + 2, CH * GLYPH_SCALE + 2);
        }
    }
}

glyphCanvas.addEventListener('click', e => {
    const r = glyphCanvas.getBoundingClientRect();
    const gx = Math.floor((e.clientX - r.left) / r.width * 16);
    const gy = Math.floor((e.clientY - r.top) / r.height * 16);
    const code = gy * 16 + gx;
    if (code < 0 || code > 255) return;
    if (state.tool === 'text' && state.textCursor) typeChar(code);
    else state.glyph = code;
    updateBrushUI();
});
glyphCanvas.addEventListener('mousemove', e => {
    const r = glyphCanvas.getBoundingClientRect();
    const code = Math.floor((e.clientY - r.top) / r.height * 16) * 16 + Math.floor((e.clientX - r.left) / r.width * 16);
    if (code >= 0 && code < 256) {
        const fk = FKEY_GLYPHS.indexOf(code);
        glyphCanvas.title = `${CP437[code]}  ${hex(code)} (${code})  U+${CP437[code].codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}${fk >= 0 ? '  F' + (fk + 1) : ''}`;
    }
});

function hex(n) { return '0x' + n.toString(16).toUpperCase().padStart(2, '0'); }

function updateBrushUI() {
    const pc = $('brush-preview').getContext('2d');
    drawGlyph(pc, state.glyph, state.fg, state.bg, 0, 0);
    $('brush-info').textContent = `${hex(state.glyph)} (${state.glyph})  fg ${state.fg}  bg ${state.bg}`;
    document.querySelectorAll('.swatch').forEach((s, i) => {
        s.classList.toggle('fg', i === state.fg);
        s.classList.toggle('bg', i === state.bg);
        s.textContent = i === state.fg && i === state.bg ? 'FB' : i === state.fg ? 'F' : i === state.bg ? 'B' : '';
        s.style.color = i > 8 || i === 7 ? '#000' : '#fff';
    });
    drawGlyphPicker();
    renderOverlay();
    updateStatus();
}

function updateStatus() {
    const d = state.doc;
    const pos = state.textCursor && state.tool === 'text' ? state.textCursor : state.hover;
    let s = `${state.tool}  │  ${d.w}×${d.h}`;
    if (pos && d.inBounds(pos.x, pos.y)) {
        const c = d.get(pos.x, pos.y);
        s += `  │  col ${pos.x + 1} row ${pos.y + 1}  │  ${CP437[c.ch] === '\u0000' ? ' ' : CP437[c.ch]} ${hex(c.ch)} fg ${c.fg} bg ${c.bg}`;
    }
    if (d.usesIceColors()) s += '  │  iCE colours on';
    s += `  │  zoom ${state.zoom}× screen px${dpr() !== 1 ? ` (display scale ${Math.round(dpr() * 100)}%)` : ''}`;
    s += `  │  undo ${state.undo.length}`;
    $('status').textContent = s;
}

let toastTimer = null;
function toast(msg) {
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
        dlg.showModal();
    });
}

// ------------------------------------------------------------------ files

function timestamp() {
    const t = new Date(), p = n => String(n).padStart(2, '0');
    return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} ${p(t.getHours())}${p(t.getMinutes())}`;
}

function baseName() {
    const t = (state.doc.meta.title || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
    return t || `bitpainter ${timestamp()}`;
}

function download(data, filename, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function webfontDataURL() { return 'data:font/woff2;base64,' + BP_WEBFONT_WOFF2; }

function syncMetaFromForm() {
    state.doc.meta.title = $('meta-title').value;
    state.doc.meta.author = $('meta-author').value;
    state.doc.meta.group = $('meta-group').value;
}
function syncFormFromMeta() {
    $('meta-title').value = state.doc.meta.title || '';
    $('meta-author').value = state.doc.meta.author || '';
    $('meta-group').value = state.doc.meta.group || '';
}

function openDoc(doc) {
    pushUndo();
    state.doc = doc;
    state.textCursor = null;
    syncFormFromMeta();
    afterDocReplaced();
    centerView();
}

const actions = {
    async new() {
        if (!(await confirmBox('Clear the canvas? (You can still undo.)'))) return;
        pushUndo();
        const meta = { ...state.doc.meta, title: '' };
        state.doc.clear();
        state.doc.meta = meta;
        syncFormFromMeta();
        afterDocReplaced();
    },
    open() { $('file-input').click(); },
    save() {
        syncMetaFromForm();
        download(docToJSON(state.doc), baseName() + '.json', 'application/json');
    },
    'export-ans'() {
        syncMetaFromForm();
        if (pal().join() !== PALETTE.join()) toast('note: .ans stores colour numbers only, so ANSI viewers show it in VGA colours');
        download(docToANS(state.doc), baseName() + '.ans', 'application/octet-stream');
    },
    'export-txt'() {
        download(docToTXT(state.doc), baseName() + '.txt', 'text/plain;charset=utf-8');
    },
    'export-html'() {
        syncMetaFromForm();
        download(docToHTML(state.doc, webfontDataURL()), baseName() + '.html', 'text/html;charset=utf-8');
    },
    async 'copy-html'() {
        try {
            await navigator.clipboard.writeText(docToPre(state.doc));
            toast('copied the <pre> block. Style it with the CSS from an .html export.');
        } catch (e) {
            toast('clipboard blocked by the browser; use the .html export instead');
        }
    },
    'export-png'() {
        const scale = +$('png-scale').value;
        const c = document.createElement('canvas');
        c.width = art.width * scale; c.height = art.height * scale;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(art, 0, 0, c.width, c.height);
        c.toBlob(b => download(b, baseName() + '.png'), 'image/png');
    },
    resize() {
        const w = Math.max(1, Math.min(1000, +$('doc-w').value | 0));
        const h = Math.max(1, Math.min(2000, +$('doc-h').value | 0));
        if (w === state.doc.w && h === state.doc.h) return;
        pushUndo();
        state.doc.resize(w, h);
        afterDocReplaced();
    },
    undo, redo,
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
        openDoc(doc);
        toast(`opened ${file.name} (${doc.w}×${doc.h})`);
    } catch (err) {
        console.error(err);
        toast(`couldn't read ${file.name}: ${err.message}`);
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

document.querySelectorAll('[data-action]').forEach(b => b.addEventListener('click', () => actions[b.dataset.action]()));
document.querySelectorAll('.tool').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
// Keep keyboard shortcuts working after clicking a button.
document.querySelectorAll('button').forEach(b => b.addEventListener('mouseup', () => b.blur()));

$('affect-char').addEventListener('change', e => { state.affect.ch = e.target.checked; renderOverlay(); });
$('affect-fg').addEventListener('change', e => { state.affect.fg = e.target.checked; renderOverlay(); });
$('affect-bg').addEventListener('change', e => { state.affect.bg = e.target.checked; renderOverlay(); });
$('zoom').addEventListener('change', e => { setZoom(+e.target.value); e.target.blur(); });
$('grid').addEventListener('change', e => { state.grid = e.target.checked; renderOverlay(); });
['meta-title', 'meta-author', 'meta-group'].forEach(id => $(id).addEventListener('input', () => { syncMetaFromForm(); markDirty(); }));
for (const id of ['doc-w', 'doc-h']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') actions.resize(); });

const demoSelect = $('demo-select');
BP_DEMOS.forEach((d, i) => demoSelect.add(new Option(d.name, i)));
demoSelect.addEventListener('change', e => {
    const d = BP_DEMOS[+e.target.value];
    e.target.value = '';
    e.target.blur();
    if (!d) return;
    openDoc(docFromJSON(JSON.stringify(d.doc)));
    toast(`loaded the ${d.name} demo (undo to go back)`);
});

const fontSelect = $('font-select');
Object.keys(BP_FONTS).forEach(n => fontSelect.add(new Option(n, n)));
fontSelect.addEventListener('change', e => {
    state.fontName = e.target.value;
    state.doc.meta.font = state.fontName;
    buildAtlases(state.fontName);
    renderAll(); updateBrushUI();
    e.target.blur();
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

function init() {
    pendingRestore = readAutosave();
    state.doc = defaultDoc();
    $('restore-bar').hidden = !pendingRestore;
    if (BP_FONTS[state.doc.meta.font]) state.fontName = state.doc.meta.font;
    fontSelect.value = state.fontName;
    buildPaletteSelect();
    applyPalette(false);
    syncFormFromMeta();
    let showPreview = true;
    try { showPreview = localStorage.getItem('bitpainter.preview') !== '0'; } catch (e) { /* ignore */ }
    setPreview(showPreview);
    $('doc-w').value = state.doc.w; $('doc-h').value = state.doc.h;
    setTool('brush');
    setZoom(2);
    centerView();
    requestAnimationFrame(centerView);
    $('canvas-wrap').addEventListener('wheel', onWheelZoom, { passive: false });
    $('stage').addEventListener('scroll', () => snapToDevicePixels($('canvas-wrap')));
    renderAll();
    updateBrushUI();
}

init();
