# Changelog

Every version of bitpainter, newest first. Version numbers go MAJOR.MINOR.PATCH: a patch fixes things, a minor release adds things, a major release rebuilds things.

## 1.18.0 (2026-12-28)

- **New:** three title screens of glowing data towers made of text, standing on a circuit board, on the desktop and on phones: a street of them, a city that forms the b, and a b painted on a tower that runs down into the circuits. They are drawn live and need WebGL 2; without it they don't come up.

## 1.17.0 (2026-12-28)

- **New:** the thirteen green title screens on the desktop move: code falls, stars sparkle over the desert, the thermal camera is a noisy live feed, it rains on the city, and more. The animations switch in edit, preferences holds them still.
- **Changed:** the eye title screen on phones says TAP TO BEGIN.

## 1.16.0 (2026-12-28)

- **Changed:** the green title screens on the desktop are redrawn around the b of the icon and the name in lowercase. Some keep their old lettering, with small b marks in the bricks and the steel. Light runs over the b or the name now and then.
- **Changed:** only the title screens that look like games say INSERT COIN. The others have a line of their own, such as CLICK TO ENTER.
- **Removed:** the title screen "Paint dries".

## 1.15.0 (2026-12-27)

- **New:** phones held upright start on a canvas of their own: a big b with stripes to color in, a box for your tag, and tips for fingers instead of a mouse. It fits the screen, where the old one ran off the side.

## 1.14.3 (2026-12-27)

- **Fixed:** on a phone, a tap on a tool, a color, a glyph or undo right after a stroke was sometimes ignored.

## 1.14.2 (2026-12-27)

- **Changed:** on a phone, the text options (BIG blocks, 1337 5p34k, drop shadow and case) stay in sight above the keyboard while you type, instead of the background and erase buttons, which do nothing there.
- **Fixed:** the menus in the tool options had round corners and no arrow on iPhones.

## 1.14.1 (2026-12-27)

- **Changed:** on a phone, the color palette sits above the keyboard while you type, instead of the glyphs, so you can switch colors between letters.
- **Fixed:** the zoom buttons no longer cover the art while you type on a phone.

## 1.14.0 (2026-12-27)

- **New:** a painting screen made for phones held upright. The art gets the full width, and the colors, your last ten glyphs and all nine tools sit under it, by your thumbs. Tap "fold" and it all drops to one slim bar, so the art gets the room.
- **New:** on a phone, "background" and "erase" buttons stand in for the right mouse button, and tapping one of the two color chips picks which one the swatches set.
- **New:** on a phone, a corner of the screen shows what's under your finger while you paint.
- **Fixed:** the text tool works on phones: tap the canvas and the keyboard comes up.
- **Changed:** phones held upright no longer get the "screen too small" note.

## 1.13.0 (2026-12-27)

The first of a series of updates for phones.

- **New:** phones get title screens of their own. They fill the whole upright screen, they move, and a different one greets you each time. Tap anywhere to start. Edit, preferences turns them off, like the big ones.
- **Changed:** the "screen too small" note no longer shows when bitpainter is opened from the home screen. In a browser, "try it anyway" now puts it away for good, not just for that visit.
- **Fixed:** opened from an iPhone's home screen, the title bar is no longer blurred.
- **Fixed:** on a phone, the boxes in the save, rename and canvas setup windows no longer run off the right edge, and their buttons no longer touch.

## 1.12.1 (2026-12-26)

- **New:** a proper icon and name when you add bitpainter to your phone's home screen. It used to get a plain letter.

## 1.12.0 (2026-12-26)

- **New:** help, show me what you made opens a page on GitHub where you can post your art and see what others painted. It's a plain link: bitpainter still doesn't track anyone.
- **Fixed:** the "how 2 paint" list on the startup canvas said right-click erases. It now says background, which is what it paints since 1.11.0.
- **Fixed:** on a phone, the menus on the right no longer run off the edge of the screen.

## 1.11.0 (2026-12-25)

- **New:** set your own author and group under edit, preferences, and every new piece starts signed with them.
- **Changed:** new pieces and the startup canvas are no longer credited to ratticon / X0PTIS. They're unsigned until you fill in your own name. The demos keep their credits.
- **Changed:** edit, preferences is now a config screen instead of a side menu. Every change counts at once, and an underlined letter flips its switch. Drag it by its title bar to see what's under it.
- **Changed:** checkboxes everywhere are small beveled boxes with a proper pixel tick.
- **Changed:** the right mouse button now paints the background color with every drawing tool, like in the old paint programs. It used to erase with all of them but the half-block. On a black background it still looks like erasing.
- **New:** Shift+right-click erases, whatever the background color is.

## 1.10.0 (2026-12-25)

