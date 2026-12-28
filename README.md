# bitpainter

### The text-mode art studio for the modern age

Remember when 16 colors and 256 characters were all an artist needed to stop people in their tracks? Bitpainter brings that power to your web browser. It's a real ANSI and ASCII paint program, built from the same fonts and colors that lit up DOS screens, Amiga workbenches, C64 monitors and a bedroom full of other machines.

Load it up, grab the brush, and paint, one glorious character cell at a time.

**[▶ Launch bitpainter now](https://bitpainter.app/)**: no install, no disks, no waiting. It even keeps working offline.

![Bitpainter as it opens: a logo to color in, an empty box for your tag, and the 1× preview docked in the side panel](docs/screenshot.png)

## What's new

The studio keeps growing. Fresh out of the box:

- **INSERT COIN.** A title screen worthy of the arcade, one of seventeen, greets you at startup (edit, preferences turns it off; phones get their own, made for an upright screen), then melts away to a canvas that's begging to be scribbled on. Color in the logo (on a phone, a big b), leave your tag in the box, make a mess.
- **Four more machines.** The Atari ST, the 8-bit Ataris, the Apple II and the ZX Spectrum join the PC, the Amiga and the Commodore 64. That makes SEVEN computers in one browser tab.
- **Real menus.** File, edit, view and help sit in the title bar, just like the paint programs of old. Tap Esc and drive them from the keyboard.
- **Canvas setup.** Pick a size off the rack: one screen, a tall scroller, a FILE_ID.DIZ, or the text screens of DOS, the Amiga, Commodore, Atari and friends. A machine's size brings its font along.
- **Every glyph has a name.** Point at one in the glyph picker and read its official Unicode name, like "box drawings light vertical and left".
- **Tool options in one bar.** They sit in a slim bar under the menus instead of popping out over your art. Fill patterns and rectangle styles open as a gallery of samples in your own glyph and colors.
- **More room for your art.** The 1× preview starts docked, out of the way, and the side panel folds down to a slim bar with one click on the tab at its edge.
- **Six new demos.** A bouncing ball, a cracktro, a row of bombs, a mountain, a dungeon and a tape loading screen, each in its own machine's font and colors.

Every fix and change is listed in the [changelog](CHANGELOG.md).

## Seven computers. One program.

Bitpainter doesn't just look like an old machine. It *becomes* one. Twenty fonts are built in. Pick one and you switch the whole studio over, character set, F-keys and all:

- **PC (DOS).** The genuine IBM VGA 8×16 character set, plus PS/2, EGA 8×14 and CGA 8×8. All 256 CP437 characters are at your fingertips: block shades, box lines, the works.
- **Amiga.** Topaz, MicroKnight, P0T-NOoDLE and mOsOul, with the Amiga's own character set. Overlines, slashes and dots line up exactly the way the ASCII art groups drew them.
- **Commodore 64.** The real PETSCII character ROM in 8×8 cells, reverse video included, in the colors of a real C64.
- **Atari ST.** The 8×16 and 8×8 system fonts, black on a bright white screen.
- **Atari 8-bit.** ATASCII, with its chunky graphics characters and reverse video, in light blue on blue.
- **Apple II.** The Apple II and IIe in genuine 7 pixel wide letters, with reverse video, the lo-res colors, and MouseText on the IIe.
- **ZX Spectrum.** The 8×8 font, the block graphics and all the BRIGHT colors.

Open an old `.ans` file and Bitpainter reads its SAUCE record and switches to the right font for you. Change machines halfway through a piece and it will convert your art, character by character and color by color.

## A full toolbox, ready for action

- **Select.** Drag a box around anything and move it, copy it, cut it, paste it or wipe it out. Hold Ctrl while you drag to leave a copy behind. The art underneath stays safe until you let go of the box.
- **Brush.** Paint any glyph in 1×1, 2×2 or 3×3. Its bristles even turn your foreground color.
- **Spraycan.** Hold it down and watch the shading build up, ░ to ▒ to ▓ to █.
- **Half-block.** Doubles your vertical resolution to chunky 80×60 "pixels" made from ▀▄█.
- **Text.** Click and type. F1–F10 drop in the classic block set ░ ▒ ▓ █ ▀ ▄ ▌ ▐ ■ ·, or the closest thing your machine has. Flip on BIG block letters for instant headlines, force UPPER, lower or eLiTE cASE, flip the 1337 5p34k switch to type like a real BBS kid (kewl warez, d00d. n0 l4m3rz.), and add a drop shadow in one click.
- **Line and Rectangle.** Rectangles come with single ┌─┐ or double ╔═╗ borders, solid blocks, fills, and sparkling scene-style crop marks.
- **Glyph picker.** All 256 characters on one sheet, with a magnifier that slides alongside so you can see every pixel before you pick, with the glyph's official Unicode name underneath.
- **Flood fill and eyedropper.** Fill an area solid or with a pattern: stripes ═ ║ ╱ ╲, checker, dots, grid, crosshatch, rings, scatter, or a dithered ░▒▓ shade that fades out from where you click. A gallery shows every pattern in your own glyph and colors before you pour. Or pick up any glyph and color straight off the canvas.
- **500 levels of undo.** Experiment fearlessly. Palette changes undo too.

## Color that pops

Twenty-six 16-color palettes come in the box:

- classic VGA and the Windows console
- green and amber phosphor
- Neon night, Blood and Ice
- Ice and ember, Gold and oxblood, and Rust and verdigris, mixed for the startup canvas
- the real C64 and Amiga Workbench colors
- the Atari ST, Atari 8-bit, Apple II and ZX Spectrum, each in its own colors
- a set of scene duotones based on the palettes the ANSI and ASCII art groups actually used

Can't decide? Roll the die next to the list for a random one. Shift-click any swatch to mix your own color. Bright backgrounds use iCE color, just like the pros.

## See the big picture

- **Pixel-perfect at any zoom.** Zoom from 1× to 8× and every font pixel lands on a whole screen pixel, even on scaled laptop displays. No blur, no fuzz, no moiré.
- **1× preview window.** See your piece at actual size while you work up close. It sits docked at the top of the side panel, or floats anywhere you like. Click it to jump there.
- **A side panel that folds.** Click the long, thin tab with the chevrons and it shrinks to a bar about as wide as the toolbar, with your colors, the palette and the last 10 glyphs you used. Click MORE under them for every glyph, or the tab again, and it's all back.
- **Pan like a pro.** Hold the space bar and drag the canvas wherever you want it.
- **Fits your screen.** The editor opens at the biggest zoom that fits your monitor, with the canvas centered, so you're painting from the first second.
- **Fourteen demo artworks.** Your tag here, the canvas you start on, has a logo to color in and a box to sign. Under file, open demo there's also CRiMZ0N HEYZ, a blood-red circuit-board logo, a drippy death-metal gothic title in the Amiga's P0T-NOoDLE font, a BBS login screen, a graffiti wall, an elite NFO, an Amiga bouncing ball, a C64 cracktro with greetz and a scroller, a row of Atari ST bombs, an Atari mountain in color bands, a green Apple II dungeon, a ZX Spectrum tape loading screen, and the title screen of an arcade game that never was in two editions, BitPainter Turbo for the C64 and BitPainter DOS for the PC, each in one of six color schemes. Fourteen green title screens have a menu of their own, file, open title screen.

## Sights and sounds

- **FULL STEREO-FREE SOUND.** An AT power switch, fan and hard disk spin-up and a POST beep when you start, an IBM Model M clack on every key, an IntelliMouse click on every click, hard disk chatter when you save and floppy seeks when you export. Then the machine keeps humming quietly behind the case. The whole machine is synthesized live, no samples.
- **Your desk, your volume.** The title screen has a switch to power on with sound or silently. The speaker in the corner has the volume and mute, a click on the spinning case fan switches the hum on or off, and it all remembers your choice.
- **Preferences.** Edit, preferences opens a config screen like the DOS programs had. Fill in your handle and your group once, and every new piece is signed with them. You also decide how bitpainter starts (title screen or not, a fresh canvas or your last session) and switch the animations, the sound and the ambience on or off.
- **DEMOSCENE ENTRANCES.** Every picture you open arrives a different way, picked at random: glyph rain, characters rippling on a pond, a screen melt, a 2400 baud ANSI download, a fizzle fade, a mosaic that sharpens, or interlaced venetian blinds. No flashes, and reduced-motion settings skip them.
- **A blinking block cursor in your browser tab,** so you can always find your way back to the studio.

## Take your art anywhere

- **`.ans`** with a full SAUCE record (title, author, group, font), ready for ANSI viewers and art archives. For PC and Amiga art; the other machines travel by `.html` and `.png`.
- **`.html`** as real, selectable text in a pixel-exact webfont. Drop it straight into a web page.
- **`copy <pre>`** for pasting into a static site.
- **`.png`** at 1–4× with razor-sharp pixels.
- **`.txt`** in plain UTF-8, and **`.json`** to save your work in progress.

Your work is autosaved as you paint. Close the tab, come back tomorrow, and "last session" in the file menu picks up where you left off. Or tick "start with your last session" under edit, preferences and it's there when you open bitpainter.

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

Bitpainter is built for the full man-mouse-machine interface: two hands, 101 keys and a rodent with buttons. But so-called "smart phones" may now apply. Hold your pocket telephone upright and it gets a layout of its own: the art up top, the tools under your thumbs, and a fold button that clears the desk. Painting with your thumb is still like doing calligraphy with a baguette, but now it's a sharpened baguette.

## Quick reference: keys

| key | action |
| --- | --- |
| M | select: drag a box, drag it to move, Ctrl+drag to leave a copy |
| arrows, Delete, Esc | with a box: nudge it, wipe it, let go of it |
| Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+A | copy, cut, paste, select all |
| B H T L R S F I | brush, half-block, text, line, rect, spray, fill, pick |
| 1 2 3 | brush or spray size, fill pattern spacing |
| Alt+click | pick glyph and colors from a cell (any tool) |
| right-click | paint the bg color (brush, half-block, line, rect, spray, fill) |
| Shift + right-click | erase, with the same tools |
| F1–F10 | select a block glyph, or type it in text mode |
| X | swap fg/bg |
| `[` `]` / `{` `}` | previous/next fg / bg color |
| G | toggle grid |
| P | toggle 1× preview |
| + / - or mouse wheel over the canvas | zoom (or the - 1× + buttons in the corner; the middle one goes back to 1×) |
| Pinch, on a touch screen | zoom; drag with two fingers to pan |
| Space + drag, or middle-drag | pan around the canvas (there's room to slide it around at any zoom) |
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
js/select.js        the select tool: move, copy, cut, paste
js/menu.js          the title bar menus
js/preferences.js   the preferences and their dialog
js/startup.js       the title screen and the startup canvas's helping hand
js/phone.js         the painting screen for phones; css/phone.css has its looks
js/towers.js        the data towers, title screens drawn live with WebGL (desktop and phones)
js/phonetitles.js   the moving title screens for phones; js/phone/ has their pictures, one file per screen height (generated by tools/demo-art/phone_titles.py)
js/icons.js         the toolbar's pixel tiles and the palette die
js/sound.js         the sound card: the machine's sounds, synthesized live with Web Audio
js/transitions.js   the demoscene entrances
js/debug.js         ?debug diagnostics for bug reports
js/demos.js         the demo artworks (generated by tools/demo-art/build.py)
js/formats.js       document model + .json/.ans/.txt/.html (no DOM, testable in Node)
js/cp437.js         CP437 <-> Unicode table
js/charsets.js      Unicode tables for each machine's character set (generated)
js/glyphnames.js    official Unicode names of the glyphs (generated)
js/palettes.js      themed 16-color palettes
js/fonts.js         bitmap fonts of all seven machines (raw rows, base64, generated)
js/webfont.js       a generated woff2 per font, base64 (for the UI and .html export)
fonts/              bitpainter-vga.woff2 / .ttf, the webfont as files; NOTICE.md for the bundled fonts
tools/fonts/        build_fonts.py: rebuilds charsets.js, glyphnames.js, fonts.js and webfont.js from the original fonts
tools/demo-art/     the demo artworks: generator scripts and hand-finished .json pieces
favicon.png         the tab icon (favicon-off.png is its blink)
icon-*.png          the home screen icons (also apple-touch-icon.png), drawn by tools/icons; manifest.webmanifest names them
docs/               the README screenshot
audio/              a few short recordings
tests/              node tests/formats.test.js
```

## Credits

Bitpainter stands on other people's work. Thank you to:

- **IBM** for the original VGA (`VGA8.F16`) and PS/2 Model 30 (`PS2OLD8.F16`) 8x16 character ROM fonts, and **VileR** ([int10h.org](https://int10h.org/)) for dumping and collecting them in the [VGA text-mode font collection](https://github.com/viler-int10h/vga-text-mode-fonts). That collection has no license file; VileR's notes say that, as far as he could determine, distributing these plain bitmap fonts doesn't violate any copyright. The bitmaps are embedded in `js/fonts.js`, and the "Bitpainter VGA" webfont in `fonts/` and `js/webfont.js` is generated from the VGA one, one square per pixel. If you want polished TrueType versions of these fonts, use VileR's [Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/) (CC BY-SA 4.0); it isn't included here.
- **dMG of [Trueschool](https://www.trueschool.se)** for the Amiga bitmap fonts (Topaz, MicroKnight, P0T-NOoDLE, mOsOul), taken from the [libansilove](https://github.com/ansilove/libansilove) font headers (© Stefan Vogt, Brian Cassidy and Frederic Cambus, BSD 2-clause; license text in `fonts/NOTICE.md`). Topaz itself is the Amiga system font from Commodore.
- **Commodore** for the C64 character ROM, taken from [Petmate](https://github.com/nurpax/petmate) by Janne Hellsten (MIT; license text in `fonts/NOTICE.md`). The "C64 (Pepto)" colors are Philip "Pepto" Timmermann's measurements of a real C64.
- **Rob Hagemans** for the Atari ST, Atari 8-bit, Apple II, Apple IIe and ZX Spectrum system fonts, taken from the [hoard of bitfonts](https://github.com/robhagemans/hoard-of-bitfonts) (the transcription is CC0; details in `fonts/NOTICE.md`). The original ROM fonts are Atari's, Apple's and Sinclair Research's designs.
- **John Zaitseff** for the [ZAP Linux console fonts](https://zap.org.au/projects/console-fonts-zap) (© John Zaitseff, GNU GPL v3 or later). The glyphs of bitpainter v0.7 were traced from those fonts. The current editor doesn't use them and they're no longer in this repository; the copies in its git history stay under the GPL.
- The CP437 artists, ANSI and ASCII groups, and BBS scene whose work inspired this. The demo pieces under file, open demo are original, made by the scripts in `tools/demo-art`, and CRiMZ0N HEYZ and the Gothic piece were finished by hand in Bitpainter by ratticon; the crew, board and handle names in them are invented, apart from ratticon's own handle and group, X0PTIS.
- **ratticon** for the sound design: the power-on, Model M, IntelliMouse, hard disk, floppy and system sounds are all synthesized live in `js/sound.js`, with no samples. The recordings in `audio/` were produced by ratticon.

## License

Bitpainter is free software: you can redistribute it and/or modify it under the terms of the [GNU General Public License](LICENSE), version 3 or (at your option) any later version. It comes WITHOUT ANY WARRANTY. The bundled font bitmaps keep the terms described under Credits.

All trademarks belong to their owners. Bitpainter isn't affiliated with any of them.
