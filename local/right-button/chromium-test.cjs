// In-process input targets only the offscreen, synthetic Electron test window.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
require("./test.cjs");
const main=path.join(process.argv[3],"resources/app/out/main/main.js");
const src=fs.readFileSync(main,"utf8");
assert(src.includes("offscreen:true") && src.includes("show:false"));
const a='  else setTimeout(()=>mainSend(instance.webContents,"test_run",[step]),80);';
assert.equal(src.split(a).length,2);
const b=[
 '  else if(step===7){',
 '    setTimeout(async()=>{',
 '     const wc=instance.webContents;',
 '     const send=type=>wc.sendInputEvent({type,button:"right",x:210,y:180,clickCount:1});',
 '     await wc.executeJavaScript("window.addEventListener(\\"gotpointercapture\\",()=>globalThis.testGotCapture=true,true)");',
 '     pendingButton=true;',
 '     send("mouseDown");',
 '     await new Promise(r=>setTimeout(r,100));',
 '     wc.sendInputEvent({type:"mouseMove",x:235,y:202,modifiers:["rightButtonDown"]});',
 '     await new Promise(r=>setTimeout(r,140));',
 '     const held=await wc.executeJavaScript("!!globalThis.testGotCapture && document.documentElement.style.display!==\\"none\\"");',
 '     assertTest.equal(held,true,"native pointer capture not retained for 240ms");',
 '     report("PASS Chromium held and dragged the right button before mouseUp");',
 '     pendingButton=false;pairs++;send("mouseUp");',
 '    },80);',
 '  }',
 a
].join('\n');
fs.writeFileSync(main,src.replace(a,()=>b));
