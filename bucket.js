var filling = false;
showRaw = true;
debug = false;

tileMap = [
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

function bucketFill(data,start_y=0,start_x=0,fillValue='x'){
    if(filling){
        console.error('bucketfill cancelled - already filling!');
        return data;
    } else {
        filling = true;
    }
    // FAIL EARLY IF GIVEN INVALID START COORDINATE
    try {
        var startValue = data[start_y][start_x];
    } catch (error) {
    console.error(`bucketFill() cancelling fill: ${start_y}:${start_x} value is undefined`);
    filling = false;
    return data;
    }
    if (debug) console.log(`bucketFill() starting fill of '${fillValue}' at ${start_y}:${start_x}...`);
    // MASK INPUT DATA TO REDUCE COMPLEXITY - CURRENTLY UNUSED
    // var masked_data = data.map(function (row) {
    //     return row.map(function (cell){
    //         if (cell == startValue) return 1; return 0;
    //     });
    // });
    // console.log(masked_data);

    var output_data = data;
    // DO FILL
    output_data = cardinalFill(output_data,start_y,start_x,startValue,fillValue);
    filling = false;
    return output_data;
}

function cardinalFill(data,y,x,oldValue,newValue){
    // ENSURE Y AND X ARE INTEGERS
    x = parseInt(x);
    y = parseInt(y);
    if (!oldValue){
        console.error(`cardinalFill() cancelling fill: ${y}:${x} value is undefined`);
        return data;
    }
    if (debug) console.log(`cardinalFill() modifying ${y}:${x} '${oldValue}'-> '${newValue}'`);
    // ALWAYS SET CENTER POINT
    data[y][x]=newValue;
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
        if (next_y < 0 || next_x < 0 || next_y >= data.length){
            if (debug) console.warn(`skipping cardinal ${next_y}:${next_x} (invalid address)`);
            continue;
        }
        if (next_x > data[next_y].length){
            if (debug) console.warn(`skipping cardinal ${next_y}:${next_x} (invalid address)`);
            continue;
        }
        if(cell==0 && debug) console.log(`checking cardinal ${next_y}:${next_x} (NORTH)`);
        if(cell==1 && debug) console.log(`checking cardinal ${next_y}:${next_x} (EAST)`);
        if(cell==2 && debug) console.log(`checking cardinal ${next_y}:${next_x} (SOUTH)`);
        if(cell==3 && debug) console.log(`checking cardinal ${next_y}:${next_x} (WEST)`);
        if(data[next_y][next_x]==null){
            if (debug) console.warn(`skipping cardinal ${next_y}:${next_x} - data null`);
            continue;
        }
        if(data[next_y][next_x]==oldValue){
            // console.log('RECUR!');
            data = cardinalFill(data,next_y,next_x,oldValue,newValue);
        }
    }
    return data;
}


// TESTING
const sleep = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

window.onload = function() {
    rawText = document.getElementById("rawText");
    document.getElementById("rawdata-container").style.height = "480px";
    // tileMap = bucketFill(tileMap,0,0,'0');
    updateRawText();
    testFill(6,2);
    testFill(6,2);
    // testFill(1,1);
    // testFill(2,2);
    // testFill(3,4);
    // testFill(5,1);
    // testFill(0,1);
}

function testFill(row,col){
    console.log(`testing fill at row:${row} col:${col}`);
    tileMap = bucketFill(tileMap,row,col,'0');
    updateRawText();
}