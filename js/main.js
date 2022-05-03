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
let debug = true;
var gpuKiller = false;

// Initialize variables and counters
let bitcanvasContext = null;
var mousePosition = {
    x: 0, y: 0,
    row: 0, col: 0,
    last_row: 0, last_col: 0,
    cell_x: 0, cell_y: 0,
    changed_cell: false
};
let tileMapModified = false;
let redrawNeeded = true;
let currentSecond = 0, frameCount = 0, framesLastSecond = 0;
let showBrush = false;
let showRaw = true;
let currentBrush = '#';
let brushing = false;
let currentFilename = getTimestamp();
if (debug) console.log(`CurrentFilename set to \'${currentFilename}\'`)

// Define tile map dimensions
let tileMap = []
let mapRows = 0;
let mapColumns = 0;
let tileWidth = 8;
let tileHeight = 16;

// Define initial tile map
async function initializeTilemap() {
    let tileMapString = `1/-#--------------------------------------------------------------------------80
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
30----------------------------------------------------------------------------8\u03A9`;
    // TEST - Convert tileMapString to tileMap arrays
    let tileMapLines = tileMapString.split('\n');
    tileMap = [];
    for (let row = 0; row < tileMapLines.length; row++) {
        tileMap.push(tileMapLines[row].split(''));
    }
    mapRows = tileMap.length;
    mapColumns = tileMap[0].length;
    tileMapModified = true;
    return true;
}


// Define tile image sources
let bitsetsIndexPath = 'bitsets/bitsets_index.json';
let bitset_map = [];
let currentBitset = 'zap-ext-vga16';
let tiles = {};

// Define tile brightness (DOS-like gray = 68%)
let tile_brightness_percent = 68;

/**
 * Fetches data from bitsets/bitsets_index.json and loads into bitsets_available[] Array.
 */
async function loadBitsetsIndex() {
    try {
        let response = await fetch(bitsetsIndexPath);
        let data = await response.json();
        bitsets_available = data.bitsets;
        if (debug) console.log(`loadBitsetsIndex: ${bitsetsIndexPath} defines ${bitsets_available.length} bitsets`);
        tmp = [];
        for (let i = 0; i < bitsets_available.length; i++) {
            tmp.push(bitsets_available[i].name)
        }
        if (debug) console.log(`loadBitsetsIndex: Available bitsets: ${tmp}`);
        return true;
    } catch(error){
        console.log(`loadBitsetsIndex: Failed to download ${bitsetsIndexPath}`)
        console.log(error);
        return false;
    }
}

/**
 * Loads a bitset {name} into the tiles array
 * @param {string} name name of bitset to load (as defined by name property in bitsets_index.json)
 * @returns {boolean} true if successful
 */
async function loadBitset(name) {
    try {
        // Return false if bitsets_available is empty
        if (bitsets_available.length < 1) {
            console.error(`loadBitset(\'${name}\') failed: bitsets_available[] is empty`);
            return false
        }
        // Locate index of requested bitset
        // Fail if requested bitset not found in bitsets[]
        var set_index = -1;
        for (let i = 0; i < bitsets_available.length; i++) {
            if (bitsets_available[i].name == name){
                if (debug) console.log(`loadBitset(${name}) found \'${name}\' at bitsets_available[${i}]`);
                set_index = i;
                break
            }
        }
        if(set_index < 0){
            console.error(`loadBitset(\'${name}\') failed: \'${name}\' not found in bitsets_available[]`);
        }
        // Fetch map.json file containing unicode mappings and store in map_path
        bitset_path = `bitsets/${bitsets_available[set_index].path}/`;
        map_path = bitset_path + "map.json";
        if (debug) console.log(`loadBitset loading ${map_path}...`);
        let response = await fetch(map_path);
        let bitset_map = await response.json();
        if (debug) console.log(`loadBitset read ${bitset_map.bits.length} bits.`);
            // Load the bitset bits into tiles[]
            tiles = {};
            for (let t = 0; t < bitset_map.bits.length; t++) {
                tile_name = bitset_map.bits[t].split('.',1)[0];
                tile_path = `${bitset_path}${bitset_map.bits[t]}`;
            //  if (debug) console.log(`loadBitset(${name}) appending tile ${tile_name} (${tile_path})`);
                tiles[tile_name] = newImage(tile_path);
        }
        return true;
    } catch (error) {
        console.error(`loadBitset(\'${name}\') failed:`);
        console.error(error);
        return false
    }
}