- **New:** a select tool (M). Drag a box, then drag it to move what's inside, hold Ctrl while dragging to leave a copy, nudge it with the arrow keys, or press Delete to wipe it. Ctrl+C, Ctrl+X and Ctrl+V copy, cut and paste with all the colors, between pieces too. What you move or paste doesn't eat the art it passes over, and its blank cells are see-through unless you untick that.
- **New:** cut, copy, paste, delete, select all and deselect are under edit.
- **Changed:** undo and redo moved from the bottom of the toolbar to the right end of the options bar, where they stay in view in small windows too. They are grayed out when there's nothing to undo or redo.

## 1.9.0 (2026-12-23)

- **New:** the tool options have their own bar under the menus, so they no longer pop out over your art.
- **New:** fill patterns and rectangle styles open as a gallery of samples, in your current glyph and colors.
- **New:** a MORE button under the glyphs in the folded side panel opens the full glyph picker.
- **Changed:** "paints glyph, fg, bg" moved from the side panel to the bar and is now "changes glyph, color, background". A few words beside it say what stays as it is.
- **Changed:** options that do nothing right now are grayed out, such as filled for crop marks or invert for a solid fill.
- **Fixed:** with drop shadow on, words respelled by 1337 5p34k (and letters you backspace over) no longer leave the background color behind in the shadow, or take away the shadow of the letter before.

## 1.8.0 (2026-12-23)

- **New:** fourteen more title screens in green and black. The title screen is now a different one each time you see it, never the same twice running.
- **New:** all fourteen are under file, open title screen, to look at up close or paint over.
- **Changed:** bitpainter starts with a title screen every time, not just on your first visit. Don't want it? Untick it under edit, preferences.
- **New:** edit, preferences: start with a title screen or not, start with your last session, animations, sound and ambience, each with its own checkbox.
- **Fixed:** in .ans exports, an empty row under a full-width one no longer goes missing.
- **Fixed:** the demo menu fits on a phone held sideways.

## 1.7.0 (2026-12-23)

