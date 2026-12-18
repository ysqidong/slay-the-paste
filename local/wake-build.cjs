// Rebuild from the validated 15.8.0 quick-preview package.
const path=require("node:path"), fs=require("node:fs"), assert=require("node:assert/strict");
const crypto=require("node:crypto");
const [src,dst]=process.argv.slice(2);
const clip="clip-BQWEK11O.js", screen="screenShot-DNkyzGJ5.js";
function read(name,hash){
  const data=fs.readFileSync(path.join(src,name),"utf8");
  assert.equal(crypto.createHash("sha256").update(data).digest("hex").toUpperCase(),hash);
  return data;
}
function edit(a,b) {
  assert.equal(s.split(a).length,2,a);
  s=s.replace(a,()=>b);
}
function save(name){fs.writeFileSync(path.join(dst,name),s);}
let s=read("main.js","D2E8AEEBA3DE79F8076790484D62BCE12BC82FDACD5E39467859BE37B427669F");
// On Windows the window is frameless and sized via setBounds, never simple-fullscreen.
// Leaving an unentered simple-fullscreen session restores a 32x38 default rectangle.
assert.equal(s.split("clipWindow?.setSimpleFullScreen(false);").length,3);
s=s.replaceAll("clipWindow?.setSimpleFullScreen(false);",'if (process.platform !== "win32") clipWindow?.setSimpleFullScreen(false);');
edit("  preparePreview(_clipWindow);",`  if (process.platform === "win32") _clipWindow.setBounds(electron.screen.getPrimaryDisplay().bounds, false);
  preparePreview(_clipWindow);`);
// Optional, process-local diagnosis. No monitoring between capture calls.
edit("let clipWindowLoaded = false;",`let clipWindowLoaded = false;
const snipTimingUntil = process.env.ESEARCH_TIMING === "1" ? performance.now()+3600000 : 0;
const snipTimings = [];
let activeSnipTiming;
let timingWrite = Promise.resolve();
function saveSnipTiming() {
  const file=node_path.join(electron.app.getPath("userData"),"snip-latency.json");
  const data=JSON.stringify(snipTimings);
  timingWrite=timingWrite.then(()=>node_fs.promises.writeFile(file,data)).catch(()=>{});
}
mainOn("snip_progress", ([stamp,field,value],ev)=>{
  const current=activeSnipTiming;
  if (!current || ev.sender !== clipWindow?.webContents || current.start!==stamp ||
      !["dispatchMs","frameMs","grabMs","readyMs"].includes(field) || !Number.isFinite(value)) return;
  current.data[field]=Math.max(0,Math.round(value*10)/10);
  if (field==="readyMs" || field==="frameMs" && current.data.readyMs!=null) saveSnipTiming();
});`);
edit("async function sendCaptureEvent(data, type) {",`async function sendCaptureEvent(data, type) {
  const timeStart=performance.now();
  const timed=!data && (type==="copy" || type==="save") && timeStart<snipTimingUntil && snipTimings.length<12;
  const timing=timed?{start:performance.timeOrigin+timeStart,data:{}}:null;`);
edit(`  const win = await getClipWin();
  if (win.isVisible()) { win.focus(); return; }`,`  if(timing) timing.data.displayMs=Math.round((performance.now()-timeStart)*10)/10;
  // The hotkey callback can show a prepared preview in the same event.
  // Only wait for the renderer handshake on creation or reload.
  const win = clipWindowLoaded && clipWindow && !clipWindow.isDestroyed()
    ? clipWindow : await getClipWin();
  if (win.isVisible()) { win.focus(); return; }`);
edit("  const b = display.bounds;\n  const actual = win.getBounds();",`  activeSnipTiming=timing;
  if(timing) {
    timing.data.windowMs=Math.round((performance.now()-timeStart)*10)/10;
    snipTimings.push(timing.data);
  }
  const b = display.bounds;
  const actual = win.getBounds();`);
edit("{x: pointer.x - b.x, y: pointer.y - b.y}", "{x: pointer.x - b.x, y: pointer.y - b.y, snipClock:timing?.start}");
edit('    win.show();\n  }\n}\nfunction exitFullScreen()',`    win.show();
    if(timing) timing.data.showMs=Math.round((performance.now()-timeStart)*10)/10;
  }
}
function exitFullScreen()`);
edit("function exitFullScreen() {",`function exitFullScreen() {
  if (activeSnipTiming && activeSnipTiming.data.readyMs==null) saveSnipTiming();
  activeSnipTiming=null;`);
save("main.js");
s=read(clip,"E1BB244BA08E0B75DA741A33A4F9D71F98212A459321EB1D1F42ACC4CE5FBA16");
edit('  beginSnip(act, pointer);',`  const stamp=pointer?.snipClock;
  const sample=key=>renderSend("snip_progress",[stamp,key,performance.timeOrigin+performance.now()-stamp]);
  if(stamp) {
    sample("dispatchMs");
    requestAnimationFrame(()=>requestAnimationFrame(()=>sample("frameMs")));
  }
  beginSnip(act, pointer);`);
edit('  await setScreen(i2);\n  if (quickPreview.cancelled)',`  await setScreen(i2);
  if (stamp) sample("grabMs");
  if (quickPreview.cancelled)`);
edit('  renderSend("clip_show", [mainId]);',`  renderSend("clip_show", [mainId]);
  if (stamp) sample("readyMs");`);
save(clip);
s=read(screen,"2A498F738E7F9780673B3A2403AEC0B104C6FD932A7FEA9C2021E6194D64552D");
save(screen);
