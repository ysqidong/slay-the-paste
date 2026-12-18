// Prepaint a transparent selection window while eSearch is idle. This layer is
// deliberately outside both the source bitmap and the annotation canvas.
const quickPreview = (() => {
  const layer = document.createElement("div");
  const frame = document.createElement("div");
  const shade = "rgba(0,0,0,0.17)";
  layer.id = "es-quick-preview";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;overflow:hidden;cursor:crosshair;z-index:120;contain:paint;transition:none";
  frame.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transition:none";
  layer.append(frame);
  document.documentElement.append(layer);
  let waiting = true, cancelled = false, held = false, origin = null, pointer = null;
  const queue = [];
  const events = new AbortController();
  let lastDpr = 0;
  function stroke() {
    if (lastDpr === devicePixelRatio) return;
    lastDpr = devicePixelRatio;
    frame.style.boxShadow = "inset 0 0 0 " + (2 / lastDpr) + "px white, 0 0 0 110vmax " + shade;
  }
  function box(left, top, right, bottom) {
    stroke();
    // Keep Windows hit-testing the live preview even in the clear area.
    frame.style.background = waiting ? "rgba(0,0,0,0.004)" : "transparent";
    setScreenRect(frame, left, top, right, bottom);
  }
  function idle() {
    stroke();
    Object.assign(frame.style, {left:"0px", top:"0px", width:"100%", height:"100%", background:shade});
  }
  function sync() {
    if (waiting || !snip.mode || cancelled) return;
    layer.hidden = longRunning || !isRect;
    if (layer.hidden) return;
    if (!snip.target && !snip.picked && !selecting) return idle();
    const [x, y, w, h] = snip.target || finalRect;
    box(src2screenX(x), src2screenY(y), src2screenX(x+w), src2screenY(y+h));
  }
  function stop() {
    events.abort();
    cancelled = true;
    layer.hidden = true;
    queue.length = 0;
  }
  function intercept(e) {
    if (!waiting || cancelled) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.type === "keydown" || e.type === "keyup") {
      if (e.key === "Shift") held = e.type === "keydown";
      if (e.type !== "keydown" || e.repeat) return;
      if (e.key === "Escape") {
        stop();
        toolsX.close.f();
      } else if (e.key === "Enter" && !e.altKey && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
        queue.push(["confirm"]);
      }
      return;
    }
    const p = {clientX:e.clientX, clientY:e.clientY, button:e.button, buttons:e.buttons,
      detail:e.detail, shiftKey:e.shiftKey, ctrlKey:e.ctrlKey, bubbles:true, cancelable:true};
    pointer = {x:p.clientX,y:p.clientY};
    held = e.shiftKey;
    if (e.type === "mousedown" && e.button === 0) origin = pointer;
    if (e.type === "mousemove" && !origin) return;
    if (origin && (e.type === "mousemove" || e.type === "mouseup")) {
      const x = pointer.x, y = pointer.y;
      if (Math.max(Math.abs(x-origin.x),Math.abs(y-origin.y)) > 2) {
        box(Math.min(x,origin.x), Math.min(y,origin.y), Math.max(x,origin.x), Math.max(y,origin.y));
      } else if (e.type === "mouseup") {
        box(0, 0, innerWidth, innerHeight);
      }
      if (e.type === "mouseup") origin = null;
    }
    // A fast drag can span the handoff. Keep its two endpoints and latest move.
    if (e.type === "mousemove" && queue.at(-1)?.[0] === "mousemove") queue.pop();
    queue.push([e.type,p]);
  }
  idle();
  for (const type of ["mousedown","mouseup","mousemove","dblclick","keydown","keyup"]) {
    window.addEventListener(type,intercept,{capture:true,signal:events.signal});
  }
  function ready() {
    events.abort();
    waiting = false;
    if (!snip.mode || cancelled) return stop();
    Object.assign(layer.style, {pointerEvents:"none", zIndex:"11"});
    for (const mask of clipMaskRect) mask.el.style.background = "transparent";
    clipEdge.el.style.visibility = "hidden";
    if (pointer) snip.pointer = pointer;
    sync();
    for (const [type, init] of queue.splice(0)) {
      if (cancelled) break;
      if (type === "confirm") confirmSnip();
      else clipEl.dispatchEvent(new MouseEvent(type,init));
    }
    if (!cancelled && !snip.picked) holdSnipShift(held);
  }
  return {ready,stop,sync,get cancelled(){return cancelled;}};
})();
