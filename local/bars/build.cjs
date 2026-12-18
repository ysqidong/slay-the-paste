"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const [prev,out]=process.argv.slice(2),clip="clip-BQWEK11O.js",main="main.js";
function load(file,checksum){
 const t=fs.readFileSync(path.join(prev,file),"utf8");
 assert.equal(crypto.createHash("sha256").update(t).digest("hex").toUpperCase(),checksum);return t;
}
let s=load(clip,"E0CCC2CAFA9DD1A205936444539967BF0D98F3722A8075765F4FE362C1A62BDA");
let m=load(main,"970CB2499314F4DA43C2118086CA77077E9C4331FB1939679DAAE31C0F13EEFE");
function once(code,from,to){assert.equal(code.split(from).length,2,from);return code.replace(from,()=>to);}
function patch(a,b){s=once(s,a,b);}
const left=s.indexOf("// Local capture controls. Image contours"),right=s.indexOf("function showSnipTarget(step=0)",left);
assert.ok(left>0&&right>left);
patch(s.slice(left,right),fs.readFileSync(path.join(__dirname,"levels.js"),"utf8")+"\n");
patch("snip.windows.push({r, z:w.z()});","snip.windows.push({r,z:w.z(),hwnd:w.id(),pid:w.pid(),left,top});");
patch("function resetImageEdge() {\n  resetSnipLevel();","function resetImageEdge() {\n  stpSurface=null;stpProbe?.close();stpProbe=null;\n  resetSnipLevel();");
patch("  const data = canvas.getContext(\"2d\")?.getImageData(0, 0, width, height);",
 '  const original=snip.mode?screenShotCache.get(nowScreenId):null;\n  const data=original?.width===width&&original?.height===height&&original.data?{data:original.data.slice()}:canvas.getContext("2d")?.getImageData(0,0,width,height);');
patch("    if (!cancelled && !snip.picked) holdSnipShift(held);","    if (!cancelled && !snip.picked){stpShiftReady=true;holdSnipShift(held||stpHeld);}");
patch("function holdSnipShift(held) {","function holdSnipShift(held) {\n  if(!held)stpProbe?.close();");
patch("  holdSnipShift(ev.shiftKey);\n  const target = ev.shiftKey && !snip.picked ? targetAt(src2pXYdb(p)) : null;",
 '  const shift=ev.shiftKey||stpHeld;\n  holdSnipShift(shift);\n  const spot=src2pXYdb(p);\n  const target=shift&&!snip.picked?(snip.target&&stpKit.within(snip.target,spot)&&snip.level&&Math.hypot(spot.x-snip.level.x,spot.y-snip.level.y)<1?snip.target:targetAt(spot)):null;');
patch("    holdSnipShift(e25.shiftKey);","    holdSnipShift(stpHeld||e25.shiftKey);");
patch("function selectSnip(ev) {","function selectSnip(ev) {\n  releaseStp();");
patch("async function closeWin() {","async function closeWin() {\n  releaseStp(true);");
patch("    snip.picked=true;snip.target=null;snip.shift=false;rectSelect=true;snip.start=null;",
 '    releaseStp();\n    snip.picked=true;snip.target=null;snip.shift=false;rectSelect=true;snip.start=null;');
patch("detail:e.detail, shiftKey:e.shiftKey, ctrlKey:e.ctrlKey, bubbles:true, cancelable:true",
 "detail:e.detail, shiftKey:e.shiftKey||stpHeld, ctrlKey:e.ctrlKey, bubbles:true, cancelable:true");
patch("!(snip.shift||ev.shiftKey)","!(snip.shift||stpHeld||ev.shiftKey)");
patch('window.addEventListener("blur", () => holdSnipShift(false));','window.addEventListener("blur",()=>{stpHeld=false;holdSnipShift(false);});');
patch('  if (ev.key === "Shift" && !ev.repeat) holdSnipShift(true);','  if(ev.key==="Shift"&&!snip.picked){ev.preventDefault();if(!ev.repeat)holdSnipShift(true);}');
patch('window.addEventListener("keyup", ev => {if (ev.key === "Shift") holdSnipShift(false);}, true);','window.addEventListener("keyup",ev=>{if(ev.key==="Shift"){if(snip.mode&&!snip.picked)ev.preventDefault();stpHeld=false;holdSnipShift(false);}},true);');
m=once(m,"function createClipWindow() {",'const shiftGuard=require("./selection/guard.cjs").create(electron,()=>clipWindow);\nfunction createClipWindow() {');
m=once(m,"  if (win.isVisible()) { win.focus(); return; }\n  activeSnipTiming=timing;",'  if (win.isVisible()) { win.focus(); return; }\n  if(!data&&(type==="copy"||type==="save"))shiftGuard.begin(win);\n  activeSnipTiming=timing;');
m=once(m,"  win.focus();\n}\nasync function sendCaptureEvent","  win.focus();\n  shiftGuard.arm(win);\n}\nasync function sendCaptureEvent");
for(const fn of ["exitFullScreen","hideClip"]){
 const sig="function "+fn+"() {";
 m=once(m,sig,sig+"\n  shiftGuard.clear();");
}
fs.writeFileSync(path.join(out,clip),s);
fs.writeFileSync(path.join(out,main),m);
fs.copyFileSync(path.join(prev,"screenShot-DNkyzGJ5.js"),path.join(out,"screenShot-DNkyzGJ5.js"));
const dest=path.join(out,"selection");
fs.mkdirSync(dest,{recursive:true});
for(const f of ["guard.cjs","panels.cjs","probe.cjs"])fs.copyFileSync(path.join(__dirname,f),path.join(dest,f));
for(const f of ["local-shift.node","bounds.exe"])fs.copyFileSync(path.join(out,f),path.join(dest,f));
console.log("PASS rebuilt selection, unchanged capture source");
