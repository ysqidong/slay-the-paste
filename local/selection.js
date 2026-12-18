// This file is inserted into the 15.8.0 capture module by selection-build.cjs.
// The capture action selects the output at confirmation, never at mouseup.
const snip = {
  mode: null, picked: false, shift: false, start: null, target: null,
  windows: null, pointer: null, busy: false, session: 0
};
function beginSnip(mode, pointer) {
  Object.assign(snip, {
    mode: mode === "save" || mode === "copy" ? mode : null,
    picked: false, start: null, shift: false, pointer, target: null,
    windows: null, busy: false, session: snip.session + 1
  });
  if (!snip.mode) return;
  if (!isRect || drawingMode) setEditType("select", "rect");
  autoDo = "no";
  rectSelect = false;
  rectInRect = [];
  isShowBars = false;
  document.body.style.setProperty("--transition", "60ms ease-out");
  toolBar.style.transition = drawBar.style.transition = "none";
  showBars(false);
  whEl.el.style.visibility = "hidden";
  mouseBarEl.el.style.visibility = "hidden";
  const submit = toolsX[snip.mode].el.el;
  submit.style.backgroundColor = "var(--bar-focus-color)";
  submit.title = snip.mode === "copy" ? "复制 (Enter)" : "复制并保存到图片 (Enter)";
  submit.setAttribute("data-title", submit.title);
  submit.setAttribute("aria-label", submit.title);
  submit.dataset.key = "Enter";
  toolsX.ocr.el.el.dataset.key = "";
  if (snip.mode === "save") {
    toolsX.copy.el.el.setAttribute("data-title", "复制并保存到图片");
    toolsX.copy.el.el.setAttribute("aria-label", "复制并保存到图片");
  }
}
function updateNativePreview() {
  if (!snip.mode) return;
  // Composite original pixels exactly once, independent of the editor's scaled layer.
  if (mainCanvas.parentNode === editor.el) editor.el.before(mainCanvas);
  const z = editorP.zoom, dpr = window.devicePixelRatio;
  const px = n => Math.round(n * dpr) / dpr + "px";
  Object.assign(mainCanvas.style, {
    pointerEvents: "none", position: "fixed", zIndex: "0", transform: "none",
    left: px(editorP.x * z), top: px(editorP.y * z),
    width: px(mainCanvas.width * z), height: px(mainCanvas.height * z),
    imageRendering: z * dpr > 1.001 ? "pixelated" : "auto"
  });
}
function clampSnipRect(r) {
  const w = mainCanvas.width, h = mainCanvas.height;
  const x = Math.max(0, Math.min(w - 1, Math.round(r[0])));
  const y = Math.max(0, Math.min(h - 1, Math.round(r[1])));
  return [x,y, Math.max(1,Math.min(w,Math.round(r[0]+r[2]))-x),
               Math.max(1,Math.min(h,Math.round(r[1]+r[3]))-y)];
}
function snipWindows() {
  if (snip.windows) return snip.windows;
  snip.windows = [];
  try {
    const api = require("node-screenshots");
    const display = getNowScreen();
    const monitors = api.Monitor.all();
    const m = monitors.find(m => m.id() === display.id) ||
      monitors.find(m => m.width() === mainCanvas.width && m.height() === mainCanvas.height);
    const left = m ? m.x() : Math.round(display.bounds.x * ratio);
    const top = m ? m.y() : Math.round(display.bounds.y * ratio);
    for (const w of api.Window.all()) {
      try {
        if (w.pid() === mainPid || w.isMinimized()) continue;
        const x = w.x()-left, y = w.y()-top, width = w.width(), height = w.height();
        if (x >= mainCanvas.width || y >= mainCanvas.height || x+width <= 0 || y+height <= 0) continue;
        const r = clampSnipRect([x,y,width,height]);
        if (r[2] > 30 && r[3] > 16) snip.windows.push({r, z:w.z()});
      } catch { /* A window may disappear during enumeration. */ }
    }
    snip.windows.sort((a,b)=>b.z-a.z);
  } catch { /* Contour matching still works on imported images. */ }
  return snip.windows;
}
function targetAt(p) {
  const inside = r => p.x >= r[0] && p.y >= r[1] && p.x < r[0]+r[2] && p.y < r[1]+r[3];
  const base = snipWindows().find(w => inside(w.r))?.r || [0,0,mainCanvas.width,mainCanvas.height];
  let best = base;
  for (const e of edgeRect) {
    if (e.type !== "image" || e.width < 22*ratio || e.height < 16*ratio) continue;
    if (e.width * e.height >= best[2]*best[3] || e.width > e.height*35 || e.height > e.width*20) continue;
    if (e.x < base[0]-2 || e.y < base[1]-2 ||
        e.x+e.width > base[0]+base[2]+2 || e.y+e.height > base[1]+base[3]+2) continue;
    const r = [e.x,e.y,e.width,e.height];
    if (inside(r)) best = r;
  }
  return clampSnipRect(best);
}
function showSnipTarget() {
  if (!snip.mode) return;
  if (!snip.shift || !snip.pointer || snip.picked || selecting || down || drawingMode) {
    snip.target = null;
    setEdge([]);
    return;
  }
  snip.target = targetAt(src2pXYdb(snip.pointer));
  setEdge([snip.target]);
  const hint = clipEdge.el.firstElementChild;
  if (hint) {
    hint.style.borderColor = "#00b7ff";
    hint.style.outline = "1px solid rgba(0,45,86,0.75)";
    hint.style.backgroundColor = "rgba(0,158,245,.07)";
  }
}
function holdSnipShift(held) {
  if (!snip.mode || snip.picked || snip.shift === held) return;
  snip.shift = held;
  if (held && !selecting && !drawingMode) ensureImageEdge();
  showSnipTarget();
}
function rememberSnipStart(ev) {
  const p = e2srcPoint(ev);
  snip.pointer = p;
  holdSnipShift(ev.shiftKey);
  const target = ev.shiftKey && !snip.picked ? targetAt(src2pXYdb(p)) : null;
  snip.start = {p,target};
  snip.target = null;
  setEdge([]);
  whEl.el.style.visibility = "";
}
function selectSnip(ev) {
  const first = snip.start;
  snip.start = null;
  const clicked = Math.max(Math.abs(ev.clientX-first.p.x),Math.abs(ev.clientY-first.p.y)) <= 2;
  if (clicked) {
    finalRect = first.target || [0,0,mainCanvas.width,mainCanvas.height];
  } else {
    finalRect = clampSnipRect(p2Rect(rectStartE,src2cXY(e2srcPoint(ev))));
  }
  snip.picked = true;
  snip.shift = false;
  rectSelect = true;
  rectInRect = [];
  drawClip();
  hisPush();
}
function confirmSnip() {
  if (!snip.mode) return runCopy();
  if (snip.busy || selecting || moving || longRunning) return;
  snip.busy = true;
  try {
    if (snip.mode === "save") return runSave();
    return runCopy();
  } finally {
    setTimeout(() => {snip.busy = false;}, 900);
  }
}
window.addEventListener("keydown", ev => {
  if (!snip.mode || longRunning || ev.isComposing || ev.target?.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(ev.target?.tagName) ||
      fabricCanvas.getActiveObject()?.isEditing) return;
  if (ev.key === "Shift" && !ev.repeat) holdSnipShift(true);
  if (ev.key === "Enter" && !ev.ctrlKey && !ev.altKey && !ev.metaKey && !ev.shiftKey) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (!ev.repeat && !drawingShape && !colorPopoverOpen && !fontPanelOpen) confirmSnip();
  }
}, true);
window.addEventListener("keyup", ev => {if (ev.key === "Shift") holdSnipShift(false);}, true);
window.addEventListener("blur", () => holdSnipShift(false));
