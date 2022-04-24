// bitpainter - main.js

// a browser-based WYSIWYG bitmap editor inspired by ASCII/demoscene art.

// Designed around:
// - 8x16 characters (as seen in VGA BIOS, IBM PS/2 model 30 BIOS)
// - Mode 17 VGA 640x480 pixel resolution
// - 80 columns and 30 rows for 2400 characters

// TODO - Change raw canvas data to unicode
// TODO - Figure out how to save the filename used after saving and exporting
// TODO - Write missing tile handling
// TODO - Write bitset changing (dropdown list with selectable bitsets - needs to handle missing tiles though)

// Set Debug flags
var debug = false;
var gpuKiller = false;

// Initialize variables and counters
var bitcanvasContext = null;
var mousePosition = {x: 0, y: 0, col: 0, row: 0, col_x: 0, row_y: 0};
var currentSecond = 0, frameCount = 0, framesLastSecond = 0;
var showBrush = false;
var showRaw = false;
var currentBrush = 0;
var brushing = false;
var currentFilename = getTimestamp();
if (debug) console.log(`CurrentFilename set to \'${currentFilename}\'`)

// Define tile map dimensions
var tileWidth = 8, tileHeight = 16;
var mapColumns = 80, mapRows = 30;

// Define initial tile map
// var tileMap = [[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,4,4,4,4,4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,4,0,0,0,4,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,4,0,4,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,4,4,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,4,4,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,4,4,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,4,4,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4,4,4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,4,4,4,4,4,4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,4,4,4,4,4,4,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,4,4,4,4,4,4,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,4,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,4,4,4,0,0,0,4,4,4,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4,4,4,4,4,4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]];
var tileMapString = `1/-#--------------------------------------------------------------------------80
2-----------------------------------------------------------------------------80
3-----------------------------------------------------------------------------80
4-----------------------------------------------------------------------------80
5-----------------------------------------------------------------------------80
6-----------------------------------------------------------------------------80
7-----------------------------------------------------------------------------80
8-----------------------------------------------------------------------------80
9-----------------------------------------------------------------------------80
10----------------------------------------------------------------------------80
11----------------------------------------------------------------------------80
12----------------------------------------------------------------------------80
13----------------------------------------------------------------------------80
14----------------------------------------------------------------------------80
15----------------------------------------------------------------------------80
16----------------------------------------------------------------------------80
17----------------------------------------------------------------------------80
18----------------------------------------------------------------------------80
19----------------------------------------------------------------------------80
20----------------------------------------------------------------------------80
21----------------------------------------------------------------------------80
22----------------------------------------------------------------------------80
23----------------------------------------------------------------------------80
24----------------------------------------------------------------------------80
25----------------------------------------------------------------------------80
26----------------------------------------------------------------------------80
27----------------------------------------------------------------------------80
28----------------------------------------------------------------------------80
29----------------------------------------------------------------------------80
30----------------------------------------------------------------------------80`;
// TEST - Convert tileMapString to tileMap arrays
tileMap = tileMapString.split("\n");
console.log(tileMap);

// // TEST - Convert textfile to Byte Array
// fetch('textfile')
// .then(function (response){
//     return response.arrayBuffer();
// })
// .then(function (data){
//     const fileByteArray = [];
//     const arrayBuffer = data, array = new Uint8Array(arrayBuffer);
//     for (const a of array) {
//             fileByteArray.push(a);
//     }
//     console.log(fileByteArray);
// })
// .catch(function (error){
//     console.error(`Failed to load textfile}: ${error}`);
// });

// Define tile image sources
var bitsetsIndexPath = 'bitsets/bitsets_index.json';
var bitsets = new Array();
var tiles = new Array();
loadBitsetsIndex();

// Define tile brightness (DOS-like gray = 68%)
var tile_brightness_percent = 68;

/**
 * Fetches data from bitsets/bitsets_index.json and loads into bitsets[] Array.
 * @param {boolean} loadDefault defaults to True. Loads 'default' bitset into tiles array after loading Bitsets index
 */
function loadBitsetsIndex(loadDefault=true) {
    fetch(bitsetsIndexPath)
    .then(function (response){
        return response.json();
    })
    .then(function (data){
        bitsets = data.bitsets;
        if (debug) console.log(`${bitsetsIndexPath} defines ${bitsets.length} bitsets`);
        tmp = [];
        for (let i = 0; i < bitsets.length; i++) {
            tmp.push(bitsets[i].name)
        }
        if (debug) console.log(`Available bitsets: ${tmp}`);
        if(loadDefault){
            // loadBitset('default');
            loadBitset('zap-vga16');
        }
    })
    .catch(function (error){
        console.error(`Failed to load ${bitsetsIndexPath}: ${error}`);
    });
}

