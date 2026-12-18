// Exercise real renderer code using synthetic events in an offscreen Electron test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('../history-test.cjs');
const out=path.join(process.argv[3],'resources/app/out');
const main=path.join(out,'main/main.js'),clip=path.join(out,'renderer/assets/clip-BQWEK11O.js');
function patch(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}
let m=fs.readFileSync(main,'utf8'),s=fs.readFileSync(clip,'utf8');
m=patch(m,'mainOn("clip_close",()=>{',[
 'let pendingButton=false, pairs=0;',
 'mainOn("button_state",([down])=>{pendingButton=down;if(!down)pairs++;});',
 'mainOn("clip_close",()=>{',
 '  if(pendingButton)return fail(Error("Closed before right-button release, step "+step));',
 '  if(step===10 && pairs!==6)return fail(Error("Missing button sessions: "+pairs));'
].join('\n'));
s=patch(s,'if(test===0)document.body.dispatchEvent(new MouseEvent("mousedown",{button:2,bubbles:true,cancelable:true}));',
 'if(test===0)exerciseRight(document.body,"early").catch(e=>renderSend("test_fail",[e.stack]));');
s=patch(s,' const right=target=>target.dispatchEvent(new MouseEvent("mousedown",{button:2,bubbles:true,cancelable:true}));',
 ' const right=target=>exerciseRight(target,step);');
s=s.replaceAll('right(clipEl);return;','await right(clipEl);return;').replaceAll('right(toolBar);return;','await right(toolBar);return;');
s=patch(s,'    canvas.dispatchEvent(new PointerEvent("pointerdown",{button:2,bubbles:true,cancelable:true}));\n    right(document.body);','    await right(canvas);');
s+='\n'+fs.readFileSync(path.join(__dirname,"exercise.js"),"utf8");
fs.writeFileSync(main,m);fs.writeFileSync(clip,s);
