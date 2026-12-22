# Bundled fonts

The bitmap fonts in `js/fonts.js` (and the webfonts generated from them in `js/webfont.js`)
come from four places. `tools/fonts/build_fonts.py` rebuilds those files from the originals.

## PC: IBM VGA, PS/2, EGA, CGA

From VileR's VGA text-mode font collection, https://github.com/viler-int10h/vga-text-mode-fonts
(FONTS/PC-IBM: VGA8.F16, PS2OLD8.F16, EGA8.F14, CGA.F08). The collection has no licence file;
VileR's notes say that, as far as he could determine, distributing these plain bitmap fonts
doesn't violate any copyright. The original ROM fonts are IBM's.

## Amiga: Topaz 1, 1+, 2, 2+, MicroKnight, MicroKnight+, P0T-NOoDLE, mOsOul

Amiga bitmap fonts by dMG of Trueschool (https://www.trueschool.se), as converted to 8x16
bitmaps in libansilove (https://github.com/ansilove/libansilove, src/fonts/font_amiga_*.h).
Topaz is the Amiga system font from Commodore. libansilove's licence:

    Copyright (c) 2011-2026, Stefan Vogt, Brian Cassidy, and Frederic Cambus
    All rights reserved.
    
    Redistribution and use in source and binary forms, with or without
    modification, are permitted provided that the following conditions are met:
    
      * Redistributions of source code must retain the above copyright
        notice, this list of conditions and the following disclaimer.
    
      * Redistributions in binary form must reproduce the above copyright
        notice, this list of conditions and the following disclaimer in the
        documentation and/or other materials provided with the distribution.
    
    THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
    AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
    IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
    ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS
    BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
    CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
    SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
    INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
    CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
    ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
    POSSIBILITY OF SUCH DAMAGE.

## Atari ST, Atari 8-bit, Apple II, ZX Spectrum

The system fonts of the Atari ST (8x16 and 8x8), the 8-bit Ataris, the Apple II, the Apple IIe
(enhanced, with MouseText) and the ZX Spectrum, as transcribed in Rob Hagemans's hoard of bitfonts
(https://github.com/robhagemans/hoard-of-bitfonts, folders atari, apple/ii and sinclair). He waives
his rights to that transcription (CC0). The ROM fonts themselves are Atari's, Apple's and Sinclair
Research's designs. Bitpainter adds the reverse-video halves by inverting the bits, and arranges the
Apple and Spectrum sets so that plain text sits at codes 32-127.

## Commodore 64: PETSCII

The Commodore 64 character ROM (upper case/graphics and lower/upper case sets), taken from
Petmate (https://github.com/nurpax/petmate, assets/system-charset*.bin). Bitpainter adds the
reverse-video half (codes 128-255) by inverting the bits, as the C64's own ROM does.
Petmate's licence:

    The MIT License (MIT)
    
    Copyright (c) 2015-present C. T. Lin
    
    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:
    
    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.
    
    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.
    
