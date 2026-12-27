// The phone layout: the art fills the width, and the colors, glyphs and tools sit under it, where the thumbs are.
// All of it folds down to one slim bar. css/phone.css does the looks.
// Loaded before app.js, so nothing here may use app.js until setupPhone() runs.
'use strict';

const phone = {
    query: matchMedia('(max-width: 600px) and (pointer: coarse)'),
    on: false,             // the layout is in use
    folded: false,         // only the bar at the bottom shows
    as: null,              // what the finger does instead of painting: 'back' (the right button) or 'erase' (Shift and the right button)
    aim: 'fg',             // the color the swatches set: 'fg' or 'bg', the chip tapped last
};
const PHONE_PAINTS = ['brush', 'half', 'line', 'rect', 'spray', 'fill'];   // the tools a right button works with

/** The mouse button a finger stands in for, or null. */
phone.finger = () => phone.on && PHONE_PAINTS.includes(state.tool) ? phone.as : null;
/** Screen pixels per art pixel in the toolbar's tiles: all nine in one row, or the usual size when they slide up. */
phone.tileScale = () => phone.on && !phone.folded ? Math.max(1, Math.floor((innerWidth - 8) / 9 * dpr() / TILE_W)) : undefined;
phone.pickerScale = () => Math.max(2, Math.floor((innerWidth - 40) * dpr() / (16 * (CW + 1) + 1)));

function syncFinger() {
    for (const b of $('phone-finger').children) {
        b.disabled = !PHONE_PAINTS.includes(state.tool);
        b.classList.toggle('on', b.dataset.as === phone.as);
        b.setAttribute('aria-pressed', String(b.dataset.as === phone.as));
    }
}
function aimSwatches(t) {
    phone.aim = t;
    for (const id of ['mini-fgbg', 'fgbg', 'phone-colors']) $(id).classList.toggle('chips-bg', t === 'bg');
}
/** The bar's own tool tile: the tool in hand. */
phone.toolTile = name => drawToolTile($('phone-tool').firstElementChild, name, '', true, pal()[state.fg], Math.max(1, Math.floor(1.5 * dpr())));
/** After the tool changed. */
phone.toolChanged = () => {
    if (!phone.on) return;
    if (state.tool !== 'text') $('phone-keys').blur();
    syncFinger();
};

/** One glyph in a box w x h CSS pixels, on whole screen pixels. */
function glyphBox(c, code, w, h) {
    const k = dpr(), W = Math.floor(w * k), H = Math.floor(h * k), line = Math.max(1, Math.round(k)), on = code === state.glyph;
    const s = Math.max(1, Math.min(Math.floor((H - 2 * line) / (CH + 1)), Math.floor((W - 2 * line) / (CW + 1)))), ctx = c.getContext('2d');
    c.width = W; c.height = H; c.style.width = W / k / uiZoom + 'px'; c.style.height = H / k / uiZoom + 'px';
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = on ? 'rgb(4, 236, 4)' : '#333'; ctx.fillRect(0, 0, W, H);
    const m = on ? 2 * line : line;
    ctx.fillStyle = pal()[state.bg]; ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
    drawGlyph(ctx, code, pickerFg(), null, (W - CW * s) >> 1, (H - CH * s) >> 1, s);
}
/** The last ten glyphs in a row, and the one in hand on the bar. */
phone.drawGlyphs = () => {
    const list = recentList(), w = (innerWidth / uiZoom - 12 - 51 - 9 * 3) / 10 * uiZoom;   // less the padding, MORE and the gaps
    miniButtons().forEach((b, i) => {
        b.hidden = !list[i];
        if (b.hidden) return;
        const { code } = list[i];
        b.dataset.code = code;
        b.setAttribute('aria-label', glyphName(code));
        b.setAttribute('aria-pressed', String(code === state.glyph));
        glyphBox(b.firstElementChild, code, w, 38 * uiZoom);
    });
    glyphBox($('phone-glyph').firstElementChild, state.glyph, 34 * uiZoom, 42 * uiZoom);
};

