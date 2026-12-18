"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [src,dest]=process.argv.slice(2);
const clip="clip-BQWEK11O.js",vision="snip-vision.cjs";
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,"\n");
const write=(name,s)=>fs.writeFileSync(path.join(dest,name),s);
function checked(file,hash){
 const raw=fs.readFileSync(path.join(src,file),'utf8');
 assert.equal(crypto.createHash('sha256').update(raw).digest("hex").toUpperCase(),hash,file);
 return raw;
}
const old=checked(vision,"54EA812E0B17CBEC510B6CAC30A3BC9C90ABD449146F4168DFA475F3921B1525");
const idx=old.indexOf('function install(electron,capture,options={})');
assert.ok(idx>0);
const api=old.slice(0,idx).replace("const path=require('node:path');","").replace(/const labels=.*\n/,"")+read("install.js");
let s=checked(clip,"660D5A0BE9913D9A260FBFA28644CED1469FBCBCBFEE3E7D25D6472B61B8B655");
function replace(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
const panel=read('panel.js').replace('__PANEL_HTML__',()=>JSON.stringify(read('panel.html')));
replace('async function runVision(mode){',panel+'\nasync function runVision(mode){');
replace([
 '    const opened=await require("electron").ipcRenderer.invoke("es-vision:open",mode,bytes);',
 '    if(quickPreview.cancelled)return;',
 '    if(opened)toolsX.close.f();',
 '    else snipRecall.notice("请先关闭其他识别结果窗口，再重试");'
].join('\n'),'    if(snipRecall.active||longRunning)return;\n    await esVisionPanel.open(mode,bytes);');
replace('无法打开识别窗口，请重试','无法显示识别结果，请重试');
replace('async function closeWin() {\n  quickPreview.stop();','async function closeWin() {\n  esVisionPanel.dismiss();\n  quickPreview.stop();');
replace('    longFX="y";snipLongWarning="";','    esVisionPanel.dismiss();\n    longFX="y";snipLongWarning="";');
replace('    if(!document.getElementById("es-recall-css")){','    esVisionPanel.dismiss();\n    if(!document.getElementById("es-recall-css")){');
replace('    at(dock,left,top);','    at(dock,left,top);\n    esVisionPanel.sync();');
replace('  if(ev.target?.closest?.("input,textarea,select,button,[contenteditable=true]")||','  if(ev.target?.id==="es-vision-panel" || ev.target?.closest?.("input,textarea,select,button,[contenteditable=true]")||');
replace('    if(!simple || !(older||newer) || quickPreview.cancelled || longRunning || snip.busy ||','    if(e.target?.id==="es-vision-panel" || !simple || !(older||newer) || quickPreview.cancelled || longRunning || snip.busy ||');
write(vision,api);write(clip,s);
