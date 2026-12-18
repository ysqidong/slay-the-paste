// Local capture controls. Image contours arrive asynchronously from the edge worker.
// Construct one chain through the cursor; overlapping siblings aren't ancestors.
function snipLevels(p) {
  const inside = r=>p.x>=r[0] && p.y>=r[1] && p.x<r[0]+r[2] && p.y<r[1]+r[3];
  const area = r=>r[2]*r[3];
  const encloses = (a,b,slop=2)=>a[0]<=b[0]+slop && a[1]<=b[1]+slop &&
    a[0]+a[2]>=b[0]+b[2]-slop && a[1]+a[3]>=b[1]+b[3]-slop;
  const same = (a,b)=>encloses(a,b,3)&&encloses(b,a,3);
  const desktop=quickPreview.workRect();
  let base=snipWindows().find(w=>inside(w.r))?.r || desktop;
  if(encloses(base,desktop))base=desktop;
  const candidates=[];
  for(const e of edgeRect){
    if(e.type!=="image"||e.width<22*ratio||e.height<16*ratio||
       e.width>e.height*35||e.height>e.width*20||
       p.x<e.x||p.y<e.y||p.x>=e.x+e.width||p.y>=e.y+e.height)continue;
    const r=clampSnipRect([e.x,e.y,e.width,e.height]);
    if(area(r)<area(base)&&encloses(base,r)&&!same(base,r))candidates.push(r);
  }
  candidates.sort((a,b)=>area(a)-area(b));
  const levels=[];
  for(const r of candidates){
    const child=levels.at(-1);
    if(!child||encloses(r,child)&&!same(r,child))levels.push(r);
  }
  levels.push(base);
  if(!same(base,desktop)&&encloses(desktop,base,3)&&area(desktop)>area(base))levels.push(desktop);
  return levels;
}
function resetSnipLevel(){
  snip.level=null;
  snip.pendingStep=0;
  snip.wheelCarry=0;
}
function targetAt(p,step=0){
  const levels=snipLevels(p);
  const prev=snip.level;
  // Keep the chosen level on a tiny mouse movement, reset on a different control.
  const leaf=levels[0].join(",");
  let index=prev?.leaf===leaf?prev.index:0;
  if(edgeState==="running"){
    if(step)snip.pendingStep=Math.max(0,(snip.pendingStep||0)+step);
    if(!step&&prev&&Math.hypot(p.x-prev.x,p.y-prev.y)>5*ratio)snip.pendingStep=0;
  }else if(snip.pendingStep){
    index=snip.pendingStep;
    snip.pendingStep=0;
  }
  index=Math.min(levels.length-1,Math.max(0,index+step));
  snip.level={leaf,index,x:p.x,y:p.y};
  return levels[index];
}
function showSnipTarget(step=0){
  if(!snip.mode)return;
  if(!snip.shift||!snip.pointer||snip.picked||selecting||down||drawingMode){
    snip.target=null;setEdge([]);return;
  }
  snip.target=targetAt(src2pXYdb(snip.pointer),step);
  setEdge([snip.target]);
}
window.addEventListener("wheel",ev=>{
  if(!snip.mode||snip.picked||!isRect||longRunning||selecting||moving||down||drawingMode||
     rightKey||ev.ctrlKey||ev.metaKey||ev.altKey||!(snip.shift||ev.shiftKey))return;
  const delta=ev.deltaY||ev.deltaX;
  if(!delta)return;
  ev.stopImmediatePropagation();ev.preventDefault();
  snip.pointer=e2srcPoint(ev);
  holdSnipShift(true);
  // Chromium can report Shift+wheel on the horizontal axis. For high-resolution
  // wheels combine small increments so a single gesture doesn't skip every level.
  let amount=ev.deltaMode===0?delta:24*Math.sign(delta);
  if(Math.sign(amount)!==Math.sign(snip.wheelCarry))snip.wheelCarry=0;
  snip.wheelCarry+=amount;
  if(Math.abs(snip.wheelCarry)<18)return;
  snip.wheelCarry=0;
  showSnipTarget(delta<0?1:-1);
  esStudio?.move(ev);
},{capture:true,passive:false});

function nudgeSnip(ev,step){
  if(!snip.mode)return false;
  if(ev.target?.closest?.("input,textarea,select,button,[contenteditable=true]")||
     fabricCanvas.getActiveObject()?.isEditing||colorPopoverOpen||fontPanelOpen)return true;
  ev.preventDefault();
  if(!snip.picked||moving||selecting||drawingMode||longRunning)return true;
  const dx=ev.key==="ArrowRight"?step:ev.key==="ArrowLeft"?-step:0;
  const dy=ev.key==="ArrowDown"?step:ev.key==="ArrowUp"?-step:0;
  const [x,y,w,h]=finalRect;
  const edge=isRect && nowMouseE?.target===clipEl ? direction : "";
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  if(edge && edge!=="move"){
    const left=edge.includes("西")?clamp(x+dx,0,x+w-1):x;
    const top=edge.includes("北")?clamp(y+dy,0,y+h-1):y;
    const right=edge.includes("东")?clamp(x+w+dx,x+1,mainCanvas.width):x+w;
    const bottom=edge.includes("南")?clamp(y+h+dy,y+1,mainCanvas.height):y+h;
    finalRect=[left,top,right-left,bottom-top];
  }else{
    const left=clamp(x+dx,0,mainCanvas.width-w),top=clamp(y+dy,0,mainCanvas.height-h);
    if(!isRect)freeSelect=freeSelect.map(p=>({x:p.x+left-x,y:p.y+top-y}));
    finalRect=[left,top,w,h];
  }
  drawClip();
  if(isShowBars)followBar();
  return true;
}