window.onload = function() {
    // SET UP BITCANVAS
    let bitcanvas = document.getElementById("bitcanvas");
    bitcanvasContext = bitcanvas.getContext("2d");
    bitcanvasContext.font = "12px monospace";

    // SET UP BITCANVAS MOUSE TRACKING AND BRUSHING TRIGGERS
    bitcanvas.addEventListener('mousemove', function(e) {
        mousePosition = getmousePosition(bitcanvas, tileWidth, tileHeight, e);
        if(mousePosition.changed_cell){
            redrawNeeded = true;
        }
        if (brushing){
            setTileValue(mousePosition.row,mousePosition.col,currentBrush);
            redrawNeeded = true;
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
        brushing = true;
        redrawNeeded = true;
    }, false);
    bitcanvas.addEventListener('mouseup', function(e){
        brushing = false;
    }, false);

    // SET UP RAW DATA TEXTAREA
    // rawText = document.getElementById("rawText");
    // rawdataContainer = document.getElementById("rawdata-container");
    updateRawText();

    // SET UP BIT PALLETE (LOAD IMAGES - SLOW)
    bitpallete = document.getElementById("bitpallete-container");
    startup();
}

async function startup(){
    let bitsetIndex_loaded = await loadBitsetsIndex();
    console.log(`bitsetIndex_loaded=${bitsetIndex_loaded}`);
    let bitset_loaded = await loadBitset(currentBitset);
    console.log(`bitset_loaded=${bitset_loaded}`);
    let pallete_initialized = await initializePallete();
    console.log(`pallete_initialized=${pallete_initialized}`);
    let bitcanvas_initialized = await initializeTilemap();
    let startup_delay = await delay(300);
    // BEGIN CANVAS DRAWING LOOP
    if (debug) console.log("STARTING ANIMATION!");
    requestAnimationFrame(drawBitcanvas);
}

async function delay(ms) {
    return new Promise(resolve => {
        setTimeout(() => { resolve('') }, ms);
    })
}

function updateRawText(){
    if (showRaw){
        if (debug) console.log("UPDATING RAW TEXT");
        const rawText = document.getElementById("rawText")
        document.getElementById("rawdata-container").hidden=false;
        rawText.textContent = tileMap.map(function (row) {
            return row.join('');
        }).join('\n');
        // console.log(`mapColumns=${mapColumns}`);
        // console.log(`mapRows=${mapRows}`);
        rawText.cols = mapColumns;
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
    redrawNeeded = true;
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
    redrawNeeded = true;
}

function getmousePosition(canvas, col_width_px, row_height_px, e){
    var rect = canvas.getBoundingClientRect();
    var mouse_x = ((e.clientX - rect.left)|0);
    var mouse_y = ((e.clientY - rect.top)|0);

    // Calculate current row number and cell y coordinate
    var cell_y = 0;
    for (let r = 0; r < mouse_y; r+=row_height_px) {
        cell_y = r;
    }
    var mouse_row = cell_y / row_height_px;

    // Calculate current column number and cell x coordinate
    var cell_x = 0;
    for (let c = 0; c < mouse_x; c+=col_width_px) {
        cell_x = c;
    }
    var mouse_col = cell_x / col_width_px;

    // Check if cursor entered a new cell
    var changed_cell = false;
    if ((mouse_row != mousePosition.row)||(mouse_col != mousePosition.col)){
        changed_cell = true;
    }
    return {
        x: mouse_x,
        y: mouse_y,
        row: mouse_row,
        col: mouse_col,
        cell_x: cell_x,
        cell_y: cell_y,
        changed_cell: changed_cell
    };
}

function getTileImage(tile_name){
    // Returns HTMLImageElement for requested tile_index, defaulting to 0x00 if tile_name is unavailable
    if(tiles[tile_name]){
        // if (debug) console.log(`getTileImage(${tile_name}) returning ${tiles[tile_name]}`);
        return tiles[tile_name];
    } else {
        // TODO - Try bumping up one hex address. e.g. 0x2d -> 0x02d BEFORE DOING THIS, CHECK WHY BLANK CANVAS IS BAD.
        if (debug) console.warn(`getTileImage was asked for tile ${tile_name} which doesn't exist. Returning 0x000`);
        return tiles['0x000'];
    }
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
    var oldValue = tileMap[row][column];
    // newValue = hexToChar(newValue);
    if (oldValue != newValue){
        tileMap[row][column] = newValue;
        if (debug) console.log(`setTileValue(${row},${column},${newValue}) changed [${row}][${column}] from '${oldValue}' to '${tileMap[row][column]}'`);
    }
    tileMapModified = true;
}

async function initializePallete(){
    // TODO - REPLACE SELECTED BIT HIGHLIGHTING WITH "CURRENT BRUSH" SECTION
    if (debug) console.log("initializePallete() initializing pallete...")
    try {
        // Generate enough hex addresses for bitset
        let bitNames = []
        while (bitNames.length < Object.keys(tiles).length) {
            bitNames.push(`0x${bitNames.length.toString(16).padStart(3,0)}`);
        }
        if (debug) console.log(`bitNames[] contains ${bitNames.length} keys`);
        if (debug) console.log(`tiles{} contains ${Object.keys(tiles).length} keys`);

        // Draw bits
        bitNames.forEach(bitName => {
            // if (debug) console.log(`initializePallete appending bit-${bitName}`);
            tile = getTileImage(bitName);
            tile.classList.add("bit")
            tile.id = `bit-${bitName}`;
            tile.brushvalue = hexToChar(bitName);
            tile.onclick = function() {
                if (debug) console.log(`initializePallete() changing selected bit to ${this.brushvalue}`);
                changeBrush(this.brushvalue);
            }
            tile.style.webkitFilter = `brightness(${tile_brightness_percent}%)`;
            bitpallete.appendChild(tile);
        });
        // Draw highlight behind selected bit
        currentBit = 'bit-' + charToHex(currentBrush);
        if (debug) console.log(`initializePallete() highlighting ${currentBit}`);
        tile = document.getElementById(currentBit);
        tile.style.webkitFilter = "brightness(100%)";
        tile.classList.remove("bit");
        tile.classList.add("bit-selected");
        redrawNeeded = true;
        return true
    } catch {
        return false
    }
}

function changeBrush(new_value){
    old_value = currentBrush;
    oldBit = `bit-${charToHex(currentBrush)}`;
    // remove bit-selected class from old brush in bit-pallete
    if (debug) console.log(`changeBrush(${new_value}) unselecting ${oldBit}'s classes`);
    tile = document.getElementById(oldBit);
    tile.classList.remove("bit-selected");
    tile.classList.add("bit");
    tile.style.webkitFilter = `brightness(${tile_brightness_percent}%)`;
    // add bit-selected class to new brush in bit-pallete
    newBit = `bit-${charToHex(new_value)}`;
    if (debug) console.log(`changeBrush(${new_value}) updating ${newBit}'s classes`);
    tile = document.getElementById(newBit);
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
        redrawNeeded = true;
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
            tileMap[y][x] = ' ';
        }
    }
    if (debug) console.log(`clearTilemap() cleared ${rowCount} rows of ${columnCount} tiles`);
}

