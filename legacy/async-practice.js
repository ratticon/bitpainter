let text1 = null;
let text2 = null;
let text3 = null;

window.onload = function() {
    text1=document.getElementById("text1");
    text2=document.getElementById("text2");
    text3=document.getElementById("text3");
    text1.textContent='TEST';
    updateText1();
    updateText2();
    updateText3();
    updateText();
}

async function updateText() {
    await updateText1();
    await updateText2();
    await updateText3();
    console.log('all text updated');
}

async function updateText1(){
    console.log('text1 updated.');
}

async function updateText2(){
    console.log('text2 updated.');
}

async function updateText3(){
    console.log('text3 updated.');
}