// ---- the sheets that slide up over the art: the parts of the side panel, and the tools when folded
const PHONE_PARTS = ['glyphs', 'colors', 'preview', 'info'];
phone.sheet = name => {
    const root = document.documentElement;
    root.dataset.sheet = name;
    root.style.setProperty('--sheet-bottom', $('phone-bar').getBoundingClientRect().height + 'px');
    document.querySelectorAll('#phone-tabs button').forEach(b => {
        const on = !!name && b.dataset.sheet === name;
        b.classList.toggle('on', on);
        if (b.dataset.sheet) b.setAttribute('aria-pressed', String(on));
    });
    panelOpen = PHONE_PARTS.includes(name);
    if (name === 'glyphs') { drawGlyphPicker(); $('glyph-scroll').scrollTop = 0; }
    if (name === 'preview') { setPreview(true); setPreviewDock(true); sizePreview(); }
    if (name === 'tools') drawToolTiles();
};
/** Opens a sheet, or closes it when it's the one that's open. */
phone.flip = name => phone.sheet(document.documentElement.dataset.sheet === name ? '' : name);

/** Runs something that changes the room for the art, and keeps the art where it was on the screen. */
function keepArt(change) {
    const at = overlay.getBoundingClientRect(), stage = $('stage');
    change();
    padStage();
    const now = overlay.getBoundingClientRect();
    stage.scrollLeft += now.left - at.left; stage.scrollTop += now.top - at.top;
    snapToDevicePixels($('canvas-wrap')); placeScreen(); placeZoomBar();
}
function foldPhone(on) {
    keepArt(() => {
        phone.folded = on;
        document.documentElement.classList.toggle('phone-folded', phone.on && on);
        const b = $('phone-fold');
        b.textContent = on ? '\u25b2' : '\u25bc fold';
        b.setAttribute('aria-label', on ? 'unfold the controls' : 'fold the controls');
        b.setAttribute('aria-expanded', String(!on));
        phone.sheet('');
        drawToolTiles();
    });
}

// ---- zoom: the art fills the width, even if a few columns hang over the edge (narrow art has none to spare)
phone.fitZoom = () => {
    const fit = $('stage').clientWidth * dpr() / (state.doc.w * CW), up = Math.ceil(fit);
    return Math.max(1, Math.min(8, up <= fit * (state.doc.w > 60 ? 1.12 : 1.05) ? up : Math.floor(fit)));
};
/** After centerView: art wider than the screen starts at its left edge, and art with room to spare sits near the top. */
phone.placeArt = () => {
    const st = $('stage'), a = overlay.getBoundingClientRect(), r = st.getBoundingClientRect();
    if (a.width > r.width) st.scrollLeft += a.left - r.left - 2;
    if (a.height < r.height) st.scrollTop += a.top - r.top - Math.min(40, (r.height - a.height) / 2);
};

/** How far the bar stays off the bottom. Opened from the home screen of an iPhone without a home button, the page
 *  reaches the screen's rounded corners. In a browser its own bars are in between. */
function phoneCorners() {
    const above = screen.height - innerHeight;           // the status bar, and the home line's strip if iOS keeps us off it
    const round = navigator.standalone === true && screen.height > 736 && above < 70;
    const style = document.documentElement.style;
    style.setProperty('--phone-edge', round ? '22px' : '0px');
    style.setProperty('--phone-side', round ? '12px' : '6px');
}

const PHONE_SAYS = { half: 'paints half a character at a time', pick: 'tap a cell to copy its glyph and colors' };   // what the tools say without a mouse
/** Moves the parts to where the layout has them, or back. */
function phoneParts() {
    phone.on = phone.query.matches;
    const root = document.documentElement;
    root.classList.toggle('phone', phone.on);
    if (phone.on) { root.classList.add('small-ok'); phoneCorners(); }
    $(phone.on ? 'phone-bar' : 'options-row').append($('undo-redo'));
    for (const t in PHONE_SAYS) {
        const say = document.querySelector(`.opts[data-for=${t}] .say`);
        say.dataset.mouse = say.dataset.mouse || say.textContent;
        say.textContent = phone.on ? PHONE_SAYS[t] : say.dataset.mouse;
    }
    if (phone.on) return;
    phone.as = null; aimSwatches('fg');
    root.dataset.sheet = '';
    root.style.removeProperty('--sheet-bottom');
    document.body.style.height = '';
    $('panel').style.width = '';
}

