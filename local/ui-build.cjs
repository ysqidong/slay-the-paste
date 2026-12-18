// Build a local capture UI over the verified eSearch 15.8.0 wake-up patch.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const assert = require("node:assert/strict");
const [from,to] = process.argv.slice(2);
const clip = "clip-BQWEK11O.js", screen = "screenShot-DNkyzGJ5.js";
const read = (dir,file)=>fs.readFileSync(path.join(dir,file),"utf8");
function original(file,hash) {
  const code=read(from,file);
  assert.equal(crypto.createHash("sha256").update(code).digest("hex").toUpperCase(),hash,file);
  return code;
}
function patch(a,b) {
  assert.equal(s.split(a).length,2,"Anchor: "+a);
  s=s.replace(a,()=>b);
}
function insert(a,b){patch(a,a+"\n"+b);}
fs.mkdirSync(to,{recursive:true});
let s=original(clip,"9F72278CA330EE9FBC1D4C8B5B633DE1C4EEF4E5EF95996B1D69E56285CCAAAC");
insert("const quickPreview = (() => {",`
  function fitWorkArea(display,w,h) {
    const b=display?.bounds, a=display?.workArea;
    const all=[0,0,w,h];
    if (!a || !b || !(b.width>0 && b.height>0 && a.width>0 && a.height>0)) return all;
    const x=v=>Math.min(w,Math.max(0,Math.round((v-b.x)*w/b.width)));
    const y=v=>Math.min(h,Math.max(0,Math.round((v-b.y)*h/b.height)));
    const l=x(a.x),t=y(a.y),r=x(a.x+a.width),d=y(a.y+a.height);
    return r>l && d>t ? [l,t,r-l,d-t] : all;
  }
  function workRect(display=currentDisplays.find(d=>d.id===nowScreenId)) {
    if(!snip.mode || !snip.desktop) return [0,0,mainCanvas.width,mainCanvas.height];
    return fitWorkArea(display,mainCanvas.width,mainCanvas.height);
  }
  function bootArea() {
    const d=window.screen;
    const bounds={x:window.screenX,y:window.screenY,width:d.width,height:d.height};
    const workArea={x:d.availLeft,y:d.availTop,width:d.availWidth,height:d.availHeight};
    return fitWorkArea({bounds,workArea},innerWidth,innerHeight);
  }
`);
patch('    Object.assign(frame.style, {left:"0px", top:"0px", width:"100%", height:"100%", background:shade});',`
    const [l,t,w,h]=waiting?bootArea():workRect();
    const scale=waiting?1:1/devicePixelRatio;
    if (l===0 && t===0 && w*scale===innerWidth && h*scale===innerHeight)
      Object.assign(frame.style,{left:"0px",top:"0px",width:"100%",height:"100%"});
    else setScreenRect(frame,l*scale,t*scale,(l+w)*scale,(t+h)*scale);
    frame.style.background=shade;`);
patch('        box(0, 0, innerWidth, innerHeight);','        const [x0,y0,w,h]=bootArea(); box(x0,y0,x0+w,y0+h);');
patch('  return {ready,stop,sync,get cancelled()', '  return {ready,stop,sync,workRect,get cancelled()');
patch(' + "px white, 0 0 0 110vmax "', ' + "px var(--es-line,white), 0 0 0 110vmax "');
insert('function whBar(finalRect2) {','  if(snip.mode && snip.target) finalRect2=snip.target;');
insert('  checkWhBarWidth();\n  const zx = (finalRect2[0] + editorP.x) * editorP.zoom;', '  if(esStudio?.compact()){ esStudio.dimensions(); return; }');
insert('  allScreens = wx.screen;', '  snip.desktop = wx.type === "normal";');
patch('  beginSnip(act, pointer);','  beginSnip(!imgBuffer && !act ? "copy" : act, pointer);');
patch('  return clampSnipRect(best);',`  if (best[0]===0 && best[1]===0 && best[2]===mainCanvas.width && best[3]===mainCanvas.height)
    return quickPreview.workRect();
  return clampSnipRect(best);`);