/**
 * Loads a bitset {name} into the tiles array
 * @param {string} name name of bitset to load (as defined by name property in bitsets_index.json)
 * @returns {boolean} true if successful
 */
function loadBitset(name) {
    try {
        if(bitsets.length < 1){
            console.error(`loadBitset(\'${name}\') failed: bitsets[] is empty`);
            return false
        }
    } catch (error) {
        // Fail early if bitsets[] is empty or undefined
        console.error(`loadBitset(\'${name}\') failed: ${error}`)
        return false
    }
    // Locate index of requested bitset
    // Fail if requested bitset not found in bitsets[]
    var set_index = -1;
    for (let i = 0; i < bitsets.length; i++) {
        if (bitsets[i].name == name){
            if (debug) console.log(`loadBitset(${name}) found \'${name}\' at bitsets[${i}]`);
            set_index = i;
            break
        }
    }
    if(set_index < 0){
        console.error(`loadBitset(\'${name}\') failed: \'${name}\' not found in bitsets[]`);
        return false
    }
    // Load the bitset bits into tiles[]
    if (debug) console.log(`bitset \'${name}\' contains ${bitsets[set_index].bits.length} tiles`);
    tiles = [];
    for (let t = 0; t < bitsets[set_index].bits.length; t++) {
        tile_path = `bitsets/${bitsets[set_index].path}/${bitsets[set_index].bits[t]}`;
        if (debug) console.log(`loadBitset(${name}) appending tile ${tile_path}`);
        tiles.push(newImage(tile_path));
    }
    return true
}

window.onload = function() {
    // SET UP BITCANVAS
    var bitcanvas = document.getElementById("bitcanvas");
    bitcanvasContext = bitcanvas.getContext("2d");
    bitcanvasContext.font = "12px monospace";

    // SET UP BIT PALLETE
    bitpallete = document.getElementById("bitpallete-container");
    initializePallete();

    // SET UP BITCANVAS MOUSE TRACKING AND BRUSHING TRIGGERS
    bitcanvas.addEventListener('mousemove', function(e) {
        mousePosition = getmousePosition(bitcanvas, tileWidth, tileHeight, e);
        if (brushing){
            setTileValue(mousePosition.row,mousePosition.col,currentBrush);
            if (debug) console.log(`Set [${mousePosition.row}][${mousePosition.col}] to ${currentBrush}`);
        }
    }, false);
    bitcanvas.addEventListener('mouseenter', function(e) {
        showBrush = true;
    }, false);
    bitcanvas.addEventListener('mouseleave', function(e) {
        showBrush = false;
        brushing = false;
    }, false);
    // TODO - Deduplicate mousedown and mousemove function above
    bitcanvas.addEventListener('mousedown', function(e) {
        setTileValue(mousePosition.row,mousePosition.col,currentBrush);
        if (debug) console.log(`Set [${mousePosition.row}][${mousePosition.col}] to ${currentBrush}`);
        brushing = true;
    }, false);
    bitcanvas.addEventListener('mouseup', function(e){
        brushing = false;
    }, false);

    // SET UP RAW DATA TEXTAREA
    rawText = document.getElementById("rawText");
    rawdataContainer = document.getElementById("rawdata-container");
    updateRawText();

    // BEGIN CANVAS DRAWING LOOP
    requestAnimationFrame(drawBitcanvas);
}

function updateRawText(){
    if (showRaw){
        document.getElementById("rawdata-container").hidden=false;
        rawText.textContent = JSON.stringify(tileMap);
        rawText.cols = (mapColumns*2)+2;
        rawText.rows = mapRows;
    }
}

function toggleRaw(){
    rawButton = document.getElementById("toggleRawButton");
    if(showRaw){
        document.getElementById("rawdata-container").hidden=true;
        showRaw = false;
        rawButton.classList.remove("button-toggled");
        rawButton.textContent="raw";
    } else {
        document.getElementById("rawdata-container").hidden=false;
        showRaw = true;
        rawButton.classList.add("button-toggled");
        rawButton.textContent="raw_on";
    }
}

function toggleDebug(){
    debugButton = document.getElementById("toggleDebugButton");
    if(debug){
        debug = false;
        debugButton.classList.remove("button-toggled");
        debugButton.textContent="debug";
    } else {
        debug = true;
        debugButton.classList.add("button-toggled");
        debugButton.textContent="debug on";
    }
}