function setupPhone() {
    phoneParts();
    aimSwatches('fg');
    try { phone.folded = localStorage.getItem('bitpainter.phoneFolded') === '1'; } catch (e) { /* ignore */ }

    // turning the phone on its side leaves the layout, turning it back returns to it
    phone.query.addEventListener('change', () => {
        $('phone-keys').blur();
        phoneParts();
        applyUiZoom(); foldPhone(phone.folded); startPanel(); setTool(state.tool); drawGlyphPicker(); syncSelect();
        setZoom(fitZoom()); centerView(); placeZoomBar();
    });
    addEventListener('resize', () => { if (phone.on) phoneCorners(); });

    // on the touch itself: Chrome now and then drops the click of a tap that comes right after a stroke
    const onTouch = (b, press) => {
        b.addEventListener('pointerdown', press);
        b.addEventListener('click', e => { if (!e.detail) press(); });   // the keyboard
    };
    for (const b of $('phone-finger').children) onTouch(b, () => { phone.as = phone.as === b.dataset.as ? null : b.dataset.as; syncFinger(); });
    onTouch($('phone-fold'), () => {
        foldPhone(!phone.folded);
        try { localStorage.setItem('bitpainter.phoneFolded', phone.folded ? '1' : '0'); } catch (e) { /* ignore */ }
    });

    // The same for what gets tapped between strokes, but when the finger lifts: it does the click, and the browser's own never comes
    for (const id of ['toolbar', 'mini', 'undo-redo', 'phone-tool', 'phone-colors', 'phone-glyph']) $(id).addEventListener('touchend', e => {
        if (!phone.on || e.touches.length) return;
        e.preventDefault();
        const b = e.target.closest('button') || e.target, { clientX, clientY } = e.changedTouches[0];
        if (!b.disabled && b.contains(document.elementFromPoint(clientX, clientY))) e.target.click();   // lifted elsewhere: no tap
    }, { passive: false });

    for (const id of ['mini-fgbg', 'fgbg']) $(id).addEventListener('click', e => { if (phone.on) aimSwatches(e.target.classList.contains('bg-chip') ? 'bg' : 'fg'); });
    document.querySelectorAll('#phone-tabs button').forEach(b => b.addEventListener('click', () => phone.sheet(b.dataset.sheet)));
    $('phone-tool').addEventListener('click', () => phone.flip('tools'));
    $('phone-colors').addEventListener('click', () => phone.flip('colors'));
    $('phone-glyph').addEventListener('click', () => phone.flip('glyphs'));
    for (const id of ['glyphs', 'fkeys']) $(id).addEventListener('click', () => { if (phone.on) { $('glyph-mag').hidden = true; phone.sheet(''); } });
    $('stage').addEventListener('pointerdown', () => { if (phone.on && document.documentElement.dataset.sheet) phone.sheet(''); }, true);
    // the pattern and style galleries open upward from the options
    document.querySelectorAll('.gallery-button').forEach(b => b.addEventListener('click', () =>
        document.documentElement.style.setProperty('--gal', (innerHeight - $('options-row').getBoundingClientRect().top) / uiZoom + 'px'), true));
    setupPhoneTyping();
    setupPhoneLens();
}

