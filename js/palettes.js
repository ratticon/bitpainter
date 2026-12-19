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
    'Greyscale': [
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
};
