// The menu bar: file, edit, view and help at the left of the title bar, the way the old paint
// programs did it. Each command is [name, action, key or note, { on: ticked?, off: grayed out?, stay: keep the menu open }],
// a list instead of an action opens a side menu, and null draws a line.
{
const png = scale => [`.png ${scale}×`, () => actions['export-png'](scale)];
/** A switch: the menu stays open, so you can see the tick change and flip a few at once. */
const pref = (name, p, note = '') => [name, () => p.flip(), note, { on: () => p.on, stay: true }];
function flipMaster() {                       // the same switch as mute in the speaker's box
    const booted = BP_SOUND.booted;
    BP_SOUND.enabled = !BP_SOUND.enabled;
    drawSoundIcon();
    if (BP_SOUND.enabled && booted) BP_SOUND.play('info');
}
const MENUS = {
    file: [
        ['new', actions.new],
        ['open...', actions.open],
        ['open demo', BP_DEMOS.filter(d => !d.title).map(d => [d.name, () => loadDemo(d)])],
        ['open title screen', BP_DEMOS.filter(d => d.title).map(d => [d.name, () => loadDemo(d)])],
        ['last session', actions.restore, '', { off: () => !pendingRestore }],
        null,
        ['save .json', actions.save, 'Ctrl+S'],
        ['export', [
            ['.ans', actions['export-ans'], 'ANSI + SAUCE'],
            ['.html', actions['export-html'], 'web page'],
            ['.txt', actions['export-txt'], 'plain text'],
            null, png(1), png(2), png(3), png(4), null,
            ['copy <pre>', actions['copy-html'], 'clipboard'],
        ]],
        null,
        ['rename...', actions.rename],
        ['canvas setup...', actions['canvas-setup']],
    ],
    edit: [
        ['undo', undo, 'Ctrl+Z'],
        ['redo', redo, 'Ctrl+Y'],
        null,
        ['cut', cutSel, 'Ctrl+X', { off: () => !state.sel }],
        ['copy', copySel, 'Ctrl+C', { off: () => !state.sel }],
        ['paste', () => pasteBlock(), 'Ctrl+V', { off: () => !state.clip }],
        ['delete', deleteSel, 'Del', { off: () => !state.sel }],
        ['select all', selectAll, 'Ctrl+A'],
        ['deselect', () => setSel(null), 'Esc', { off: () => !state.sel }],
        null,
        ['swap colors', swapColours, 'X'],
        null,
        ['preferences', [
            pref('start with a title screen', titleAtStart),
            pref('start with your last session', reopenLast),
            pref('animations', screenEffects),
            null,
            pref('sound', { get on() { return BP_SOUND.enabled; }, flip: flipMaster }),
            pref('ambience', { get on() { return BP_SOUND.ambience; }, flip() { BP_SOUND.ambience = !BP_SOUND.ambience; drawSoundIcon(); } }, 'fan and disk hum'),
        ]],
    ],
    view: [
        ['zoom in', () => setZoom(Math.min(8, state.zoom + 1)), '+'],
        ['zoom out', () => setZoom(Math.max(1, state.zoom - 1)), '-'],
        ['actual size', () => setZoom(1)],
        ['fit in window', () => { setZoom(fitZoom()); centerView(); }],
        null,
        ['grid', () => { state.grid = !state.grid; renderOverlay(); }, 'G', { on: () => state.grid }],
        ['1× preview', togglePreview, 'P', { on: previewShown }],
        ['dock preview', togglePreviewDock, '', { on: () => previewDocked }],
        ['side panel', togglePanel, '', { on: () => panelOpen }],
    ],
    help: [
        ['manual', () => $('manual-link').click(), 'GitHub'],
        ['title screen', () => showTitle()],
        ['about', () => $('about').showModal()],
    ],
};

const bar = $('menus');
let current = null;   // the open menu: { top, drop }

function make(tag, props, ...kids) { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; }

function buildDrop(items) {
    const drop = make('div', { className: 'drop', hidden: true });
    drop.setAttribute('role', 'menu');
    for (const item of items) {
        if (!item) { drop.append(make('hr')); continue; }
        const [name, act, note = '', opt = {}] = item, sub = Array.isArray(act) && buildDrop(act);
        const b = make('button', { type: 'button' }, make('span', { className: opt.stay ? 'tick box' : 'tick' }), name, make('span', { className: 'key' }, sub ? '►' : note));
        b.setAttribute('role', opt.on ? 'menuitemcheckbox' : 'menuitem');
        b.refresh = () => {
            if (opt.on) { const t = opt.on() ? '√' : ''; b.firstChild.textContent = opt.stay ? `[${t || ' '}]` : t; b.setAttribute('aria-checked', !!opt.on()); }
            b.disabled = !!(opt.off && opt.off());
        };
        if (sub) {
            b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
            b.openSub = focusFirst => {
                closeSubs(drop);
                sub.hidden = false; sub.style.top = sub.style.left = '';
                const r = sub.getBoundingClientRect(), k = r.height / sub.offsetHeight;   // too long: up to fit; too wide: left to fit
                const over = Math.min(r.bottom - innerHeight + 4, r.top - 4), wide = Math.min(r.right - innerWidth + 4, r.left - 4);
                if (over > 0) sub.style.top = `calc(-5px - ${over / k}px)`;
                if (wide > 0) sub.style.left = `calc(100% + 3px - ${wide / k}px)`;
                b.setAttribute('aria-expanded', 'true');
                refresh(sub);
                if (focusFirst) sub.querySelector('button').focus();
            };
            b.addEventListener('click', () => b.openSub(true));
            b.addEventListener('pointerenter', () => { b.focus(); b.openSub(); });
            drop.append(make('div', { className: 'sub' }, b, sub));
        } else {
            b.addEventListener('click', () => { if (opt.stay) { act(); refresh(drop); } else { closeMenu(); act(); } });
            b.addEventListener('pointerenter', () => { closeSubs(drop); b.focus(); });
            drop.append(b);
        }
    }
    return drop;
}
function refresh(drop) { drop.querySelectorAll('button').forEach(b => b.refresh()); }
function closeSubs(drop) {
    drop.querySelectorAll('.drop').forEach(d => { d.hidden = true; });
    drop.querySelectorAll('[aria-expanded]').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
function openMenu(m, focusFirst) {
    if (current && current !== m) hide(current);
    current = m;
    refresh(m.drop);
    m.drop.hidden = false; m.top.setAttribute('aria-expanded', 'true');
    (focusFirst ? m.drop.querySelector('button:not(:disabled)') : m.top).focus();
}
function hide(m) { closeSubs(m.drop); m.drop.hidden = true; m.top.setAttribute('aria-expanded', 'false'); }
function closeMenu() {
    if (current) hide(current);
    current = null;
    if (bar.contains(document.activeElement)) document.activeElement.blur();   // the keys go back to the tools
}

const menus = Object.entries(MENUS).map(([name, items]) => {
    const top = make('button', { type: 'button', className: 'top' }, name), m = { top, drop: buildDrop(items) };
    top.setAttribute('role', 'menuitem'); top.setAttribute('aria-haspopup', 'menu'); top.setAttribute('aria-expanded', 'false');
    top.addEventListener('click', () => { if (current === m) closeMenu(); else openMenu(m); });
    top.addEventListener('pointerenter', () => { if (current && current !== m) openMenu(m); });   // slide along the bar
    bar.append(make('div', { className: 'menu' }, top, m.drop));
    return m;
});
document.addEventListener('pointerdown', e => { if (current && !bar.contains(e.target)) closeMenu(); }, true);
window.addEventListener('blur', closeMenu);

// Esc opens the menus, as in the DOS editors. While one is open the keys belong to it, not to the tools.
document.addEventListener('keydown', e => {
    if (!current) {
        const busy = isFormField(document.activeElement) || document.querySelector('dialog[open]') || !$('sound-pop').hidden
            || !$('pal-list').hidden || document.querySelector('.gallery:not([hidden])') || (state.tool === 'text' && state.textCursor) || state.sel;   // Esc has another job there
        if (e.key === 'Escape' && !busy) { e.preventDefault(); e.stopImmediatePropagation(); openMenu(menus[0], true); }
        return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) { closeMenu(); return; }   // a shortcut: let the editor have it
    e.stopImmediatePropagation();
    const at = document.activeElement, drop = at.closest('.drop') || current.drop, inSub = drop !== current.drop;
    const items = [...drop.querySelectorAll('button:not(:disabled)')].filter(b => b.closest('.drop') === drop), i = items.indexOf(at);
    const beside = n => openMenu(menus[(menus.indexOf(current) + n + menus.length) % menus.length], true);
    const back = () => { const parent = drop.previousElementSibling; closeSubs(current.drop); parent.focus(); };
    switch (e.key) {
        case 'ArrowDown': items[(i + 1) % items.length].focus(); break;
        case 'ArrowUp': items[(i <= 0 ? items.length : i) - 1].focus(); break;
        case 'ArrowRight': if (at.openSub) at.openSub(true); else beside(1); break;
        case 'ArrowLeft': if (inSub) back(); else beside(-1); break;
        case 'Escape': if (inSub) back(); else closeMenu(); break;
        case 'Enter': case ' ': at.click(); break;
        case 'Tab': closeMenu(); break;
        default: return;
    }
    e.preventDefault();
}, true);
}