/** A tap with the text tool brings up the phone's keyboard, which types through a hidden text box. */
function setupPhoneTyping() {
    const keys = $('phone-keys');
    const openKeys = () => {
        if (!phone.on || state.tool !== 'text' || !state.textCursor) return;
        const r = overlay.getBoundingClientRect();
        keys.style.left = Math.max(0, Math.min(innerWidth - 4, r.left + state.textCursor.x * r.width / state.doc.w)) + 'px';
        keys.style.top = Math.max(0, Math.min(innerHeight - 40, r.top + state.textCursor.y * r.height / state.doc.h)) + 'px';
        keys.value = ' ';
        keys.focus({ preventScroll: true });
    };
    // The controls move when the keyboard opens, so the rest of the tap (mousedown, click) would land on something else
    // and take the focus away again. The finger lifting opens it, and the rest never happens. Two fingers are a pinch.
    let pinched = false;
    overlay.addEventListener('touchstart', e => { pinched = e.touches.length > 1; }, { passive: true });
    overlay.addEventListener('touchend', e => {
        if (!phone.on || state.tool !== 'text') return;
        e.preventDefault();
        if (!e.touches.length && !pinched) openKeys();
    }, { passive: false });
    overlay.addEventListener('click', openKeys);            // a mouse
    const pressKey = key => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    keys.addEventListener('beforeinput', e => {            // keyboards that don't say which key it was
        e.preventDefault();
        if (e.inputType === 'insertText' && e.data) for (const c of e.data) typeText(c);
        else if (e.inputType === 'deleteContentBackward') pressKey('Backspace');
        else if (e.inputType === 'insertLineBreak') pressKey('Enter');
    });
    // The text options again, in the bar while the keyboard is up: a menu would close it. They work the real ones.
    const checks = [...$('phone-checks').children], cases = [...$('phone-case').children];
    const isOn = o => o.type === 'checkbox' ? o.checked : o.value === 'big';
    const syncText = () => {
        for (const l of checks) l.firstElementChild.checked = isOn($(l.dataset.for));
        for (const b of cases) { const on = b.dataset.case === $('text-case').value; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    };
    const change = (id, set) => { const o = $(id); set(o); o.dispatchEvent(new Event('change')); syncText(); };
    for (const l of checks) l.addEventListener('click', e => {
        e.preventDefault();                                 // a label would hand the focus to its box
        change(l.dataset.for, o => { if (o.type === 'checkbox') o.checked = !o.checked; else o.value = isOn(o) ? 'normal' : 'big'; });
    });
    for (const b of cases) b.addEventListener('click', () => change('text-case', o => { o.value = b.dataset.case; }));
    // picking a color, an option, or undo, leaves the keyboard open
    for (const id of ['mini', 'phone-bar']) $(id).addEventListener('mousedown', e => { if (document.activeElement === keys) e.preventDefault(); });
    keys.addEventListener('focus', () => { syncText(); document.documentElement.classList.add('phone-typing'); requestAnimationFrame(cursorInView); });
    keys.addEventListener('blur', () => keepArt(() => document.documentElement.classList.remove('phone-typing')));
    function cursorInView() {
        const tc = state.textCursor, r = overlay.getBoundingClientRect(), s = $('stage').getBoundingClientRect();
        if (tc) $('stage').scrollTop += r.top + tc.y * r.height / state.doc.h - s.top - Math.min(s.height, innerHeight * .4) * .4;
    }
    if (window.visualViewport) visualViewport.addEventListener('resize', () => {
        const lost = innerHeight - visualViewport.height;
        document.body.style.height = phone.on && lost > 120 ? visualViewport.height + 'px' : '';
        if (lost > 120) { scrollTo(0, 0); requestAnimationFrame(cursorInView); }
    });
}

/** A finger hides what it paints, so a corner shows it, larger. */
function setupPhoneLens() {
    const lens = $('phone-lens');
    function look(e) {
        if (!phone.on || e.pointerType !== 'touch' || !state.drag || state.zoom / dpr() > 2) { lens.hidden = true; return; }
        const k = dpr(), S = Math.round(112 * k), m = Math.max(2, Math.round(2.2 * k)), r = overlay.getBoundingClientRect(), s = $('stage').getBoundingClientRect(), ctx = lens.getContext('2d');
        const n = S / m, x = (e.clientX - r.left) / r.width * art.width - n / 2, y = (e.clientY - r.top) / r.height * art.height - n / 2;
        lens.width = lens.height = S; lens.style.width = lens.style.height = S / k + 'px';
        ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#1e1e1e'; ctx.fillRect(0, 0, S, S);
        for (const c of [art, overlay]) ctx.drawImage(c, Math.round(-x * m), Math.round(-y * m), art.width * m, art.height * m);
        lens.style.top = s.top + 6 + 'px';
        const left = e.clientX > s.left + 150 || e.clientY > s.top + 170;
        lens.style.left = left ? '6px' : 'auto'; lens.style.right = left ? 'auto' : '6px';
        lens.hidden = false;
    }
    overlay.addEventListener('pointerdown', look); overlay.addEventListener('pointermove', look);
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) overlay.addEventListener(n, () => { lens.hidden = true; });
    $('stage').addEventListener('touchstart', e => { if (e.touches.length > 1) lens.hidden = true; }, { passive: true });
}