- **New:** a title screen on your first visit. Insert a coin (or click anywhere, or press any key) and it melts away to the editor. The switch at the bottom, or S, chooses sound or silence. After that you go straight to the canvas; help, title screen brings it back.
- **New:** bitpainter opens on a canvas that wants to be drawn on: a logo to color in, an empty box for your tag, a short how-to and a smiley on the brush. It comes in one of four palettes, and it's under file, open demo too.
- **New:** three palettes: Ice and ember, Gold and oxblood, and Rust and verdigris.
- **Changed:** CRiMZ0N HEYZ is no longer the startup art. It's still under file, open demo.
- **Changed:** bitpainter has its own address, [bitpainter.app](https://bitpainter.app/). The old one leads there.

## 1.6.0 (2026-12-23)

- **Changed:** the Arcade title demo is now called BitPainter Turbo. It has a cast of fifteen portraits behind the logo and comes in six color versions, a random one each time you open it.
- **New:** a thirteenth demo, BitPainter DOS: the same title screen in the PC's own block characters.

## 1.5.0 (2026-12-23)

- **New:** a twelfth demo under file, open demo: Arcade title, the title screen of an arcade game that never was, in brush-stroke letters made of C64 graphics characters.
- **Changed:** the sounds are better balanced. The startup and the info chime are quieter, the ambience is easier to hear, and warnings and errors stand out more.
- **Fixed:** pinching the canvas and tapping the tools or palette quickly are now handled in a way iPhones can't ignore, in Safari and Chrome alike.
- **Fixed:** a new release now loads whole, instead of mixing with files the browser saved from the last one.

## 1.4.0 (2026-12-23)

- **New:** on a touch screen, pinch the canvas to zoom the art. Drag with two fingers to move it around; one finger still paints.
- **Fixed:** tapping twice quickly on a phone or tablet no longer zooms the whole page.

## 1.3.0 (2026-12-22)

- **New:** the folded side panel leaves a narrow bar, about as wide as the toolbar, so you can keep painting: your foreground and background colors, the 16 swatches and the last 10 glyphs you used (fewer in a small window).
- **New:** a die beside the palette list. Click it and it tumbles, then your art is in a random palette. Undo brings the old one back.
- **Changed:** the tag in the ST bombs demo is easier to read: thicker letters, solid red under the slashes, and less of a lean.

## 1.2.0 (2026-12-22)

- **New:** four more machines in the font list. The Atari ST with its 8×16 and 8×8 system fonts, the 8-bit Ataris with ATASCII, the Apple II and IIe with 7 pixel wide letters and MouseText, and the ZX Spectrum with its block graphics. Each brings its own character set, F-key row and 16 color palette, and converts to and from the others like the C64 does. The 8-bit machines have reverse video too.
- **New:** the Atari, Apple II and ZX Spectrum sizes in canvas setup now bring their fonts along.
- **New:** the side panel folds away with the long, thin tab with the chevrons on its edge (or view, side panel), which leaves the whole window to your art. It stays the way you left it. On a phone it starts folded, so you can at least see the picture.
- **New:** six more demos under file, open demo, one for each new machine plus the Amiga and the C64: a bouncing ball, a cracktro, a row of bombs, a mountain, a dungeon and a tape loading screen. Each opens in its own machine's font and colors.
- **Changed:** the 1× preview starts docked at the top of the side panel, so it no longer covers part of the art. If you have floated it yourself, it stays floating.
- **Changed:** converting between two machines that both have reverse video keeps reversed letters reversed.
- **Fixed:** `.html` exports could show faint seams between solid cells, in every font and at any scaling, because Windows smooths the edges of letters. The fonts now draw with hard edges, and tall pieces no longer drift off the pixel grid at zooms like 110%. Pages exported earlier need a fresh export.
- **Fixed:** in `.html` exports and the editor's own text, many characters sat too far left in their cell: an i, a j, a thin vertical line. They are back where the original fonts have them.
- **Fixed:** `.html` exports of Atari ST art reversed runs of Hebrew letters, and Amiga art lost its short dash (character 173), which pulled the rest of the row left. Topaz 2, Topaz 2+ and P0T-NOoDLE lost their solid block (character 160).

## 1.1.0 (2026-12-22)

- **Changed:** the title bar now has menus, like the paint programs of old: file, edit, view and help on the left, the file name in the middle, sound on the right. New, open, the demos, save, export and your last session all live under file. Esc opens the menus from the keyboard.
- **Changed:** the canvas section is gone from the side panel. File, canvas setup sets the columns and rows, or picks a common size: one screen, a tall scroller, a FILE_ID.DIZ, or the text screens of DOS, the Amiga, Commodore, Atari and friends. It has the font list too, and a DOS, Amiga or Commodore size brings its machine's font along. The grid switch is under view (or G).
- **Changed:** the rename and save boxes are black and green with clearer wording and a cancel button. Dark red is now only for warnings.
- **Fixed:** renaming a piece now updates the name in the title bar straight away.
- **Fixed:** the bitpainter name in the title bar came out at half size when the browser or display was scaled to between 101% and 149%.
- **New:** the glyph picker shows each glyph's official Unicode name, like "box drawings light vertical and left".
- **Fixed:** some Amiga fonts, like P0T-NOoDLE and Topaz 2, have a second set of letters drawn inverted. The label under the glyphs called them "special" and named the wrong letter, and text export and font changes used that wrong letter too. An inverted @ now reads "inverse commercial at".

## 1.0.3 (2026-12-22)

- **Changed:** the docked 1× preview no longer stretches the side panel for wide pieces. It stops at 80 columns; a wider piece scrolls inside it, follows the main view as you move around, and you can drag it to look around. A click without a drag still jumps there.
- **Fixed:** the status bar kept showing the old zoom after a piece opened at a new one.
- **Fixed:** `.html` exports could show faint lines between rows when the browser was zoomed (90%, 110%) or the art sat between screen pixels on a 125% or 150% display. Rows now meet with no gap. Pages exported earlier need a fresh export.

## 1.0.2 (2026-12-22)

Turbo button pressed.

- **Fixed:** zooming in on a tall piece could freeze the editor for over a second (worst past 6×). The editor drew the whole piece at the current zoom, off-screen rows and all. It now draws only what is on screen and keeps up as you scroll. On an 80×473 piece, zooming to 8× went from 1.4 s to about 0.1 s.
- **Fixed:** the spraycan stuttered on big pieces at high zoom (about 20 frames a second, with pauses). Same cause, same cure: it now sprays at a smooth 60.
- **Fixed:** a piece taller than the screen opened at its middle. It now opens at the top, the way you'd read it.
- **Changed:** the mouse click sound is now two sounds. The press plays when you push the button down and the release when you let go, so a held button stays held.
- **New:** phones, touch-only tablets and windows too small for the editor get a polite "screen too small" note recommending a desktop PC or laptop, with a "try it anyway" button.

## 1.0.1 (2026-12-20)

- **Fixed:** the page could jump around for a moment while it loaded. It now waits until the fonts and layout have settled before it shows.
- **Fixed:** the blinking tab icon kept asking the browser for its picture twice a second. Both frames are now built into the page.
- **Fixed:** the first arrow key on the welcome screen did nothing.
- **New:** diagnostics for bug reports. Add `?debug` to the address and the browser console logs what the studio is doing, plus warnings if the page stalls.

## 1.0 (2026-12-20)

The big one: the whole studio rebuilt from the ground up. See [New in version 1.0](https://github.com/ratticon/bitpainter/blob/v1.0/README.md#new-in-version-10) in the README of the time.
