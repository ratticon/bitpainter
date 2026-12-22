# bitpainter

### The text-mode art studio for the modern age

Remember when 16 colors and 256 characters were all an artist needed to stop people in their tracks? Bitpainter brings that power to your web browser. It's a real ANSI and ASCII paint program, built from the same fonts and colors that lit up DOS screens, Amiga workbenches and C64 monitors.

Load it up, grab the brush, and paint, one glorious character cell at a time.

**[▶ Launch bitpainter now](https://ratticon.github.io/bitpainter/)**: no install, no disks, no waiting. It even keeps working offline.

![Bitpainter v1.0 with the CRiMZ0N HEYZ demo](docs/screenshot.png)

## New in version 1.0

Version 1.0 is the big one. The whole studio has been rebuilt from the ground up:

- three machines in one: PC, Amiga and Commodore 64 fonts and character sets
- a brand new toolbar of pixel-art tool tiles that wear your paint color
- spraycan, brush sizes, and pop-out options for every tool
- BIG block letters, eLiTE cASE, 1337 5p34k and drop shadows for the text tool
- a glyph picker with a magnifier that glides alongside as you hunt
- a 1× preview you can float or dock, and click to jump anywhere in your piece
- Photoshop-style panning with the space bar
- a canvas that is pixel-perfect at every zoom, at every display scaling, at every window size, and opens at the biggest zoom that fits your screen
- patterned fills: stripes, checkers, dots, rings and dithered ░▒▓ shades
- FULL STEREO-FREE SOUND: an AT power switch, fan and hard disk spin-up and a POST beep when you start, an IBM Model M clack on every key, an IntelliMouse click on every click, hard disk chatter when you save and floppy seeks when you export. After the boot the machine keeps humming quietly behind the case. Synthesized live, no samples. The welcome screen asks whether to power on with sound or silently, the speaker in the corner has the volume and mute, and it all remembers your choice. Click the spinning case fan to switch the hum on or off.
- a blinking block cursor in your browser tab, so you can always find your way back to the studio
- DEMOSCENE ENTRANCES: every picture you open arrives a different way, picked at random: glyph rain, characters rippling on a pond, a screen melt, a 2400 baud ANSI download, a fizzle fade, a mosaic that sharpens, or interlaced venetian blinds. No flashes, and reduced-motion settings skip them.

Fixes and smaller changes since then are listed in the [changelog](CHANGELOG.md).

## Three computers. One program.

Bitpainter doesn't just look like an old machine. It *becomes* one. Pick a font and you switch the whole studio over:

- **PC (DOS).** The genuine IBM VGA 8×16 character set, plus PS/2, EGA 8×14 and CGA 8×8. All 256 CP437 characters are at your fingertips: block shades, box lines, the works.
- **Amiga.** Topaz, MicroKnight, P0T-NOoDLE and mOsOul, with the Amiga's own character set. Overlines, slashes and dots line up exactly the way the ASCII art groups drew them.
- **Commodore 64.** The real PETSCII character ROM in 8×8 cells, reverse video included, in the colors of a real C64.

Open an old `.ans` file and Bitpainter reads its SAUCE record and switches to the right machine for you. Change machines halfway through a piece and it will convert your art, character by character and color by color.

## A full toolbox, ready for action

- **Brush.** Paint any glyph in 1×1, 2×2 or 3×3. Its bristles even turn your foreground color.
- **Spraycan.** Hold it down and watch the shading build up, ░ to ▒ to ▓ to █.
- **Half-block.** Doubles your vertical resolution to chunky 80×60 "pixels" made from ▀▄█.
- **Text.** Click and type. F1–F10 drop in the classic block set ░ ▒ ▓ █ ▀ ▄ ▌ ▐ ■ ·. Flip on BIG block letters for instant headlines, force UPPER, lower or eLiTE cASE, flip the 1337 5p34k switch to type like a real BBS kid (kewl warez, d00d. n0 l4m3rz.), and add a drop shadow in one click.
- **Line and Rectangle.** Rectangles come with single ┌─┐ or double ╔═╗ borders, solid blocks, fills, and sparkling scene-style crop marks.
- **Glyph picker.** All 256 characters on one sheet, with a magnifier that slides alongside so you can see every pixel before you pick.
- **Flood fill and eyedropper.** Fill an area solid or with a pattern: stripes ═ ║ ╱ ╲, checker, dots, grid, crosshatch, rings, scatter, or a dithered ░▒▓ shade that fades out from where you click. A live preview shows it in your colors. Or pick up any glyph and color straight off the canvas.
- **500 levels of undo.** Experiment fearlessly. Palette changes undo too.

## Color that pops

Nineteen hand-tuned 16-color palettes come in the box:

- classic VGA and the Windows console
- green and amber phosphor
- Neon night, Blood and Ice
- the real C64 and Amiga Workbench colors
- a set of scene duotones based on the palettes the ANSI and ASCII art groups actually used

Shift-click any swatch to mix your own color. Bright backgrounds use iCE color, just like the pros.

## See the big picture

- **Pixel-perfect at any zoom.** Zoom from 1× to 8× and every font pixel lands on a whole screen pixel, even on scaled laptop displays. No blur, no fuzz, no moiré.
- **1× preview window.** See your piece at actual size while you work up close. Float it anywhere or dock it at the top of the side panel, and click it to jump there.
- **Fits your screen.** The editor opens at the biggest zoom that fits your monitor, with the canvas centered, so you're painting from the first second.
- **Five demo artworks.** CRiMZ0N HEYZ, a blood-red circuit-board logo that greets you at power-on, a drippy death-metal gothic title in the Amiga's P0T-NOoDLE font, a BBS login screen, a graffiti wall and an elite NFO show off what the studio can do.

## Take your art anywhere

- **`.ans`** with a full SAUCE record (title, author, group, font), ready for ANSI viewers and art archives.
- **`.html`** as real, selectable text in a pixel-exact webfont. Drop it straight into a web page.
- **`copy <pre>`** for pasting into a static site.
- **`.png`** at 1–4× with razor-sharp pixels.
- **`.txt`** in plain UTF-8, and **`.json`** to save your work in progress.

Your work is autosaved as you paint. Close the tab, come back tomorrow, and "last session" in the file menu picks up where you left off.

## Old soul, new engine

The artists of the 80s and 90s worked inside hard limits, and that's half the charm. Bitpainter keeps the limits and loses the hassle:

- it runs in any modern browser, on any platform, with no install
- it handles mouse, keyboard and scroll wheel
- you can drag and drop files straight onto the page
- it's plain HTML and JavaScript with no build step, so you can open `index.html` and start painting

## System requirements

| | |
| --- | --- |
| Computer | a real piece of desktop heavy metal with a mouse and a keyboard |
| Memory | a few megabytes |
| Disk drives | none |
| Modem | optional, only needed for the first visit |
| Imagination | lots |

So-called "smart phones" need not apply. Bitpainter is built for the full man-mouse-machine interface: two hands, 101 keys and a rodent with buttons. It will open on a pocket telephone, but painting with your thumb is like doing calligraphy with a baguette.

## Quick reference: keys

| key | action |
| --- | --- |
| B H T L R S F I | brush, half-block, text, line, rect, spray, fill, pick |
| 1 2 3 | brush or spray size, fill pattern spacing |
| click the current tool again | fold its options out of the way |
| Alt+click | pick glyph and colors from a cell (any tool) |
| right-click | erase (brush/line/rect/fill), or paint the bg color (half-block) |
| F1–F10 | select a block glyph, or type it in text mode |
| X | swap fg/bg |
| `[` `]` / `{` `}` | previous/next fg / bg color |
| G | toggle grid |
| P | toggle 1× preview |
| + / - or mouse wheel over the canvas | zoom (or the - 1× + buttons in the corner; the middle one goes back to 1×) |
| Space + drag, or middle-drag | pan around the canvas (there's room to slide it out from under the tool options at any zoom) |
| Ctrl+Z, Ctrl+Y | undo, redo |
| Ctrl+S | save .json |
| Esc | open the menus (then arrows, Enter, and Esc to go back) |
| Text mode | type, arrows, Enter (returns to the start column), Backspace, Esc to leave |

## Putting your art on the web

Export `.html` and copy two things from it: the `<style>` block and the `<pre class="bitpainter">`.
Then host `fonts/bitpainter-vga.woff2` and point the `@font-face` `src` at it. (The exported file inlines the font as a data URL, so it also works on its own.)
At `font-size: 16px; line-height: 16px` every glyph is exactly 8×16 pixels, so box-drawing and block characters join up seamlessly.
On scaled displays (Windows 125%/150%, phones) the exported CSS bumps the size up so each font pixel is a whole number of screen pixels, and a tiny script snaps the art to the pixel grid. Without that, dithered blocks like ░ show moiré.

## Files

```
index.html          the app
CHANGELOG.md        what changed in each version
css/bitpainter.css
js/app.js           editor: rendering, tools, input, UI
js/menu.js          the menu bar
js/icons.js         the toolbar's pixel tiles
js/sound.js         the sound card: every effect synthesized live with Web Audio
js/transitions.js   the demoscene entrances
js/debug.js         ?debug diagnostics for bug reports
js/demos.js         the demo artworks (generated by tools/demo-art/build.py)
js/formats.js       document model + .json/.ans/.txt/.html (no DOM, testable in Node)
js/cp437.js         CP437 <-> Unicode table
js/charsets.js      Unicode tables for CP437, Amiga ISO-8859-1 and C64 PETSCII (generated)
js/glyphnames.js    official Unicode names of the glyphs (generated)
js/palettes.js      themed 16-color palettes
js/fonts.js         bitmap fonts: PC, Amiga and C64 (raw rows, base64, generated)
js/webfont.js       a generated woff2 per font, base64 (for the UI and .html export)
fonts/              bitpainter-vga.woff2 / .ttf, the webfont as files; NOTICE.md for the bundled fonts
tools/fonts/        build_fonts.py: rebuilds charsets.js, glyphnames.js, fonts.js and webfont.js from the original fonts
tools/demo-art/     the demo artworks: generator scripts and hand-finished .json pieces
favicon.png         the tab icon (favicon-off.png is its blink)
docs/               the README screenshot
tests/              node tests/formats.test.js
legacy/             bitpainter v0.7 (the traced-bitmap version) and prototypes
samples/            test drawings from v0.7
```

## Credits

Bitpainter stands on other people's work. Thank you to:

- **IBM** for the original VGA (`VGA8.F16`) and PS/2 Model 30 (`PS2OLD8.F16`) 8x16 character ROM fonts, and **VileR** ([int10h.org](https://int10h.org/)) for dumping and collecting them in the [VGA text-mode font collection](https://github.com/viler-int10h/vga-text-mode-fonts). That collection has no license file; VileR's notes say that, as far as he could determine, distributing these plain bitmap fonts doesn't violate any copyright. The bitmaps are embedded in `js/fonts.js`, and the "Bitpainter VGA" webfont in `fonts/` and `js/webfont.js` is generated from the VGA one, one square per pixel. If you want polished TrueType versions of these fonts, use VileR's [Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/) (CC BY-SA 4.0); it isn't included here.
- **dMG of [Trueschool](https://www.trueschool.se)** for the Amiga bitmap fonts (Topaz, MicroKnight, P0T-NOoDLE, mOsOul), taken from the [libansilove](https://github.com/ansilove/libansilove) font headers (© Stefan Vogt, Brian Cassidy and Frederic Cambus, BSD 2-clause; license text in `fonts/NOTICE.md`). Topaz itself is the Amiga system font from Commodore.
- **Commodore** for the C64 character ROM, taken from [Petmate](https://github.com/nurpax/petmate) by Janne Hellsten (MIT; license text in `fonts/NOTICE.md`). The "C64 (Pepto)" colors are Philip "Pepto" Timmermann's measurements of a real C64.
- **John Zaitseff** for the [ZAP Linux console fonts](https://zap.org.au/projects/console-fonts-zap) (© John Zaitseff, GNU GPL v3 or later). The glyph bitmaps in `legacy/bitsets/zap-vga16` and `legacy/bitsets/zap-ext-vga16` were traced from those fonts for bitpainter v0.7, so they stay under the GPL; see `legacy/bitsets/NOTICE.md`. The current editor doesn't use them.
- The CP437 artists, ANSI and ASCII groups, and BBS scene whose work inspired this. The demo pieces under file, open demo are original, made by the scripts in `tools/demo-art`, and CRiMZ0N HEYZ and the Gothic piece were finished by hand in Bitpainter by ratticon; the crew, board and handle names in them are invented, apart from ratticon's own handle and group, X0PTIS.
- **ratticon** for the sound design: the power-on, Model M, IntelliMouse, hard disk, floppy and system sounds are all synthesized live in `js/sound.js`, with no samples.

## License

Bitpainter is free software: you can redistribute it and/or modify it under the terms of the [GNU General Public License](LICENSE), version 3 or (at your option) any later version. It comes WITHOUT ANY WARRANTY. The bundled font bitmaps (IBM, Amiga, C64) and the ZAP-derived legacy glyphs keep the terms described under Credits.
