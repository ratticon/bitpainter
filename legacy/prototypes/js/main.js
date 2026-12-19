/*
bitpainter - browser-based bitmap editor inspired by ASCII/demoscene art
2022 ratticon
*/
window.onload = function(){
    bitcanvas = document.getElementById('bitcanvas');
    ctx = bitcanvas.getContext('2d');
  
    cursor = document.getElementById('cursor');
    c_ctx = cursor.getContext('2d');
    console.log("bitcanvas loaded.")

    /*TRY DRAWING SOME TILES ON THE CANVAS*/
    var tile_img = new Image();
    var tile_img_src ='bitsets/default/2.png'
    tile_img.onload = function(){
        ctx.drawImage(tile_img, 0, 0)
        ctx.drawImage(tile_img, 8, 0)
        ctx.drawImage(tile_img, 16, 0)
        ctx.drawImage(tile_img, 24, 0)
    }
    /*tile_img.src = 'bitsets/default/2.png'*/
    tile_img.src = tile_img_src;
}