patch('  if (记忆框选) {\n    if (记忆框选值?.[i2.id]?.[2]) {',`  if (snip.mode && snip.desktop) finalRect=quickPreview.workRect(currentDisplays.find(d=>d.id===i2.id));
  else if (记忆框选) {
    if (记忆框选值?.[i2.id]?.[2]) {`);
patch('    finalRect = first.target || [0,0,mainCanvas.width,mainCanvas.height];','    finalRect = first.target || quickPreview.workRect();');
insert('function isInClipRect(p2) {',`  if (snip.mode && !snip.picked) { setClipCursor("crosshair"); direction=""; return false; }
  if (snip.mode && snip.picked && isRect) {
    const [x,y,w,h]=finalRect;
    const r=5/editorP.zoom;
    if(p2.x>=x-r && p2.x<=x+w+r && p2.y>=y-r && p2.y<=y+h+r)
      p2={x:Math.max(x,Math.min(x+w,p2.x)),y:Math.max(y,Math.min(y+h,p2.y))};
  }`);
insert('hotkeys("ctrl+a, command+a", () => {',`  if(snip.mode && snip.desktop && !longRunning){
    if(fabricCanvas.getActiveObject()?.isEditing) return;
    setEditType("select","rect");
    finalRect=quickPreview.workRect();
    snip.picked=true;snip.target=null;snip.shift=false;rectSelect=true;snip.start=null;
    setEdge([]);whEl.el.style.visibility="";isShowBars=true;
    drawClip();hisPush();followBar();showBars(true);return;
  }`);
// The stock controls stay available for advanced editing and for non-hotkey entry points.
insert("  function sync() {\n    if (waiting || !snip.mode || cancelled) return;",'    esStudio?.sync();');
insert('    Object.assign(layer.style, {pointerEvents:"none", zIndex:"11"});','    esStudio.start(frame);');
insert('    events.abort();\n    cancelled = true;','    esStudio?.close();');
insert('function followBar(op) {',`  if(esStudio?.compact()) {
    drawBar.style.opacity=toolBar.style.opacity="1";
    esStudio.sync();return;
  }`);
insert('  drawBar.style.opacity = toolBar.style.opacity = "0";','  esStudio?.sync();');
insert('  if (b2) refreshPropertyPanel();\n  else hideElementBar();','  esStudio?.sync();');
insert('function refreshPropertyPanel() {','  esStudio?.refresh();');
insert('  if (v2) scheduleElementBarPosition();','  esStudio?.refresh();');
insert('    if (snip.mode && !snip.picked && snip.shift) showSnipTarget();','    if (snip.mode) esStudio?.move(ev);');
insert('  if (snip.mode) {\n    mouseBarEl.el.style.visibility = rightKey ? "" : "hidden";','    esStudio?.sync();');
insert('  const c2 = undoStack.getData();\n  finalRect = c2.rect;', '  esStudio?.refresh();');
insert('  nowScreenId = i2.id;','  if(snip.mode && snip.desktop) esStudio?.sync();');
insert('function beginSnip(mode, pointer) {','  if(mode==="copy" || mode==="save") esStudio?.defaults();');
const css=read(__dirname,"studio.css");
const ui=read(__dirname,"studio.js").replace("/* STUDIO_STYLES */",()=>JSON.stringify(css));
patch('renderSend("clip_ready", []);',ui+'\nrenderSend("clip_ready", []);');
fs.writeFileSync(path.join(to,clip),s);
for(const [file,hash] of [["main.js","E31E06AFA54708E9741F22E12355B19221E7C1F6D6D27D7FB404D002B10234BA"],[screen,"2A498F738E7F9780673B3A2403AEC0B104C6FD932A7FEA9C2021E6194D64552D"]]){
  fs.writeFileSync(path.join(to,file),original(file,hash));
}