function getmousePosition(canvas, col_width_px, row_height_px, e){
    var rect = canvas.getBoundingClientRect();
    col_x = 0;
    row_y = 0;
    mouse_x = e.clientX - rect.left;
    mouse_y = e.clientY - rect.top;
    for (let c = 0; c < mouse_x; c+=col_width_px) {
        col_x = c;
    }
    mouse_col = col_x / col_width_px;
    for (let r = 0; r < mouse_y; r+=row_height_px) {
        row_y = r;
    }
    mouse_row = row_y / row_height_px;
    return {
        x: mouse_x,
        y: mouse_y,
        col: mouse_col,
        col_x: col_x,
        row: mouse_row,
        row_y: row_y
    };
}

function getTileImage(tile_index){
    // Returns HTMLImageElement for requested tile_index, defaulting to 0 if out of bounds
    // TODO - Default to -1 and fill missing tile image
    if (tile_index >= tiles.length) {
        if (debug) console.warn(`getTileImage was asked for tiles[${tile_index}] which doesn't exist. Defaulting to tiles[0]`);
        return tiles[0]
    }
    return tiles[tile_index];
}

function getTileValue(row,column){
    // Returns a tile value from the tileMap
    try {
        return tileMap[row][column];
    } catch (error) {
        return -1;
    }
}

function setTileValue(row,column,newValue){
    // Writes a tile value to the tileMap
    //TODO - VALIDATE newValue IS A VALID TILE BEFORE SETTING
    tileMap[row][column] = newValue;
}

function initializePallete(){
    // TODO - REPLACE SELECTED BIT HIGHLIGHTING WITH "CURRENT BRUSH" SECTION
    if (debug) console.log("initializePallete() initializing pallete...")
    // Draw bits
    for(var t = 0; t < tiles.length; ++t){
        if (debug) console.log(`initializePallete appending bit-${t}`);
        tile = getTileImage(t);
        tile.classList.add("bit")
        tile.id = 'bit-'+t;
        tile.brushvalue = t;
        tile.onclick = function() {
            if (debug) console.log(`initializePallete() changing selected bit to ${this.brushvalue}`);
            changeBrush(this.brushvalue);
        }
        tile.style.webkitFilter = `brightness(${tile_brightness_percent}%)`;
        bitpallete.appendChild(tile);
    }
    // Draw highlight behind selected bit
    if (debug) console.log(`initializePallete() highlighting bit-${currentBrush}`);
    tile = document.getElementById(`bit-${currentBrush}`);
    tile.style.webkitFilter = "brightness(100%)";
    tile.classList.remove("bit");
    tile.classList.add("bit-selected");
}

function changeBrush(new_value){
    old_value = currentBrush;
    // remove bit-selected class from old brush in bit-pallete
    if (debug) console.log(`changeBrush(${new_value}) unselecting bit-${old_value}'s classes`);
    tile = document.getElementById(`bit-${old_value}`);
    tile.classList.remove("bit-selected");
    tile.classList.add("bit");
    tile.style.webkitFilter = `brightness(${tile_brightness_percent}%)`;
    // add bit-selected class to new brush in bit-pallete
    if (debug) console.log(`changeBrush(${new_value}) updating bit-${new_value}'s classes`);
    tile = document.getElementById(`bit-${new_value}`);
    tile.classList.remove("bit");
    tile.classList.add("bit-selected");
    tile.style.webkitFilter = "brightness(100%)";
    // update currentBrush
    currentBrush = new_value;
}

function newCanvas(){
    // set warning message and unhide confirm-container
    document.getElementById("confirm-message").textContent="This will clear the canvas! Are you sure?";
    document.getElementById("confirm-container").hidden=false;
    // set yes button to clear canvas then hide confirm-container
    document.getElementById("confirm-yesButton").onclick = function() {
        if (debug) console.log(`newCanvas() clearing canvas...`);
        clearTilemap();
        document.getElementById("confirm-container").hidden=true;
        currentFilename = getTimestamp();
        if (debug) console.log(`newCanvas() set currentFilename to ${currentFilename}`);
    }
    // set no button to do nothing and hide confirm-container
    document.getElementById("confirm-noButton").onclick = function () {
        document.getElementById("confirm-container").hidden=true;
    }
}


/**
 * Clears the tilemap
 */
function clearTilemap(){
    var rowCount = 0;
    for (let y in tileMap) {
        rowCount++;
        var columnCount = 0;
        for (let x in tileMap[y]) {
            columnCount++;
            tileMap[y][x] = 0;
        }
    }
    if (debug) console.log(`clearTilemap() cleared ${rowCount} rows of ${columnCount} tiles`);
}

