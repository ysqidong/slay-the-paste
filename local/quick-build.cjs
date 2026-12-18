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
let s = read(clip, '273bb4131e375628129e568fa40f22eb106e0b6c70fc20bfbef0e9253fe9f918');
const extension = fs.readFileSync(path.join(__dirname, "quick.js"),"utf8");
replace('function beginSnip(mode, pointer) {',extension+'\nfunction beginSnip(mode, pointer) {');
replace('  beginSnip(act, pointer);',`  if (quickPreview.cancelled) return;
  try {
  beginSnip(act, pointer);`);
replace('  await setScreen(i2);\n  const nowScreen =',`  if (quickPreview.cancelled) return;
  await setScreen(i2);
  if (quickPreview.cancelled) return;
  if (snip.mode && !screenShotCache.has(i2.id)) throw new Error("Screen capture unavailable");
  const nowScreen =`);
replace('  renderSend("clip_show", [mainId]);\n  const screensEl', '  const screensEl');
replace('  changeRightBar(false);\n});\nrenderOn("clip_stop_long"',`  changeRightBar(false);
  renderSend("clip_show", [mainId]);
  quickPreview.ready();
  } catch (error) {
    console.error("Cannot prepare capture",error);
    if (!quickPreview.cancelled) closeWin();
  }
});
renderOn("clip_stop_long"`);
replace('async function closeWin() {','async function closeWin() {\n  quickPreview.stop();');
replace('function drawClipRect() {','function drawClipRect() {\n  quickPreview.sync();');
replace('function drawClipPoly(points) {','function drawClipPoly(points) {\n  quickPreview.sync();');
replace('function setEdge(rects) {','function setEdge(rects) {\n  quickPreview.sync();');
between('  const hint = clipEdge.el.firstElementChild;','function holdSnipShift(held) {','}\n');
assert.equal(s.split('  longRunning = true;').length,3);
s = s.replaceAll('  longRunning = true;', '  longRunning = true;\n  quickPreview.sync();');
replace('  longRunning = false;\n}', '  longRunning = false;\n  quickPreview.sync();\n}');
write(clip);
s = read(screen, '2a498f738e7f9780673b3a2403aec0b104c6fd932a7fea9c2021e6194d64552d');
write(screen);
s = read('main.js', 'f9c654dfd28f668f677683245a56d564ac26b52404d95542a6e8fad1880592f6');
replace('function createClipWindow() {',`// The hidden window has only the transparent waiting frame. Exclude it
// from the first screen grab, otherwise it would darken the saved PNG.
const previewWindows = new WeakMap();
function preparePreview(win) {
  if (process.platform !== "win32" || Number(require("node:os").release().split(".")[2]) < 19041) return;
  try {
    win.setContentProtection(true);
    if (win.isContentProtected()) previewWindows.set(win,performance.now());
  } catch { previewWindows.delete(win); }
}
function canShowPreview(win) {
  const since = previewWindows.get(win);
  if (since == null || performance.now()-since < 40) return false;
  try { return win.isContentProtected(); } catch { return false; }
}
function releasePreview(win) {
  if (!win || win.isDestroyed()) return;
  previewWindows.delete(win);
  try {
    if (process.platform === "win32" && win.isContentProtected()) win.setContentProtection(false);
  } catch {}
}
function createClipWindow() {`);
replace('  rendererPath(_clipWindow, "capture.html");',`  preparePreview(_clipWindow);
  rendererPath(_clipWindow, "capture.html");`);
replace('  win.show();\n  if (process.platform !== "win32") win.setSimpleFullScreen(true);',`  releasePreview(win);
  if (!win.isVisible()) win.show();
  if (process.platform !== "win32") win.setSimpleFullScreen(true);`);
replace('    {x: pointer.x - b.x, y: pointer.y - b.y}\n  ]);',`    {x: pointer.x - b.x, y: pointer.y - b.y}
  ]);
  if (!data && (type === "copy" || type === "save") && canShowPreview(win)) {
    win.show();
  }`);
replace('      clipWindowLoaded = false;\n      clipWindow?.reload();',`      clipWindowLoaded = false;
      if (clipWindow && !clipWindow.isDestroyed()) preparePreview(clipWindow);
      clipWindow?.reload();`);
write("main.js");
