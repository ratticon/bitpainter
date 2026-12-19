showRaw = true;
debug = false;

var tileMap = [
    ['█','█','█','█','█','█','█','█','█'],
    ['█','░','░','░','█','█','░','░','█'],
    ['█','░','░','█','░','█','░','░','█'],
    ['█','░','█','░','░','░','█','█','█'],
    ['█','█','░','░','░','░','█','░','█'],
    ['█','░','█','█','█','░','█','░','█'],
    ['█','░','░','█','░','░','░','░','█'],
    ['█','░','░','█','░','░','░','░','█'],
    ['█','█','█','█','█','█','█','█','█']
];

mapRows = tileMap.length;
mapColumns = tileMap[0].length;

function updateRawText(){
    if (showRaw){
        rawText.textContent = tileMap.map(function (row) {
            return row.join('');
        }).join('\n');
        rawText.cols = mapColumns;
        rawText.rows = mapRows;
    }
}

function bucketFill(y,x,newValue){
    // ENSURE Y AND X ARE INTEGERS
    x = parseInt(x);
    y = parseInt(y);
    // Check current value
    var oldValue = tileMap[y][x];
    if (!oldValue){
        console.error(`bucketFill() cancelling fill: ${y}:${x} value is undefined`);
        return;
    }
    if(oldValue==newValue){
        return;
    }
    if (debug) console.log(`bucketFill() modifying ${y}:${x} '${oldValue}'-> '${newValue}'`);
    // ALWAYS SET CENTER POINT
    tileMap[y][x]=newValue;
    // CALCULATE CARDINAL CELL COORDINATES
    var cardinal_cells = []
    var north = [y-1, x  ];
    var east  = [y  , x+1];
    var south = [y+1, x  ];
    var west  = [y  , x-1];
    cardinal_cells.push(north,east,south,west);
    if (debug) console.log(`N:${north} E:${east} S:${south} W:${west}`);
    // CHECK EACH CARDINAL CELL AND RECUR IF NEEDING TO BE SET
    for (cell in cardinal_cells) {
        var next_y = cardinal_cells[cell][0];
        var next_x = cardinal_cells[cell][1];
        if (next_y < 0 || next_x < 0 || next_y >= tileMap.length){
            if (debug) console.warn(`skipping cardinal ${next_y}:${next_x} (invalid address)`);
            continue;
        }
        if (next_x > tileMap[next_y].length){
            if (debug) console.warn(`skipping cardinal ${next_y}:${next_x} (invalid address)`);
            continue;
        }
        if(cell==0 && debug) console.log(`checking cardinal ${next_y}:${next_x} (NORTH)`);
        if(cell==1 && debug) console.log(`checking cardinal ${next_y}:${next_x} (EAST)`);
        if(cell==2 && debug) console.log(`checking cardinal ${next_y}:${next_x} (SOUTH)`);
        if(cell==3 && debug) console.log(`checking cardinal ${next_y}:${next_x} (WEST)`);
        if(tileMap[next_y][next_x]==null){
            if (debug) console.warn(`skipping cardinal ${next_y}:${next_x} - data null`);
            continue;
        }
        if(tileMap[next_y][next_x]==oldValue){
            // console.log('RECUR!');
            bucketFill(next_y,next_x,newValue);
        }
    }
    return;
}


// TESTING
const sleep = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

window.onload = function() {
    rawText = document.getElementById("rawText");
    document.getElementById("rawdata-container").style.height = "480px";
    updateRawText();
    // testFill(6,2);
    // testFill(1,1);
    // testFill(2,2);
    // testFill(3,4);
    // testFill(5,1);
    // testFill(0,1);
    fillButton = document.getElementById("fillButton");
    fillButton.onclick = function() {
        testFill(0,0);
    }
}

function testFill(row,col){
    console.log(`testing fill at row:${row} col:${col}`);
    bucketFill(row,col,'X');
    updateRawText();
}