function drawBitcanvas(){
    if(bitcanvasContext==null) {
        console.error("drawBitcanvas: bitcanvasContext=null!");
        return false;
    }
    // Calculate FPS
    var sec = Math.floor(Date.now()/1000);
    if(sec!=currentSecond){
        currentSecond = sec;
        framesLastSecond = frameCount;
        frameCount = 1;
    }
    else { frameCount++; }

    // Draw tiles per tileMap if redrawNeeded
    if (redrawNeeded){
        bitcanvasContext.clearRect(0, 0, bitcanvas.width, bitcanvas.height);
        bitcanvas.style.webkitFilter = `brightness(${tile_brightness_percent}%)`;
        if (gpuKiller) bitcanvasContext.filter = `brightness(${tile_brightness_percent}%)`;
        if (debug) console.log("REDRAWING TILES");
        for(var y = 0; y < tileMap.length; ++y){
            for(var x = 0; x < tileMap[y].length; ++x){
                tile_name = charToHex(tileMap[y][x]);
                bitcanvasContext.drawImage(getTileImage(tile_name), x*tileWidth, y*tileHeight);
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
            bitcanvasContext.fillRect(mousePosition.cell_x-1, mousePosition.cell_y-1, tileWidth+2, tileHeight+2);
            bitcanvasContext.fillStyle = "#000000";
            bitcanvasContext.drawImage(getTileImage(charToHex(currentBrush)), mousePosition.cell_x, mousePosition.cell_y);
        }

        // Update rawText area
        if (tileMapModified) {
            updateRawText();
            tileMapModified = false;
        }
        // Reset redrawNeeded
        redrawNeeded = false;
    }

    // Draw FPS counter and debug info
    // TODO - Draw shape behind debug text
    // TODO - Move debug info off of canvas
    if (debug) {
        bitcanvasContext.fillStyle = "#002222";
        bitcanvasContext.fillRect(0,0,99999,24);
        bitcanvasContext.fillStyle = "#00ff00";
        var currentTile = getTileValue(mousePosition.row,mousePosition.col);
        bitcanvasContext.fillText(
            `FPS: ${framesLastSecond}   `
            + `mousePosition x:${mousePosition.x} y:${mousePosition.y}   `
            + `tileMap[${mousePosition.row}][${mousePosition.col}]=${currentTile}(${charToHex(currentTile)})   `
            + `brush=${currentBrush}(${charToHex(currentBrush)})   `
            + `brushing=${brushing}`,8,16
        );
    }

    // Request next frame, looping this function
    // UNCOMMENT THIS FOR LOOPHELL
    requestAnimationFrame(drawBitcanvas);
    return true;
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

async function uploadJSON(){
    try {
        var e = document.createElement('div');
        e.innerHTML = '<input type="file" accept="application/json">';
        var fileInput = e.firstChild;
        fileInput.addEventListener('change', function() {
            var file = fileInput.files[0];
            if (debug) console.log(`uploadJSON() opening ${file.name}...`);
            if (file.name.match(/\.(txt|json)$/)) {
                var reader = new FileReader();
                reader.onload = function() {
                    try {
                        var blob = reader.result;
                        var json = JSON.parse(blob);
                        tileMap = json;
                        currentFilename = file.name;
                        if (debug) console.log(`uploadJSON() set currentFilename to ${currentFilename}`);
                    } catch (error) {
                        alert(`Failed to parse ${file.name}`);
                        return false;
                    }
                };
                reader.readAsText(file);
                console.log("FILE OPENED!");
                tileMapModified = true;
                redrawNeeded = true;
                return true;
            } else {
                alert("File not supported, .txt or .json files only");
                return false;
            }
        });
        fileInput.click();
    } catch (error) {
        console.error("uploadJSON() failed:");
        console.error(error);
        return false;
    }
}

async function openCanvas(){
    let file_opened = await uploadJSON();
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

function charToHex(char){
    // return hex conversion of char
    try {
        char = String(char);
        result = '0x' + char.charCodeAt(0).toString(16).padStart(3,0);
        // if (debug) console.log(`charToHex(${char}) -> ${result}`);
        return result
    } catch (error) {
        // console.error(`charToHex(${char}) -> ${result}`);
        return '0x000'
    }
}

function hexToChar(hexString){
    result = String.fromCharCode(hexString);
    // if (debug) console.log(`hexToChar(${hexString}) -> ${result}`);
    return result
}