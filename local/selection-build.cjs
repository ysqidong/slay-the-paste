const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");
const [src,dst] = process.argv.slice(2);
const clip = "clip-BQWEK11O.js", screen = "screenShot-DNkyzGJ5.js";
function read(name, hash) {
  const text = fs.readFileSync(path.join(src,name),"utf8");
  assert.equal(crypto.createHash("sha256").update(text).digest("hex"),hash,name);
  return text;
}
function replace(a,b) {
  assert.equal(s.split(a).length,2,a);
  s = s.replace(a,()=>b);
}
function between(a,b,value) {
  const start=s.indexOf(a),end=s.indexOf(b,start+1);
  assert(start>=0 && end>start,a);
  replace(s.slice(start,end),value);
}
const write=file=>fs.writeFileSync(path.join(dst,file),s);
fs.mkdirSync(dst,{recursive:true});
let s = read(clip,'709d15e3f207e74ebaf082ae0e0129cc71ea89f730e1a1e2c35d93a94f293bfb');
const extension = fs.readFileSync(path.join(__dirname,'selection.js'),'utf8');
replace('if (await isImageFormatSupported("avif")) saveTypeList.push("avif");',
  'const checkAvifLater = () => isImageFormatSupported("avif");');
replace('const suffixList = saveTypeList.map(', 'const buildSuffixList = (formats) => formats.map(');
replace('$$1().attr({ id: "suffix" }).add(suffixList).addInto(saveType);',
  `const suffixList = buildSuffixList(saveTypeList);
const suffixRoot = $$1().attr({ id: "suffix" }).add(suffixList).addInto(saveType);
checkAvifLater().then(ok => {
  if (!ok) return;
  const [extra] = buildSuffixList(["avif"]);
  saveTypeList.push("avif");
  suffixList.push(extra);
  suffixRoot.add(extra);
}).catch(() => {});`);
replace('//# sourceMappingURL=clip-BQWEK11O.js.map','renderSend("clip_ready", []);');
replace('document.body.style.opacity = "0";',extension+'\ndocument.body.style.opacity = "0";');
replace('async ([_displays, imgBuffer, mainid, act, pid]) => {',`async ([_displays, imgBuffer, mainid, act, pid, pointer]) => {
  beginSnip(act, pointer);`);
replace('  setDefaultAction(act);','  if (!snip.mode) setDefaultAction(act);');
replace('  editor.el.style.transform = t2.join(" ");','  editor.el.style.transform = t2.join(" ");\n  updateNativePreview();');
replace('  mainCanvas.height = oCanvas.height;', '  mainCanvas.height = oCanvas.height;\n  updateNativePreview();');
replace('  mainCanvas.width = w2;\n  mainCanvas.height = h2;\n  fabricCanvas.setDimensions({ width: w2, height: h2 });',`  if (mainCanvas.width !== w2) mainCanvas.width = w2;
  if (mainCanvas.height !== h2) mainCanvas.height = h2;
  if (fabricCanvas.getWidth() !== w2 || fabricCanvas.getHeight() !== h2)
    fabricCanvas.setDimensions({ width: w2, height: h2 });`);
replace('  if (store.get("框选.自动框选.图像识别")) setTimeout(ensureImageEdge, 0);',
        '  if (!snip.mode && store.get("框选.自动框选.图像识别")) setTimeout(ensureImageEdge, 0);');
replace('  setEditorP(1 / ratio, 0, 0);',`  if (snip.mode && wx.type === "normal") {
    ratio = window.devicePixelRatio;
    zoomW = mainCanvas.width / ratio;
  }
  setEditorP(1 / ratio, 0, 0);`);
replace('  renderSend("clip_show", []);\n  const screensEl', '  renderSend("clip_show", [mainId]);\n  const screensEl');
replace('function refreshEdgeHint() {','function refreshEdgeHint() {\n  if (snip.mode) return showSnipTarget();');
replace('function inEdge(p2) {','function inEdge(p2) {\n  if (snip.mode) return;');
replace('hotkeys("s", () => {\n  if (drawingMode) return;', 'hotkeys("s", () => {\n  if (drawingMode || snip.mode) return;');
replace('clipEl.onmousedown = (e25) => {',`clipEl.onmousedown = (e25) => {
  if (snip.mode && e25.button === 0 && isRect) {
    rememberSnipStart(e25);
    if (snip.picked && e25.detail >= 2) return;
  }`);
replace('    clipStart(e25, inRect);',`    clipStart(e25, inRect);
    if (!selecting) snip.start = null;`);
replace('  selecting = false;\n  if (isRect) {\n    const r2 = p2Rect(',`  selecting = false;
  if (snip.mode && snip.start && isRect) return selectSnip(e25);
  if (isRect) {
    const r2 = p2Rect(`);
