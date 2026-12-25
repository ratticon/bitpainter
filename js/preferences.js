// The preferences (edit, preferences...): what they remember, and their dialog, a config screen in the spirit
// of the DOS emulators: everything on one page, every change counts at once, and an underlined letter flips its switch.
// setupPreferences() is called at the start of init() in app.js.
'use strict';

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

/** The same switch as mute in the speaker's box. */
const soundOn = {
    get on() { return BP_SOUND.enabled; },
    flip() {
        const booted = BP_SOUND.booted;
        BP_SOUND.enabled = !BP_SOUND.enabled;
        drawSoundIcon();
        if (BP_SOUND.enabled && booted) BP_SOUND.play('info');
    },
};
const ambienceOn = {
    get on() { return BP_SOUND.ambience; },
    flip() { BP_SOUND.ambience = !BP_SOUND.ambience; drawSoundIcon(); },
};

// ------------------------------------------------------------------ who signs new pieces
/** The author and group every new piece starts with. Blank until someone fills them in. */
const signature = { author: readPref('bitpainter.author') || '', group: readPref('bitpainter.group') || '' };

/** Puts the signature on a piece that starts here: a new one, or the startup canvas. Demos keep their own credits. */
function signPiece(meta) { meta.author = signature.author; meta.group = signature.group; }

/** The signature changed: a piece that was started here and has no name yet follows along, in its undo steps too,
 *  unless its credits were typed in by hand. */
function resignPiece(old) {
    syncMetaFromForm();
    for (const { meta } of [state.doc, ...state.undo, ...state.redo]) {
        if (meta.fileName !== 'untitled' && meta.fileName !== `${START.demo} (demo)`) continue;
        for (const k of ['author', 'group']) if ((meta[k] || '') === old[k]) meta[k] = signature[k];
    }
    syncFormFromMeta();
    if (editedThisVisit) markDirty();
}

// ------------------------------------------------------------------ the dialog
const PREF_SWITCHES = { 'pref-title': titleAtStart, 'pref-reopen': reopenLast, 'pref-animations': screenEffects, 'pref-sound': soundOn, 'pref-ambience': ambienceOn };

function showPreferences() {
    const dlg = $('prefs-dlg'), old = { ...signature };
    for (const [id, p] of Object.entries(PREF_SWITCHES)) $(id).checked = p.on;
    for (const k of ['author', 'group']) $('pref-' + k).value = signature[k];
    dlg.onclose = () => { if (signature.author !== old.author || signature.group !== old.group) resignPiece(old); };
    dlg.showModal();
    dlg.focus();   // not a text box, so the underlined letters work right away
}

function setupPreferences() {
    const dlg = $('prefs-dlg');
    for (const [id, p] of Object.entries(PREF_SWITCHES)) $(id).addEventListener('change', () => { p.flip(); $(id).checked = p.on; });
    for (const k of ['author', 'group']) {
        $('pref-' + k).addEventListener('input', e => { signature[k] = e.target.value.trim(); writePref('bitpainter.' + k, signature[k]); });
    }
    dlg.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.type === 'text') return;
        const u = [...dlg.querySelectorAll('label u')].find(n => n.textContent.toLowerCase() === e.key.toLowerCase());
        if (!u) return;
        e.preventDefault();   // or the letter lands in the text box it jumps to
        const box = u.closest('label').querySelector('input');
        box.focus();
        if (box.type === 'text') box.select(); else box.click();
    });
}
