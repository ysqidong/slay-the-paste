// Generate local renderer overrides from the unmodified 15.8.0 Windows build.
// Only write to the staging directory. Never modify a different upstream version.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const [assets, configFile, output] = process.argv.slice(2);
const files = {
    'clip-BQWEK11O.js': 'dea37fbc3bed1a62d5d104d7ee42d4616999a5b49c93fb01935a9e84997a12f3',
    'screenShot-DNkyzGJ5.js': '33b958df2a4b805e30995d7dc34d58ce1e8d7276dc7e21cc276df8a5ff77f791'
};
function replace(text, from, to) {
    assert.equal(text.split(from).length, 2, 'Unexpected source around ' + from);
    return text.replace(from, () => to);
}
function screen(s) {
    // Keep the old default for screen translation and other callers.
    s = replace(s, 'function dispaly2screen(displays, imgBuffer) {',
        'function dispaly2screen(displays, imgBuffer, includeWindows = true) {');
    s = replace(s, 'const windows = Screenshots.Window.all();',
        'const windows = includeWindows ? Screenshots.Window.all() : [];');
    return replace(s, 'window: getWindowInfos(displays, windows),',
        'window: includeWindows ? getWindowInfos(displays, windows) : [],');
}
function clip(s) {
    s = replace(s, 'await screenShots(_displays, imgBuffer);',
        'await screenShots(_displays, imgBuffer, 识别窗口);');
    // A manual S can still detect shapes. Keep Shift matching and show just one hint.
    s = replace(s, '  setEdge(rectInRect);', `  const best = rectInRect.reduce((a, b) =>
    !a || b[2] * b[3] < a[2] * a[3] ? b : a, null);
  setEdge(best ? [best] : []);`);
    // Coalesce high-rate pointer input. clipEnd still uses the real mouseup position.
    s = replace(s, `document.onmousemove = (e25) => {
  nowMouseE = e25;
  requestAnimationFrame(() => {
    const ev = nowMouseE;`, `let pointerFramePending = false;
document.onmousemove = (e25) => {
  nowMouseE = e25;
  if (pointerFramePending) return;
  pointerFramePending = true;
  requestAnimationFrame(() => {
    pointerFramePending = false;
    const ev = nowMouseE;`);
    // For a plain rectangular snip, copy directly from the main canvas. Preserve
    // the full editor's export path whenever any overlay or free selection exists.
    const anchor = '  if (!finalRect) finalRect = [0, 0, mainCanvas.width, mainCanvas.height];';
    return replace(s, anchor, anchor + `
  if (isRect && fabricCanvas && fabricCanvas.size() === 0 &&
      !fabricCanvas.backgroundImage && !fabricCanvas.overlayImage &&
      !fabricCanvas.backgroundColor && !fabricCanvas.overlayColor && !fabricCanvas.clipPath &&
      finalRect.every(Number.isInteger) && finalRect[2] > 0 && finalRect[3] > 0) {
    const [x, y, width, height] = finalRect;
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    out.getContext("2d").drawImage(mainCanvas, x, y, width, height, 0, 0, width, height);
    return out;
  }`);
}
const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
config.框选 ??= {};
config.框选.自动框选 ??= {};
config.框选.自动框选.图像识别 = false;
config.框选.识别窗口 = false;
const result = {};
for (const [file, expected] of Object.entries(files)) {
    const raw = fs.readFileSync(path.join(assets, file));
    assert.equal(createHash('sha256').update(raw).digest('hex'), expected, file);
    result[file] = (file.startsWith('clip-') ? clip : screen)(raw.toString('utf8'));
}
fs.mkdirSync(output, { recursive: true });
for (const [file, code] of Object.entries(result)) fs.writeFileSync(path.join(output, file), code);
fs.writeFileSync(path.join(output, 'config.json'), JSON.stringify(config, null, 2));
