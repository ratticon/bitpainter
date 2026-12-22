// Canvas intro transitions: the art arrives with a little demoscene flourish when the page loads,
// after the welcome screen, and when a demo or file is opened. A random one plays each time.
//
// They draw on a throwaway canvas laid exactly over the real screen canvas (same size, same device
// pixels), copying pieces of the finished picture, and remove it when done. No flashes: Ben's rule. The real canvas is never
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
                }
            },
        };
    }

    /** Drops on a pond: the picture spreads out from where each drop lands, and the characters
     *  themselves bob and sway on the rings of waves, which settle as they travel. */
    function ripple(g) {
        const { ctx, src, cols, rows, cw, ch } = g, r = rng((Math.random() * 1e6) | 0);
        const aspect = ch / cw;                                         // distances in cell-widths
        const drops = [{ x: cols * (0.35 + r() * 0.3), y: rows * (0.35 + r() * 0.3), at: 0 }];
        for (let i = 0; i < 2; i++) drops.push({ x: r() * cols, y: r() * rows, at: 0.12 + i * 0.12 + r() * 0.06 });
        const reach = Math.hypot(cols, rows * aspect), speed = reach / 0.55;
        const WAVE = 7;                                                 // cell-widths from one crest to the next
        return {
            duration: 1.0,
            frame(t) {
                t = Math.floor(t * 15) / 15;                                   // 15 frames a second
                ctx.fillStyle = '#000'; ctx.fillRect(0, 0, g.w, g.h);
                for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
                    let shown = false, dx = 0, dy = 0;
                    for (const d of drops) {
                        if (t < d.at) continue;
                        const age = t - d.at, rad = age * speed;
                        const vx = x + 0.5 - d.x, vy = (y + 0.5 - d.y) * aspect, dist = Math.hypot(vx, vy) || 1;
                        if (dist > rad) continue;
                        shown = true;
                        const behind = rad - dist;                              // how far the front has passed
                        // a train of waves behind the front, fading with age and with distance from the front
                        const amp = Math.exp(-behind / (WAVE * 1.6)) * Math.max(0, 1 - age / 0.95);
                        const h = Math.sin(behind / WAVE * 2 * Math.PI) * amp;
                        dx += vx / dist * h * cw * 0.45;                        // sway along the ring's radius
                        dy += vy / dist * h * ch * 0.3 - h * ch * 0.25;         // and bob up on the crest
                    }
                    if (!shown) continue;
                    const qx = cw / 4, qy = ch / 4;                                // move in coarse steps, like the old
                    ctx.drawImage(src, x * cw, y * ch, cw, ch, x * cw + Math.round(dx / qx) * qx, y * ch + Math.round(dy / qy) * qy, cw, ch);
                }
            },
        };
    }

    /** Screen melt: the old picture drips off the bottom in uneven strips, the new one behind it. */
    function melt(g) {
        const { ctx, src, old, cw } = g, hold = g.hold || 0, r = rng((Math.random() * 1e6) | 0);
        const sw = Math.max(2, Math.round(cw / 4));                        // strip width: a quarter of a cell
        const n = Math.ceil(g.w / sw), offs = [];
        let o = r() * 0.2;
        for (let i = 0; i < n; i++) { o = Math.max(0, Math.min(0.32, o + (r() - 0.5) * 0.06)); offs.push(o); }  // neighbours stay close
        return {
            duration: 1.35 + hold,
            frame(t) {
                t -= hold;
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

    /** Power-on: a machine's startup screen (old, see bootscreens.js) draws in from the top over what was
     *  there before (under), stays for the rest of the hold, then melts away. */
    function boot(g) {
        const { ctx, old, under, hold } = g, away = melt(g), DRAW = 0.25, STEPS = 25;
        return {
            duration: away.duration,
            frame(t) {
                if (t >= hold) return away.frame(t);
                const h = Math.round(g.h * Math.min(STEPS, Math.floor(t / DRAW * STEPS)) / STEPS);
                if (under) ctx.drawImage(under, 0, 0);
                else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, g.w, g.h); }
                if (h > 0) ctx.drawImage(old, 0, 0, g.w, h, 0, 0, g.w, h);
            },
        };
    }

    /** Baud-rate draw: the art streams in cell by cell, left to right and top to bottom, like an ANSI
     *  coming down a modem, with the cursor riding along at the end. */
    function baud(g) {
        const { ctx, src, cols, rows, cw, ch } = g, total = cols * rows, T = 1.4;
        return {
            duration: T + 0.1,
            frame(t) {
                const n = Math.min(total, Math.floor(total * clamp01(t / T)));
                ctx.fillStyle = '#000'; ctx.fillRect(0, 0, g.w, g.h);
                const full = Math.floor(n / cols), part = n % cols;
                if (full) ctx.drawImage(src, 0, 0, g.w, full * ch, 0, 0, g.w, full * ch);
                if (part) ctx.drawImage(src, 0, full * ch, part * cw, ch, 0, full * ch, part * cw, ch);
                if (n < total) { ctx.fillStyle = '#aaa'; ctx.fillRect(part * cw, full * ch + ch * 0.8, cw, Math.max(1, ch * 0.12)); }
            },
        };
    }

    /** Fizzle fade: the cells turn up in a scattered order until the whole picture is there. */
    function fizzle(g) {
        const { ctx, src, cols, rows, cw, ch } = g, r = rng((Math.random() * 1e6) | 0), T = 1.1;
        const order = Array.from({ length: cols * rows }, (_, i) => i);
        for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        let drawn = 0;
        return {
            duration: T + 0.05,
            frame(t) {
                if (t === 0) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, g.w, g.h); drawn = 0; }
                const n = Math.min(order.length, Math.floor(order.length * clamp01(t / T)));
                for (; drawn < n; drawn++) {                                  // only the new cells each frame
                    const x = order[drawn] % cols, y = (order[drawn] / cols) | 0;
                    ctx.drawImage(src, x * cw, y * ch, cw, ch, x * cw, y * ch, cw, ch);
                }
            },
        };
    }

    /** Mosaic: big chunky blocks that sharpen, step by step, into the full detail. */
    function mosaic(g) {
        const { ctx, src, cw } = g, small = document.createElement('canvas'), sctx = small.getContext('2d');
        const sizes = [];
        for (let b = cw * 8; b >= 2; b = Math.round(b / 2)) sizes.push(b);
        const STEP = 0.16;
        return {
            duration: sizes.length * STEP + 0.05,
            frame(t) {
                const b = sizes[Math.min(sizes.length - 1, Math.floor(t / STEP))];
                const w = Math.ceil(g.w / b), h = Math.ceil(g.h / b);
                if (small.width !== w || small.height !== h) { small.width = w; small.height = h; }
                sctx.imageSmoothingEnabled = true;                              // average each block's colour
                sctx.drawImage(src, 0, 0, w * b, h * b, 0, 0, w, h);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(small, 0, 0, w, h, 0, 0, w * b, h * b);
            },
        };
    }

    /** Venetian blinds, interlaced: the even character rows open down like slats, then the odd ones. */
    function blinds(g) {
        const { ctx, src, rows, ch } = g, OPEN = 0.28, PASS = 0.55;
        const at = y => (y % 2 ? PASS : 0) + (Math.floor(y / 2) / Math.ceil(rows / 2)) * (PASS - OPEN / 2);
        return {
            duration: PASS * 2 + 0.05,
            frame(t) {
                ctx.fillStyle = '#000'; ctx.fillRect(0, 0, g.w, g.h);
                for (let y = 0; y < rows; y++) {
                    const h = Math.round(ease(clamp01((t - at(y)) / OPEN)) * ch);
                    if (h > 0) ctx.drawImage(src, 0, y * ch, g.w, h, 0, y * ch, g.w, h);
                }
            },
        };
    }

    /** No entrance takes longer than this (Ben); longer ones are played faster. A held startup screen is extra. */
    const MAX = 1.0;

    const KINDS = { rain, ripple, melt, boot, baud, fizzle, mosaic, blinds };
    let running = null;

    /** Plays a transition over `screen` (the real screen canvas). kind: one of BP_TRANSITIONS.kinds.
     *  old: an optional canvas with the picture that was there before (the melt drips it away),
     *  or the startup screen for boot; under: what the startup screen draws in over;
     *  hold: seconds to show it before it starts to go. */
    function play(kind, { screen, cols, rows, cw, ch, old, under, hold }) {
        stop();
        if (!KINDS[kind]) return;
        const fx = document.createElement('canvas');
        fx.width = screen.width; fx.height = screen.height;
        fx.className = 'fx';
        Object.assign(fx.style, { position: 'absolute', left: screen.style.left || 0, top: screen.style.top || 0, width: screen.style.width, height: screen.style.height, pointerEvents: 'none', imageRendering: 'pixelated' });
        screen.after(fx);
        const ctx = fx.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const g = { ctx, src: screen, old, under, hold, cols, rows, cw, ch, w: fx.width, h: fx.height };
        const anim = KINDS[kind](g), lead = hold || 0;
        const speed = Math.max(1, (anim.duration - lead) / MAX);
        const total = lead + (anim.duration - lead) / speed;
        const at = t => (t < lead ? t : lead + (t - lead) * speed);   // wall clock to the animation's clock
        const t0 = performance.now();
        running = { fx, raf: 0 };
        const tick = now => {
            const t = Math.max(0, (now - t0) / 1000);   // a frame time can be a hair before t0
            if (t >= total) return stop();
            anim.frame(at(t));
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