replace('      if (autoDo !== "no" && e25.button === 0) {','      if (!snip.mode && autoDo !== "no" && e25.button === 0) {');
replace('  nowMouseE = e25;\n  if (pointerFramePending)',`  nowMouseE = e25;
  if (snip.mode && !snip.picked && !selecting) {
    snip.pointer = e2srcPoint(e25);
    holdSnipShift(e25.shiftKey);
  }
  if (pointerFramePending)`);
replace('    renderClip(ev);\n    if (!rightKey) {',`    renderClip(ev);
    if (snip.mode && !snip.picked && snip.shift) showSnipTarget();
    if (snip.mode && !drawBarMovingXY && !rightKey) return;
    if (!rightKey) {`);
replace('function pickColor(e25) {\n  rightKey = !rightKey;',`function pickColor(e25) {
  rightKey = !rightKey;
  if (snip.mode) {
    mouseBarEl.el.style.visibility = rightKey ? "" : "hidden";
    mouseBarEl.style({transform: "translate("+Math.max(0,Math.min(innerWidth-mouseBarW,e25.clientX+12))+"px,"+Math.max(0,Math.min(innerHeight-mouseBarH,e25.clientY+12))+"px)"});
  }`);
replace('copy: { el: iconEl("copy").attr({ title: "复制" }), f: () => runCopy() },','copy: { el: iconEl("copy").attr({ title: "复制" }), f: () => confirmSnip() },');
replace('clipEl.ondblclick = () => {','clipEl.ondblclick = () => {\n  if (snip.mode) return confirmSnip();');
write(clip);
s = read(screen,'ce4f7dff54e8b2e9ec73843f605d71f52588ccfeaa8360c46f3c1c7a7fe8f9f0');
replace('  const x2 = new Uint8ClampedArray(img);',`  const x2 = ArrayBuffer.isView(img) && img.byteLength === w2 * h2 * 4
    ? new Uint8ClampedArray(img.buffer, img.byteOffset, img.byteLength)
    : new Uint8ClampedArray(img);`);
write(screen);
s = read("main.js",'7b046d62a7618ff52b2ac4f04a297ed1d71317bf612563389c02bbfa6cc8cb01');
replace('width: electron.screen.getPrimaryDisplay().workAreaSize.width,\n    height: electron.screen.getPrimaryDisplay().workAreaSize.height,\n    show: false,\n    alwaysOnTop: !dev,',
        '...electron.screen.getPrimaryDisplay().bounds,\n    show: false,\n    alwaysOnTop: !dev,');
replace('  _clipWindow.webContents.once("did-finish-load", () => {\n    clipWindowLoaded = true;\n  });',`  _clipWindow.webContents.on("did-start-loading", () => { clipWindowLoaded = false; });`);
replace('const getClipWin = async () => {',`mainOn("clip_ready", (_args, ev) => {
  if (ev.sender !== clipWindow?.webContents) return;
  clipWindowLoaded = true;
  ev.sender.emit("esearch-capture-ready");
});
const getClipWin = async () => {`);
replace('clipWindow?.webContents.once("did-finish-load", () => {','clipWindow?.webContents.once("esearch-capture-ready", () => {');
replace('mainOn("clip_show", () => {\n  fullScreen();','mainOn("clip_show", ([id]) => {\n  fullScreen(id);');
between('  win.setBounds({\n    x: nearestScreen.bounds.x,','function exitFullScreen() {',`  const target = nearestScreen.bounds;
  const actual = win.getBounds();
  if (actual.x !== target.x || actual.y !== target.y || actual.width !== target.width || actual.height !== target.height)
    win.setBounds(target, false);
  win.show();
  if (process.platform !== "win32") win.setSimpleFullScreen(true);
  win.focus();
}
async function sendCaptureEvent(data, type) {
  const pointer = electron.screen.getCursorScreenPoint();
  const display = electron.screen.getDisplayNearestPoint(pointer);
  const win = await getClipWin();
  if (win.isVisible()) { win.focus(); return; }
  const b = display.bounds;
  const actual = win.getBounds();
  if (actual.x !== b.x || actual.y !== b.y || actual.width !== b.width || actual.height !== b.height)
    win.setBounds(b, false);
  mainSend(win.webContents, "clip_init", [
    electron.screen.getAllDisplays(), data, display.id, type, process.pid,
    {x: pointer.x - b.x, y: pointer.y - b.y}
  ]);
}
`);
replace('      clipWindow?.reload();\n    } catch {', '      clipWindowLoaded = false;\n      clipWindow?.reload();\n    } catch {');
write('main.js');