function drawBitcanvas(){
    // TODO - Avoid redrawing duplicate frames
    if(bitcanvasContext==null) { return; }
    // Calculate FPS
    var sec = Math.floor(Date.now()/1000);
    if(sec!=currentSecond){
        currentSecond = sec;
        framesLastSecond = frameCount;
        frameCount = 1;
    }
    else { frameCount++; }
    // Draw tiles per tileMap
    bitcanvas.style.webkitFilter = `brightness(${tile_brightness_percent}%)`;
    if (gpuKiller) bitcanvasContext.filter = `brightness(${tile_brightness_percent}%)`;
    for(var y = 0; y < mapRows; ++y){
        for(var x = 0; x < mapColumns; ++x){
            bitcanvasContext.drawImage(getTileImage(tileMap[y][x]), x*tileWidth, y*tileHeight);
        }
    }
    if (gpuKiller) bitcanvasContext.filter = "brightness(100%)";

    // Draw tile frame and current brush under mouse cursor if showBrush is true
    // TODO - Pull this out to separate canvas so we can keep the brightness 100%
    if (showBrush) {
        if(brushing){
            bitcanvasContext.fillStyle = "#ffffff";
        } else{
            bitcanvasContext.fillStyle = "#00ff00";
        }
        bitcanvasContext.fillRect(mousePosition.col_x-1, mousePosition.row_y-1, tileWidth+2, tileHeight+2);
        bitcanvasContext.fillStyle = "#000000";
        bitcanvasContext.drawImage(getTileImage(currentBrush), mousePosition.col_x, mousePosition.row_y);
    }

    // Draw FPS counter and debug info
    // TODO - Draw shape behind debug text
    if (debug) {
        bitcanvasContext.fillStyle = "#00ff00";
        bitcanvasContext.fillText(
            "FPS: " + framesLastSecond
            + "   mousePosition x:" + mousePosition.x + " y:"+ mousePosition.y
            + "   tileMap[" + mousePosition.row + "][" + mousePosition.col + "]=" + getTileValue(mousePosition.row,mousePosition.col)
            + "   brush=" + currentBrush
            + "   brushing=" + brushing,8,16
        );
    }

    // Update rawText area
    updateRawText();

    // Request next frame, looping this function
    requestAnimationFrame(drawBitcanvas);
}


/**
 * Lazy HTML Image Element constructor
 * @param {string} src filepath to image source
 * @returns {HTMLImageElement} a new HTMLImageElement with the given src property
 */
 function newImage(src){
    var tmp = new Image();
    tmp.src = src;
    return tmp
}

function getTimestamp(){
    var t = new Date();
    var dd = String(t.getDate()).padStart(2,'0');
    var mm = String(t.getMonth() + 1).padStart(2,'0');
    var yyyy = t.getFullYear();
    var hh = String(t.getHours()).padStart(2,'0');
    var mi = String(t.getMinutes()).padStart(2,'0');
    return (`${yyyy}-${mm}-${dd} ${hh}${mi}`);
}

function downloadJSON(data, filename) {
    var json = JSON.stringify(data);
    var blob = new Blob([json], { type: "application/json;charset=utf-8" });
    var e = document.createElement('a');
    e.href = URL.createObjectURL(blob);
    e.setAttribute('download', filename);
    e.click();
    if (debug) console.log(`downloadJSON() opened save dialog`)
}

function uploadJSON(){
    var e = document.createElement('div');
    e.innerHTML = '<input type="file" accept="application/json">';
    var fileInput = e.firstChild;
    fileInput.addEventListener('change', function() {
        var file = fileInput.files[0];
        if (debug) console.log(`uploadJSON() opening ${file.name}...`);
        if (file.name.match(/\.(txt|json)$/)) {
            var reader = new FileReader();
            reader.onload = function() {
                var blob = reader.result;
                var json = JSON.parse(blob);
                tileMap = json;
            };
            reader.readAsText(file);
            currentFilename = file.name;
            if (debug) console.log(`uploadJSON() set currentFilename to ${currentFilename}`);
        } else {
            alert("File not supported, .txt or .json files only");
        }
    });
    fileInput.click();
}

function openCanvas(){
    uploadJSON();
}

function saveCanvas(filename=currentFilename){
    if (debug) console.log(`saveCanvas() saving tileMap '${filename}'...`);
    downloadJSON(tileMap, filename);
}

function exportCanvas(filename=currentFilename){
    // get canvas data
    if (debug) console.log(`exportCanvas() exporting tileMap '${filename}' to PNG...`);
    var image = bitcanvas.toDataURL();
    var tmp = document.createElement('a');
    tmp.download = `${filename}.png`;
    tmp.href = image;
    tmp.click();
}