// Exercise the exact packaged functions with synthetic windows and canvas data.
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const [dir, prefs, before] = process.argv.slice(2);
const read = (file) => fs.readFileSync(file, 'utf8');
const code = read(path.join(dir, 'clip-BQWEK11O.js'));
const screen = read(path.join(dir, 'screenShot-DNkyzGJ5.js'));
const config = JSON.parse(read(prefs));
const original = JSON.parse(read(before));
const expected = structuredClone(original);
expected.框选 ??= {};
expected.框选.自动框选 ??= {};
expected.框选.自动框选.图像识别 = false;
expected.框选.识别窗口 = false;
assert.deepEqual(config, expected);
assert.equal(config.全局工具快捷键.copy,'Alt+S');
assert.equal(config.全局工具快捷键.save,'Alt+C');
assert.ok(config.保存.保存并复制 && config.保存.快速保存);
const cut = (src, a, b) => {
    const i = src.indexOf(a), j = src.indexOf(b, i + 1);
    assert.ok(i >= 0 && j > i, a);
    return src.slice(i,j);
};
const load = (src, scope) => new Function(...Object.keys(scope),src)(...Object.values(scope));
async function testScreen() {
    assert.ok(code.includes('await screenShots(_displays, imgBuffer, 识别窗口)'));
    let calls = 0;
    const capture = load(cut(screen,'async function dispaly2screen','function emptyImageData')+
        'return dispaly2screen;', {
            _command: '', _useXDGDesktopProtal: false,
            Screenshots: {Monitor:{all:()=>[]},Window:{all:()=>{calls++;return [1]}}},
            getWindowInfos:(_,list)=>list
        });
    assert.deepEqual((await capture([],null,config.框选.识别窗口)).window, []);
    assert.equal(calls,0);
    assert.deepEqual((await capture([])).window,[1]);
    assert.equal(calls,1);
    assert.ok(code.includes('if (store.get("框选.自动框选.图像识别")) setTimeout(ensureImageEdge, 0);'));
    console.log('PASS: scans disabled for capture, other callers retain window lookup');
}
function testHints(){
    const edgeRect=[{x:0,y:0,width:900,height:900,type:'system'}];
    let hints;
    const hint = load('let rectInRect;'+cut(code,'function inEdge(','function setEdge(')+'return inEdge;', {
        rectSelect:false, drawingMode:false, edgeRect, 识别窗口:config.框选.识别窗口,
        setEdge:rs=>hints=rs
    });
    hint({x:10,y:20});assert.deepEqual(hints,[]);
    for(let i=50;i>0;i--) edgeRect.push({x:2,y:6,width:i+10,height:i+15,type:'image'});
    hint({x:10,y:20});assert.deepEqual(hints,[[2,6,11,16]]);
    hint({x:100,y:100});assert.deepEqual(hints,[]);
    console.log('PASS: no auto boxes, one hint when explicitly invoked');
}
function testPointer(){
    const frames=[],drawn=[],document={};
    load('let nowMouseE;'+cut(code,'let pointerFramePending','drawBar.addEventListener("mousedown"'),{
        requestAnimationFrame:f=>frames.push(f),document, rightKey:true,renderClip:e=>drawn.push(e)
    });
    for(let n=1;n<=100;n++)document.onmousemove(n);
    assert.equal(frames.length,1);frames.shift()();
    document.onmousemove(101);frames.shift()();assert.deepEqual(drawn,[100,101]);
    console.log('PASS: 100 mousemoves before a frame -> one draw at the last position');
}
function testExport(){
    const draws=[],mainCanvas={getContext:()=>({getImageData:()=>1})};
    const fabricCanvas={size:()=>0,discardActiveObject(){},renderAll(){},toCanvasElement:()=> 'layer'};
    const document={createElement:()=>({getContext:()=>({drawImage:(...args)=>draws.push(args),putImageData(){}})})};
    const crop=load(cut(code,'function getClipPhoto()','async function getBlob(')+'return getClipPhoto;',{
        document,mainCanvas,fabricCanvas,isRect:true,finalRect:[10,20,320,160]
    });
    const out=crop(); assert.deepEqual([out.width,out.height],[320,160]);
    assert.deepEqual(draws.shift(),[mainCanvas,10,20,320,160,0,0,320,160]);
    fabricCanvas.size=()=>1;crop();assert.deepEqual(draws.shift(),['layer',0,0]);
    console.log('PASS: exact rectangular crop and retained annotation overlay');
}
(async()=>{await testScreen();testHints();testPointer();testExport()})().catch(e=>{console.error(e);process.exitCode=1});
