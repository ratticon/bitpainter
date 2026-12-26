// The select tool: drag a box round some cells, then move, copy, cut, paste or delete what is inside.
// The art always holds what you see. Moved or pasted cells float: the selection remembers them, and the art without
// them, so they can be moved on without eating what they pass over. They settle once the box goes away.
// Loaded before app.js: nothing here may use the editor until setupSelect() runs.
'use strict';

// state.sel:  { x, y, w, h, cells, base }. cells: the floating { ch, fg, bg }, or null; base: the art without them.
//             Never changed in place, so an undo step can keep the one it had.
// state.clip: { w, h, cells, font, palette, text, local }. text is what the system clipboard got; local: it got nothing.

const inBox = (s, x, y) => !!s && x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h;
let nudgeStep = null;   // the undo step that a run of arrow keys shares

function setSel(sel) {
    state.sel = sel;
    placeAnts();
    syncSelect();
}

/** Copies the cells of a box out of the art; what hangs over the edge comes out blank. */
function grabCells({ x, y, w, h }) {
    const d = state.doc, blank = eraseCell(), out = { ch: new Uint8Array(w * h), fg: new Uint8Array(w * h), bg: new Uint8Array(w * h) };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const c = d.inBounds(x + i, y + j) ? d.get(x + i, y + j) : blank, n = j * w + i;
        out.ch[n] = c.ch; out.fg[n] = c.fg; out.bg[n] = c.bg;
    }
    return out;
}

const artCells = () => ({ ch: state.doc.ch.slice(), fg: state.doc.fg.slice(), bg: state.doc.bg.slice() });

/** Calls fn(x, y, index in the art, index in the box) for each cell of a box that is on the canvas. */
function eachInBox(s, fn) {
    const d = state.doc;
    for (let y = Math.max(0, s.y); y < Math.min(d.h, s.y + s.h); y++)
        for (let x = Math.max(0, s.x); x < Math.min(d.w, s.x + s.w); x++) fn(x, y, d.idx(x, y), (y - s.y) * s.w + x - s.x);
}

/** Puts a floating selection in the art, taking away where the last one was. */
function floatTo(sel) {
    const d = state.doc, old = state.sel, seeThrough = $('select-through').checked, paper = eraseCell().bg;
    const under = (x, y, i) => d.set(x, y, sel.base.ch[i], sel.base.fg[i], sel.base.bg[i]);
    if (old) eachInBox(old, under);
    eachInBox(sel, (x, y, i, n) => {
        const { ch, fg, bg } = sel.cells;
        if (seeThrough && bg[n] === paper && G.blank.has(ch[n])) under(x, y, i);
        else d.set(x, y, ch[n], fg[n], bg[n]);
    });
    if (old) eachInBox(old, renderCell);
    eachInBox(sel, renderCell);
    setSel(sel);
    markDirty();
}

/** The selection with its cells floating, on their way to somewhere else. copy: leave them where they are too. */
function lifted(sel, copy) {
    if (sel.cells && !copy) return sel;
    const cells = sel.cells || grabCells(sel), base = artCells(), blank = eraseCell();
    if (!copy) eachInBox(sel, (x, y, i) => { base.ch[i] = blank.ch; base.fg[i] = blank.fg; base.bg[i] = blank.bg; });
    return { ...sel, cells, base };
}

/** The same selection at x, y, with at least one cell of it still on the canvas. */
const movedTo = (sel, x, y) => ({ ...sel,
    x: Math.max(1 - sel.w, Math.min(state.doc.w - 1, x)),
    y: Math.max(1 - sel.h, Math.min(state.doc.h - 1, y)) });

// ---- the mouse, called from the pointer input in app.js

function startSelect(e, p, secondary) {
    nudgeStep = null;
    if (secondary) { setSel(null); return; }
    const inside = inBox(state.sel, p.x, p.y);
    state.drag = { select: inside ? 'move' : 'box', start: p, last: p, was: state.sel, copy: e.ctrlKey || e.metaKey, time: performance.now() };
    if (!inside) setSel(null);   // a click outside the box lets go of it
}

