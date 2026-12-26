// Startup screens: what each machine shows when you switch it on. The boot intro (transitions.js)
// holds one for a moment, then melts it away. Each is drawn in its machine's own font, colors and
// screen size, and blown up by whole pixels. Machine names are plain text and the little icons are
// our own: no real logos in here (Ben's rule).
const BP_BOOT = (() => {
    const bitsOf = {};
    const fontBits = f => bitsOf[f.sauce] || (bitsOf[f.sauce] = Uint8Array.from(atob(f.data), c => c.charCodeAt(0)));

    // 16x16 icons for the ST-style desktop: # is ink, . is paper, a space lets the desktop through.
    const FLOPPY = [
        '############### ',
        '#..#.......#...#',
        '#..#.....#.#...#',
        '#..#.....#.#...#',
        '#..#.......#...#',
        '#..#########...#',
        '#..............#',
        '#..............#',
        '#.############.#',
        '#.#..........#.#',
        '#.#.########.#.#',
        '#.#..........#.#',
        '#.#.#####....#.#',
        '#.#..........#.#',
        '#.#..........#.#',
        '################'];
    const TRASH = [
        '      ####      ',
        '     #    #     ',
        ' ############## ',
        ' #............# ',
        ' ############## ',
        '  #..........#  ',
        '  #.#..##..#.#  ',
        '  #.#..##..#.#  ',
        '  #.#..##..#.#  ',
        '  #.#..##..#.#  ',
        '  #.#..##..#.#  ',
        '  #.#..##..#.#  ',
        '  #.#..##..#.#  ',
        '  #..........#  ',
        '  ############  ',
        '                '];

    // One per font group. cols x rows is the text screen; border is the frame around it, in the
    // machine's own pixels. draw(p, art) gets the painter below and the opened piece's { font, w, h }.
    const SCREENS = {
        'PC': {
            font: 'IBM VGA 8x16', palette: 'VGA (default)', cols: 80, rows: 25, border: [0, 0], paper: 0, frame: 0,
            draw(p, art) {
                p.lines(1, 1, 7, [
                    [15, 'bitpainter BIOS v1.12.0'],
                    '(C) 1993 X0PTIS Systems',
                    '',
                    'Main Processor : 80486DX2-66',
                    'Memory Test    : 640K OK',
                    `Display        : ${art.font}, 16 colors`,
                    `Canvas         : ${art.w} x ${art.h} cells`,
                    'Charsets       : 7 machines ... OK',
                    '',
                    [15, 'Starting bitpainter...'],
                ]);
            },
        },
        'Amiga': {
            font: 'Amiga Topaz 1', palette: 'Amiga Workbench 1.3', cols: 80, rows: 25, border: [0, 0], paper: 0, frame: 0,
            draw(p) {
                p.rect(0, 0, 640, 18, 7);                                    // the window's title bar
                for (let y = 4; y < 14; y += 3) p.rect(128, y, 472, 1, 0);   // its drag stripes
                p.text(3, 0, 'Startup CLI', 0, 7, 1);
                p.rect(6, 4, 12, 10, 0); p.rect(10, 7, 4, 4, 12);            // close gadget
                p.rect(606, 3, 13, 9, 0); p.rect(622, 5, 13, 9, 0);          // depth gadgets
                p.rect(0, 0, 2, 400, 7); p.rect(638, 0, 2, 400, 7); p.rect(0, 398, 640, 2, 7);
                p.lines(1, 2, 7, [
                    'Bitpainter 68000. Release 1.3',
                    '(C) 1993 X0PTIS. All rites reversed.',
                    '',
                    '512K chip memory, 512K fast memory',
                    '',
                    '1> assign FONTS: df0:fonts',
                    '1> bitpainter',
                ]);
                p.block(1, 9, 12);
            },
        },
        'C64': {
            font: 'C64 PETSCII unshifted', palette: 'C64 (Pepto)', cols: 40, rows: 25, border: [32, 36], paper: 6, frame: 14,
            draw(p) {
                p.lines(0, 1, 14, [
                    '    **** COMMODORE 64 BASIC V2 ****',
                    '',
                    ' 64K RAM SYSTEM  38911 BASIC BYTES FREE',
                    '',
                    'READY.',
                    'LOAD"BITPAINTER",8,1',
                    '',
                    'SEARCHING FOR BITPAINTER',
                    'LOADING',
                    'READY.',
                    'RUN',
                ]);
                p.block(0, 12, 14);
            },
        },
        'Atari ST': {
            font: 'Atari ST 8x8', palette: 'Atari ST', cols: 40, rows: 25, border: [0, 0], paper: 2, frame: 2,
            draw(p) {
                const INK = 15, PAPER = 0;
                p.rect(0, 0, 320, 10, PAPER); p.rect(0, 10, 320, 1, INK);
                p.text(2, 0, 'Desk  File  View  Options', INK, null, 1);
                const label = (col, row, s) => { p.rect(col * 8 - 1, row * 8 - 1, s.length * 8 + 2, 9, PAPER); p.text(col, row, s, INK); };
                p.icon(28, 24, FLOPPY, INK, PAPER); label(1, 6, 'DISK A');
                p.icon(28, 64, FLOPPY, INK, PAPER); label(1, 11, 'DISK B');
                p.icon(28, 160, TRASH, INK, PAPER); label(2, 23, 'TRASH');
                p.rect(87, 23, 210, 130, INK); p.rect(88, 24, 208, 128, PAPER);   // an open window
                p.rect(88, 34, 208, 1, INK); p.rect(88, 46, 208, 1, INK);
                p.rect(98, 24, 1, 10, INK); p.rect(91, 27, 4, 4, INK);
                p.text(22, 3, 'A:\\X0PTIS\\', INK, null, 1);
                p.text(12, 4, '47104 bytes in 3 items.', INK, null, 4);
                p.text(13, 7, 'BITPAINT PRG   42240', PAPER, INK);
                p.text(13, 9, 'GREETZ   TXT    3712', INK);
                p.text(13, 11, 'README   1ST    1152', INK);
            },
        },
        'Atari 8-bit': {
            font: 'Atari ATASCII', palette: 'Atari 8-bit', cols: 40, rows: 24, border: [16, 16], paper: 1, frame: 0,
            draw(p) {
                p.lines(2, 0, 9, [
                    '',
                    'READY',
                    'POKE 710,148',
                    '',
                    'READY',
                    'RUN "D:BITPAINT.BAS"',
                ]);
                p.block(2, 6, 9);
            },
        },
        'Apple II': {
            font: 'Apple II', palette: 'Apple II', cols: 40, rows: 24, border: [14, 12], paper: 0, frame: 0,
            draw(p) {
                p.text(16, 0, 'APPLE II', 15);
                p.lines(0, 3, 15, [
                    'X0PTIS DOS 3.3   SLOT 6, DRIVE 1',
                    '',
                    '48K OK',
                    '',
                    ']BRUN BITPAINTER',
                ]);
                p.block(0, 9, 15);
            },
        },
        'ZX Spectrum': {
            font: 'ZX Spectrum', palette: 'ZX Spectrum', cols: 32, rows: 24, border: [32, 24], paper: 7, frame: 7,
            draw(p) { p.text(0, 23, '\u00a9 1993 X0PTIS Research Ltd', 0); },
        },
    };

    /** The screen at the machine's own resolution, border included. */
    function native(def, art) {
        const f = BP_FONTS[def.font], colors = PALETTES[def.palette], bits = fontBits(f), map = uniMap(def.font);
        const [bx, by] = def.border, c = document.createElement('canvas');
        c.width = def.cols * f.w + bx * 2; c.height = def.rows * f.h + by * 2;
        const ctx = c.getContext('2d');
        const rect = (x, y, w, h, color) => { ctx.fillStyle = colors[color]; ctx.fillRect(bx + x, by + y, w, h); };
        ctx.fillStyle = colors[def.frame]; ctx.fillRect(0, 0, c.width, c.height);
        rect(0, 0, def.cols * f.w, def.rows * f.h, def.paper);
        const p = {
            rect,
            /** Text at a cell, on its own background if bg is given; dy nudges it down by pixels. */
            text(col, row, s, fg, bg = null, dy = 0) {
                [...s].forEach((ch, i) => {
                    const code = map.get(ch) ?? map.get(ch.toUpperCase());
                    const x = (col + i) * f.w, y = row * f.h + dy;
                    if (col + i >= def.cols) return;
                    if (bg != null) rect(x, y, f.w, f.h, bg);
                    if (code == null) return;
                    for (let gy = 0; gy < f.h; gy++) for (let gx = 0; gx < f.w; gx++) {
                        if (bits[code * f.h + gy] & (0x80 >> gx)) rect(x + gx, y + gy, 1, 1, fg);
                    }
                });
            },
            /** Lines of text from a cell down; a line can be [color, text]. */
            lines(col, row, fg, list) {
                list.forEach((l, i) => (Array.isArray(l) ? p.text(col, row + i, l[1], l[0]) : p.text(col, row + i, l, fg)));
            },
            /** A solid block cursor. */
            block(col, row, fg) { rect(col * f.w, row * f.h, f.w, f.h, fg); },
            icon(x, y, art, ink, paper) {
                art.forEach((line, dy) => [...line].forEach((d, dx) => { if (d !== ' ') rect(x + dx, y + dy, 1, 1, d === '#' ? ink : paper); }));
            },
        };
        def.draw(p, art);
        return c;
    }

    /** A machine's startup screen on a w x h canvas: as big as fits in whole pixels, centered, with the
     *  border color out to the edges. Where even 1x doesn't fit, the top left shows. */
    function screen(machine, w, h, art) {
        const def = SCREENS[machine] || SCREENS.PC, src = native(def, art), [bx, by] = def.border;
        const iw = src.width - bx * 2, ih = src.height - by * 2;
        let s = Math.max(1, Math.floor(Math.min(w / iw, h / ih)));     // the border may run off the edges, the text may not
        // no room left for a border: go a size smaller to show it, unless that makes the text tiny
        if (s >= 3 && (w - iw * s < bx * s || h - ih * s < by * s)) s--;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = PALETTES[def.palette][def.frame]; ctx.fillRect(0, 0, w, h);
        const x = Math.max(0, Math.floor((w - iw * s) / 2)), y = Math.max(0, Math.floor((h - ih * s) / 2));
        ctx.drawImage(src, x - bx * s, y - by * s, src.width * s, src.height * s);
        return c;
    }
    return { screen, machines: Object.keys(SCREENS) };
})();
