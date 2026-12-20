// Canvas intro transitions: the art arrives with a little demoscene flourish when the page loads,
// after the welcome screen, and when a demo or file is opened. A random one plays each time.
//
// They draw on a throwaway canvas laid exactly over the real screen canvas (same size, same device
// pixels), copying pieces of the finished picture, and remove it when done. The real canvas is never
// touched, so editing, snapping and pixel-exactness are unaffected.
const BP_TRANSITIONS = (() => {
    const ease = t => 1 - Math.pow(1 - t, 3);
    const clamp01 = t => Math.max(0, Math.min(1, t));
    // A small seeded random, so each cell keeps its own timing for the whole run.
    const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    /** Glyph rain: every character cell drops in from above, column by column, and lands in place. */
    function rain(g) {
        const { ctx, src, cols, rows, cw, ch } = g, r = rng(7 + (Math.random() * 1e6) | 0);
        const colDelay = Array.from({ length: cols }, () => r() * 0.45);
        const cells = [];
        for (let y = rows - 1; y >= 0; y--) for (let x = 0; x < cols; x++) {
            // the bottom row lands first, so the picture stacks up like falling letters
            cells.push({ x, y, start: colDelay[x] + (rows - 1 - y) * 0.012 + r() * 0.08, fall: 0.16 + r() * 0.08 });
        }
        return {
            duration: 1.25,
            frame(t) {
                ctx.fillStyle = '#000'; ctx.fillRect(0, 0, g.w, g.h);
                for (const c of cells) {
                    const p = (t - c.start) / c.fall;
                    if (p <= 0) continue;
                    const q = clamp01(p), dy = (1 - q * q) * (c.y + 3) * ch;       // accelerates like a drop
                    ctx.drawImage(src, c.x * cw, c.y * ch, cw, ch, c.x * cw, c.y * ch - dy, cw, ch);
                    if (p < 1.25) {                                                // a short flash as it lands
                        ctx.globalAlpha = 0.55 * (1 - clamp01(p - 0.25)); ctx.fillStyle = '#cfffd8';
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.fillRect(c.x * cw, c.y * ch - dy, cw, ch);
                        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
                    }
                }
            },
        };
    }

    /** Splashes on a pond: a few drops land and their rings uncover the picture as they spread. */
    function ripple(g) {
        const { ctx, src, cols, rows, cw, ch } = g, r = rng((Math.random() * 1e6) | 0);
        const aspect = ch / cw;                                         // distances in cell-widths
        const drops = [{ x: cols * (0.3 + r() * 0.4), y: rows * (0.3 + r() * 0.4), at: 0 }];
        for (let i = 0; i < 2; i++) drops.push({ x: r() * cols, y: r() * rows, at: 0.18 + i * 0.16 + r() * 0.1 });
        const reach = Math.hypot(cols, rows * aspect), speed = reach / 0.8;  // the first ring crosses it all in 0.8 s
        return {
            duration: 1.3,
            frame(t) {
                ctx.fillStyle = '#000'; ctx.fillRect(0, 0, g.w, g.h);
                for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
                    let shown = false, wave = 0;
                    for (const d of drops) {
                        if (t < d.at) continue;
                        const rad = (t - d.at) * speed, dist = Math.hypot(x + 0.5 - d.x, (y + 0.5 - d.y) * aspect);
                        if (dist <= rad) shown = true;
                        const band = rad - dist;                                // >0 inside, the crest near 0
                        if (band > -1 && band < 4) wave = Math.max(wave, Math.cos(band / 4 * Math.PI / 2) * (1 - clamp01((t - d.at) / 1.1)));
                    }
                    if (!shown) continue;
                    const lift = Math.round(wave * ch * 0.35);                  // the crest bobs the letters up
                    ctx.drawImage(src, x * cw, y * ch, cw, ch, x * cw, y * ch - lift, cw, ch);
                    if (wave > 0.05) {
                        ctx.globalAlpha = wave * 0.5; ctx.fillStyle = '#bfefff';
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.fillRect(x * cw, y * ch - lift, cw, ch);
                        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
                    }
                }
            },
        };
    }

    /** Screen melt: the old picture drips off the bottom in uneven strips, the new one behind it. */
    function melt(g) {
        const { ctx, src, old, cw } = g, r = rng((Math.random() * 1e6) | 0);
        const sw = Math.max(2, Math.round(cw / 4));                        // strip width: a quarter of a cell
        const n = Math.ceil(g.w / sw), offs = [];
        let o = r() * 0.2;
        for (let i = 0; i < n; i++) { o = Math.max(0, Math.min(0.32, o + (r() - 0.5) * 0.06)); offs.push(o); }  // neighbours stay close
        return {
            duration: 1.35,
            frame(t) {
                ctx.drawImage(src, 0, 0);
                for (let i = 0; i < n; i++) {
                    const p = clamp01((t - offs[i]) / 1.0), dy = Math.round(ease(p * p) * g.h);
                    if (dy >= g.h) continue;
                    const x = i * sw;
                    if (old) ctx.drawImage(old, x, 0, sw, g.h - dy, x, dy, sw, g.h - dy);
                    else { ctx.fillStyle = '#000'; ctx.fillRect(x, dy, sw, g.h - dy); }
                }
            },
        };
    }

    const KINDS = { rain, ripple, melt };
    let running = null;

    /** Plays a transition over `screen` (the real screen canvas). kind: 'rain' | 'ripple' | 'melt'.
     *  old: an optional canvas with the picture that was there before (the melt drips it away). */
    function play(kind, { screen, cols, rows, cw, ch, old }) {
        stop();
        const fx = document.createElement('canvas');
        fx.width = screen.width; fx.height = screen.height;
        fx.className = 'fx';
        Object.assign(fx.style, { position: 'absolute', left: 0, top: 0, width: screen.style.width, height: screen.style.height, pointerEvents: 'none', imageRendering: 'pixelated' });
        screen.after(fx);
        const ctx = fx.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const g = { ctx, src: screen, old, cols, rows, cw, ch, w: fx.width, h: fx.height };
        const anim = KINDS[kind](g);
        const t0 = performance.now();
        running = { fx, raf: 0 };
        const tick = now => {
            const t = (now - t0) / 1000;
            if (t >= anim.duration) return stop();
            anim.frame(t);
            running.raf = requestAnimationFrame(tick);
        };
        anim.frame(0);
        running.raf = requestAnimationFrame(tick);
    }
    function stop() {
        if (!running) return;
        cancelAnimationFrame(running.raf);
        running.fx.remove();
        running = null;
    }
    return { play, stop, kinds: Object.keys(KINDS), get running() { return !!running; } };
})();