function dragSelect(p) {
    const dr = state.drag, { start: s, last } = dr;
    if (p.x === last.x && p.y === last.y) return;
    if (dr.select === 'box') {
        const x = Math.max(0, Math.min(state.doc.w - 1, p.x)), y = Math.max(0, Math.min(state.doc.h - 1, p.y));
        setSel({ x: Math.min(s.x, x), y: Math.min(s.y, y), w: Math.abs(x - s.x) + 1, h: Math.abs(y - s.y) + 1, cells: null, base: null });
        return;
    }
    if (!dr.from) {              // it only lifts off once it really moves
        dr.redo = state.redo;
        pushUndo();
        dr.from = lifted(state.sel, dr.copy);
    }
    floatTo(movedTo(dr.from, dr.from.x + p.x - s.x, dr.from.y + p.y - s.y));
}

function endSelect() {
    if (state.drag.from) settleUndo();
    state.drag = null;
    syncSelect();
}

function cancelSelect() {
    const dr = state.drag;
    state.drag = null;
    if (dr.from) {
        state.doc.restore(state.undo.pop());
        state.redo = dr.redo;
        renderAll();
        markDirty();
    }
    setSel(dr.was);
}

// ---- commands

const canSelect = () => !state.drag;   // not in the middle of a stroke

function nudgeSel(dx, dy) {
    if (!state.sel || !canSelect()) return;
    if (!nudgeStep || state.undo[state.undo.length - 1] !== nudgeStep) {
        pushUndo();
        nudgeStep = state.undo[state.undo.length - 1];
    }
    const s = lifted(state.sel);
    floatTo(movedTo(s, s.x + dx, s.y + dy));
    settleUndo();
}

function selectAll() {
    if (!canSelect()) return;
    if (state.tool !== 'select') setTool('select');
    nudgeStep = null;
    setSel({ x: 0, y: 0, w: state.doc.w, h: state.doc.h, cells: null, base: null });
}

function deleteSel() {
    const s = state.sel, blank = eraseCell();
    if (!s || !canSelect()) return;
    pushUndo();
    // floating cells go and what was under them is back; else the box is wiped blank
    eachInBox(s, (x, y, i) => {
        if (s.cells) state.doc.set(x, y, s.base.ch[i], s.base.fg[i], s.base.bg[i]);
        else state.doc.set(x, y, blank.ch, blank.fg, blank.bg);
        renderCell(x, y);
    });
    settleUndo();
    const x = Math.max(0, s.x), y = Math.max(0, s.y);
    setSel({ x, y, w: Math.min(state.doc.w, s.x + s.w) - x, h: Math.min(state.doc.h, s.y + s.h) - y, cells: null, base: null });
    markDirty();
}

/** Copies the box, colors and all. Other programs get it as plain text. */
function copySel() {
    const s = state.sel;
    if (!s || !canSelect()) return false;
    const cells = s.cells || grabCells(s), lines = [];
    for (let y = 0; y < s.h; y++) {
        lines.push(Array.from(cells.ch.subarray(y * s.w, (y + 1) * s.w), c => plainChar(state.fontName, c)).join('').replace(/ +$/, ''));
    }
    const clip = { w: s.w, h: s.h, cells, font: state.fontName, palette: pal().slice(), text: lines.join('\n'), local: true };
    state.clip = clip;
    syncSelect();
    if (navigator.clipboard) navigator.clipboard.writeText(clip.text).then(() => { clip.local = false; }, () => { /* blocked: it still pastes in here */ });
    return true;
}

function cutSel() { if (copySel()) deleteSel(); }

