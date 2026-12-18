"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [prior,stage]=process.argv.slice(2),kit=path.join(stage,"rec-kit"),clipName="clip-BQWEK11O.js";
function read(name,expected){
 const file=fs.readFileSync(path.join(prior,name));
 assert.equal(crypto.createHash("sha256").update(file).digest("hex").toUpperCase(),expected);
 return file.toString();
}
let m=read("main.js","A75B5FB7D115DD23EF301A2C3C7DFF01ECEC4FEE34FC5308DAD5025B72B8F877");
let c=read(clipName,"FB4EA2F48926B3A5C9A59277FB09F8861283B20306164F776F0F0FCE89E5956C");
function swap(s,old,next){assert.equal(s.split(old).length,2,old);return s.replace(old,()=>next);}
m=swap(m,'snapRecord.install(electron,()=>clipWindow,createSuperRecorderWindow,()=>checkWin(_recorderTipWin)||longCompactActive);',
 'const compactRecord=require("./rec-kit/install.cjs").install(electron,()=>clipWindow,()=>checkWin(_recorderTipWin)||longCompactActive);');
m=swap(m,'mainOn("clip_recordx", ([opt]) => {\n  createSuperRecorderWindow(opt);','mainOn("clip_recordx", ([opt]) => {\n  if(!compactRecord.busy())createSuperRecorderWindow(opt);');
m=swap(m,'  electron.app.relaunch();\n  electron.app.exit(0);\n});\nmainOn("exit", () => {\n  electron.app.exit(0);',
 '  electron.app.relaunch();\n  electron.app.quit();\n});\nmainOn("exit", () => {\n  electron.app.quit();');
const start=c.indexOf("const snapWindowPicker=(()=>{"),end=c.indexOf("function initRecord() {",start);
assert.ok(start>0&&end>start&&c.slice(start,end).includes("snap:windows"));
c=c.slice(0,start)+fs.readFileSync(path.join(__dirname,"picker.js"),"utf8")+"\n"+c.slice(end);
c=swap(c,'  if(snip.mode && !canUseDesktop())return;\n  const mode2 = snip.mode ? "normal" : toolsX.record.el.gv;',
 '  if(snip.mode)return snapWindowPicker.open();\n  const mode2 = toolsX.record.el.gv;');
c=swap(c,'  add("record","录制选区",()=>toolsX.record.f());\n  add("recordWindow","录制应用窗口",()=>snapWindowPicker.open());',
 '  add("record","录屏 · 区域 / 窗口 / 全屏 / 即时重放",()=>snapWindowPicker.open());');
c=swap(c,'<circle cx="7" cy="10" r="1.5" fill="#ee5252" stroke="none"/>','<circle cx="7" cy="10" r="1.5" fill="currentColor" stroke="none"/>');
c=c.replace(/^\s*recordWindow:'<rect.*$/m,"");
c=swap(c,'  if(ev.target?.id==="es-vision-panel" || ev.target?.closest?.(', '  if(ev.target?.id==="es-record-picker" || ev.target?.id==="es-vision-panel" || ev.target?.closest?.(');
for(const f of ["bar.cjs","edge.cjs","engine.cjs","install.cjs"])fs.copyFileSync(path.join(__dirname,f),path.join(kit,f));
for(const f of ["ffmpeg.exe","capture-host.exe"])assert.ok(fs.statSync(path.join(kit,f)).size>0);
fs.writeFileSync(path.join(stage,"main.js"),m);
fs.writeFileSync(path.join(stage,clipName),c);
const tray=fs.readFileSync(path.join(prior,"tray.cjs"),"utf8");
fs.writeFileSync(path.join(stage,"tray.cjs"),swap(tray,"app.relaunch();app.exit(0);","app.relaunch();app.quit();"));
console.log("PASS original version check and build");
