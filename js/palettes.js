// Themed 16-colour palettes. Each keeps the VGA slot meanings loosely:
// 0 = background black, 7 = default text, 8-15 = brighter versions of 0-7.
// Art is stored as colour indices, so switching palette recolours everything.
// Note: .ans files only store indices; ANSI viewers will show them in their own (VGA) colours.
const PALETTES = {
    'VGA (default)': [
        '#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa',
        '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff'],
    'Windows console': [
        '#0c0c0c', '#0037da', '#13a10e', '#3a96dd', '#c50f1f', '#881798', '#c19c00', '#cccccc',
        '#767676', '#3b78ff', '#16c60c', '#61d6d6', '#e74856', '#b4009e', '#f9f1a5', '#f2f2f2'],
    'Green phosphor': [
        '#000000', '#002a00', '#004400', '#005e00', '#007800', '#009200', '#00ac00', '#00c600',
        '#001400', '#0a3a0a', '#1e5c1e', '#2e7e2e', '#33ff33', '#66ff66', '#99ff99', '#ccffcc'],
    'Amber phosphor': [
        '#000000', '#2a1600', '#442400', '#5e3200', '#784000', '#924e00', '#ac5c00', '#ffb000',
        '#140a00', '#3a2300', '#5c3a00', '#7e5200', '#c88400', '#ffc433', '#ffd666', '#ffe8a6'],
    'Grayscale': [
        '#000000', '#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#aaaaaa',
        '#777777', '#888888', '#999999', '#bbbbbb', '#cccccc', '#dddddd', '#eeeeee', '#ffffff'],
    'Neon night': [
        '#05010d', '#1b0f5c', '#06704a', '#0a6a8a', '#7a0a3a', '#5a0a8a', '#8a4a0a', '#a8a8c8',
        '#3a3550', '#4d4dff', '#39ff14', '#00f0ff', '#ff2a6d', '#d300c5', '#f9f871', '#ffffff'],
    'Blood': [
        '#000000', '#1a0000', '#330000', '#4d0000', '#660000', '#800000', '#990000', '#b3b3b3',
        '#262626', '#4d0d0d', '#801a1a', '#b32626', '#cc0000', '#ff1a1a', '#ff6666', '#ffffff'],
    'Ice': [
        '#000000', '#00081a', '#001433', '#00204d', '#002c66', '#003880', '#004499', '#9ec8e8',
        '#1a2633', '#1f4d80', '#2e6fb3', '#3d91e6', '#66b3ff', '#99ccff', '#ccebff', '#ffffff'],
    'Pastel': [
        '#1e1e2e', '#5b6ee1', '#6fbf73', '#62c3c9', '#e06c75', '#b48ead', '#d19a66', '#cdd6f4',
        '#585b70', '#89b4fa', '#a6e3a1', '#94e2d5', '#f38ba8', '#f5c2e7', '#f9e2af', '#ffffff'],
    // The startup canvas opens in one of these three or in Pastel.
    'Ice and ember': [
        '#07090f', '#1d3f8f', '#2f7d4f', '#2b5fa8', '#8f1f1f', '#6a2f7a', '#f07a1c', '#a3adbd',
        '#3a4f86', '#5b8def', '#8fd06a', '#6fb8f0', '#dc3a2a', '#d8749a', '#ffc93c', '#f4f7ff'],
    'Gold and oxblood': [
        '#0b0706', '#2f4460', '#5a6a2c', '#8a4a16', '#6e1018', '#5c2a48', '#d9472b', '#b09a80',
        '#70402a', '#7f9cb8', '#a8b050', '#e39a2b', '#b3202a', '#d07a80', '#ff9d4a', '#fff3cf'],
    'Rust and verdigris': [
        '#080b0a', '#27506b', '#4a7a3a', '#1f6f68', '#7a2a1a', '#5f3a5c', '#e0762e', '#a5a893',
        '#2f5c55', '#6a9fb8', '#a9c060', '#4fb5a0', '#b8442a', '#cc8088', '#f2b84b', '#f3efd9'],
    'C64-style': [
        '#000000', '#352879', '#588d43', '#67b6bd', '#68372b', '#6f3d86', '#433900', '#959595',
        '#444444', '#6c5eb5', '#9ad284', '#70a4b2', '#9a6759', '#b86ac1', '#b8c76f', '#ffffff'],
    // The real Commodore 64 colours (Pepto's measurements) in the C64's own order:
    // 0 black, 1 white, 2 red, 3 cyan, 4 purple, 5 green, 6 blue, 7 yellow,
    // 8 orange, 9 brown, 10 light red, 11 dark grey, 12 grey, 13 light green, 14 light blue, 15 light grey.
    // C64 fonts use this one: a new C64 screen is light blue (14) on blue (6).
    'C64 (Pepto)': [
        '#000000', '#ffffff', '#68372b', '#70a4b2', '#6f3d86', '#588d43', '#352879', '#b8c76f',
        '#6f4f25', '#433900', '#9a6759', '#444444', '#6c6c6c', '#9ad284', '#6c5eb5', '#959595'],
    // Trends in 87 classic scene pieces: most are one grey (7) on black, or the grey ramp
    // 8/7/15 plus ONE hue pair: red 4/12, cyan 3/11, violet 1/5/9/13, gold 6/14 or green 2/10.
    // These keep the greys and that hue pair exactly, and pull every other colour into the same hue,
    // so any art turns into that duotone. "paper" is the sk!n look: dark text on light grey.
    'Scene: gray + red': [
        '#000000', '#8d144d', '#8d1436', '#8d141f', '#aa0000', '#8d1f14', '#8d3614', '#aaaaaa',
        '#555555', '#e89d5b', '#e85b9d', '#e85b83', '#ff5555', '#e85b68', '#e8685b', '#ffffff'],
    'Scene: gray + cyan': [
        '#000000', '#148d69', '#148d80', '#00aaaa', '#14848d', '#146e8d', '#14578d', '#aaaaaa',
        '#555555', '#5b8fe8', '#5be8be', '#55ffff', '#5be8d8', '#5bdde8', '#5bc3e8', '#ffffff'],
    'Scene: gray + violet': [
        '#000000', '#0000aa', '#22148d', '#39148d', '#50148d', '#aa00aa', '#66148d', '#aaaaaa',
        '#555555', '#5555ff', '#d45be8', '#e85be1', '#6c5be8', '#ff55ff', '#865be8', '#ffffff'],
    'Scene: gray + gold': [
        '#000000', '#8d3014', '#8d4714', '#8d5e14', '#8d7414', '#8d8b14', '#aa5500', '#aaaaaa',
        '#555555', '#d0e85b', '#e87c5b', '#e8965b', '#e8b05b', '#e8cb5b', '#ffff55', '#ffffff'],
    'Scene: gray + acid': [
        '#000000', '#618d14', '#00aa00', '#4a8d14', '#348d14', '#1d8d14', '#148d22', '#aaaaaa',
        '#555555', '#5be885', '#55ff55', '#b4e85b', '#9ae85b', '#80e85b', '#66e85b', '#ffffff'],
    'Scene: paper (inverted)': [
        '#b4b4b4', '#1a1a6a', '#1a5a1a', '#1a5a5a', '#6a1a1a', '#5a1a5a', '#5a3a10', '#111111',
        '#6e6e6e', '#2a2aa0', '#2a7a2a', '#2a7a7a', '#9a2a2a', '#8a2a8a', '#7a6a10', '#000000'],
    // Amiga Workbench screens. The real ones had 4 colours (1.3: blue, white, black, orange;
    // 2.0: grey, black, white, blue); the other slots are filled in to match.
    'Amiga Workbench 1.3': [
        '#0055aa', '#002255', '#aa5500', '#3388cc', '#aa3300', '#774488', '#cc6600', '#ffffff',
        '#000022', '#4488ff', '#ffaa33', '#88bbee', '#ff5500', '#cc88cc', '#ffcc66', '#ff8800'],
    'Amiga Workbench 2.0': [
        '#aaaaaa', '#334466', '#446644', '#557799', '#884444', '#665588', '#886644', '#000000',
        '#777777', '#6688bb', '#66aa66', '#88aacc', '#cc6666', '#aa88cc', '#ccaa66', '#ffffff'],
    // The Atari ST's power-on colors in hardware order (3 bits per channel): 0 is the white screen, 15 the black text.
    'Atari ST': [
        '#ffffff', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#00ffff', '#b6b6b6',
        '#6d6d6d', '#ff6d6d', '#6dff6d', '#ffff6d', '#6d6dff', '#ff6dff', '#6dffff', '#000000'],
    // 16 picks from the 8-bit Atari's 256 colors (computed, as an NTSC set shows them), in VGA order.
    // 1 and 9 are the blue screen and its text.
    'Atari 8-bit': [
        '#000000', '#224598', '#106815', '#327795', '#733807', '#7b2264', '#564e00', '#aaaaaa',
        '#666666', '#88abfe', '#76ce7b', '#98ddfb', '#d99e6d', '#e188ca', '#cce064', '#ffffff'],
    // The Apple II's lo-res colors, in its own order. 5 and 10 are the same gray, as on the machine.
    'Apple II': [
        '#000000', '#e31e60', '#604ebd', '#ff44fd', '#00a360', '#9c9c9c', '#14cffd', '#d0c3ff',
        '#607203', '#ff6a3c', '#9c9c9c', '#ffa0d0', '#14f53c', '#d0dd8d', '#72ffd0', '#ffffff'],
    // The ZX Spectrum's 8 colors in its own order, then the same 8 with BRIGHT on (black stays black).
    'ZX Spectrum': [
        '#000000', '#0000d7', '#d70000', '#d700d7', '#00d700', '#00d7d7', '#d7d700', '#d7d7d7',
        '#000000', '#0000ff', '#ff0000', '#ff00ff', '#00ff00', '#00ffff', '#ffff00', '#ffffff'],
};