/** Ctrl+V with this text on the system clipboard: is it the block that was copied here? */
function isOurBlock(text) {
    const c = state.clip;
    if (!c || (state.tool === 'text' && state.textCursor)) return false;
    return c.local ? state.tool === 'select' : text.replace(/\r\n?/g, '\n') === c.text;
}

/** Pastes the copied block, floating: round the mouse if it is over the art, else in the middle of the view. */
function pasteBlock(at) {
    const c = state.clip;
    if (!c || !canSelect()) return;
    if (state.tool !== 'select') setTool('select');
    if (!at) {
        const r = $('stage').getBoundingClientRect();
        at = cellFromEvent({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
    }
    const place = (mid, size, room) => Math.max(0, Math.min(room - size, mid - (size >> 1)));
    let cells = c.cells;
    if (fontGroup(c.font) !== fontGroup(state.fontName)) {   // from another machine: look-alikes, as when you change fonts
        const map = charMapping(c.font, state.fontName);
        cells = { ...cells, ch: cells.ch.map(v => map[v]) };
        if (changesColors(c.font, state.fontName)) {
            const near = c.palette.map(v => nearestColour(v, pal()));
            cells.fg = cells.fg.map(v => near[v]);
            cells.bg = cells.bg.map(v => near[v]);
        }
    }
    pushUndo();
    state.sel = null;   // whatever floated settles here
    floatTo({ x: place(at.x, c.w, state.doc.w), y: place(at.y, c.h, state.doc.h), w: c.w, h: c.h, cells, base: artCells() });
    settleUndo();
}

/** The keys that belong to the box. Returns true if it took the key. */
function selectKey(k, ctrl, alt) {
    if (alt) return false;
    if (ctrl) {
        const c = k.toLowerCase();
        if (c === 'a') { selectAll(); return true; }
        if (!state.sel || (c !== 'c' && c !== 'x')) return false;
        if (c === 'c') copySel(); else cutSel();
        return true;
    }
    if (!state.sel) return false;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (step) nudgeSel(...step);
    else if (k === 'Delete' || k === 'Backspace') deleteSel();
    else if (k === 'Escape') { if (canSelect()) setSel(null); }
    else return false;
    return true;
}

// ---- what you see

/** The box's marching ants: just outside its cells, on whole screen pixels at any zoom. */
function placeAnts() {
    const s = state.sel, a = $('ants');
    a.hidden = !s;
    if (!s) return;
    const d = dpr(), u = Math.max(1, Math.round(1.5 * d)), cw = CW * state.zoom, ch = CH * state.zoom;
    a.style.setProperty('--u', u / d + 'px');
    a.classList.toggle('still', stillMotion());
    Object.assign(a.style, { left: (s.x * cw - u) / d + 'px', top: (s.y * ch - u) / d + 'px', width: (s.w * cw + 2 * u) / d + 'px', height: (s.h * ch + 2 * u) / d + 'px' });
    snapToDevicePixels(a);
}

/** Grays out the buttons that have nothing to work on, and says what you can do. */
function syncSelect() {
    const s = state.sel;
    for (const id of ['select-copy', 'select-cut', 'select-delete']) $(id).disabled = !s;
    $('select-paste').disabled = !state.clip;
    if (phone.on) $('select-say').textContent = s ? `${s.w}×${s.h} · drag it to move` : 'drag a box';
    else $('select-say').textContent = s ? `${s.w}×${s.h} · drag it to move · Ctrl+drag leaves a copy · arrow keys nudge`
        : 'drag a box around what you want to move, copy or delete';
}

function setupSelect() {
    $('select-copy').addEventListener('click', copySel);
    $('select-cut').addEventListener('click', cutSel);
    $('select-paste').addEventListener('click', () => pasteBlock());
    $('select-delete').addEventListener('click', deleteSel);
    $('select-through').addEventListener('change', e => {
        e.target.blur();
        if (!state.sel || !state.sel.cells) return;
        pushUndo(); floatTo(state.sel); settleUndo();   // show it right away on what is floating
    });
    syncSelect();
}
