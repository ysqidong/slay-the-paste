const stpIPC=require("electron").ipcRenderer;
let stpHeld=false,stpProbe=null,stpSurface=null,stpKit=null,stpShiftReady=false;
function releaseStp(cancel=false){
 stpHeld=false;stpShiftReady=false;
 stpIPC.send("stp:selection-finished",cancel);
 stpProbe?.close();stpProbe=null;stpSurface=null;
}
stpIPC.on("stp:shift",(_,held)=>{
 if(snip.picked||quickPreview.cancelled)return;
 stpHeld=held;
 if(stpShiftReady&&snip.mode&&!quickPreview.cancelled&&!snip.picked)holdSnipShift(held);
});
window.addEventListener("pagehide",()=>stpProbe?.close());
function snipLevels(p) {
 const desktop=quickPreview.workRect();
 if(!stpKit){
  const path=require("node:path");
  const root=path.join(renderSendSync("runPath",[]),"out","main","selection");
  stpKit={...require(path.join(root,"panels.cjs")),createProbe:require(path.join(root,"probe.cjs")).create};
 }
 const {within,contains,compose,createSurface,createProbe}=stpKit;
 const win=snipWindows().find(w=>within(w.r,p));
 let base=win?.r||desktop;
 if(contains(base,desktop,2))base=desktop;
 const image=screenShotCache.get(nowScreenId);
 if(!stpSurface&&image?.data)stpSurface=createSurface(image);
 const plates=stpSurface?.find(p,base,ratio)||[];
 const edges=[];
 for(const e of edgeRect){
  if(e.type!=="image"||p.x<e.x||p.y<e.y||p.x>=e.x+e.width||p.y>=e.y+e.height)continue;
  edges.push(clampSnipRect([e.x,e.y,e.width,e.height]));
 }
 if(win?.hwnd&&snip.desktop&&snip.shift&&!snip.picked&&!stpProbe){
  const session=snip.session;
  stpProbe=createProbe(()=>{
   if(session===snip.session&&snip.shift&&!snip.picked&&!snip.start&&!quickPreview.cancelled)showSnipTarget();
  });
 }
 const controls=snip.shift?stpProbe?.lookup(win,p)||[]:[];
 return compose({p,base,desktop,plates,edges,controls,scale:ratio});
}
function resetSnipLevel(){
 snip.level=null;snip.pendingStep=0;snip.wheelCarry=0;
}
function targetAt(p,step=0){
 const levels=snipLevels(p),prev=snip.level;
 const leaf=levels[0].join(",");
 const still=!!prev&&(prev.leaf===leaf||Math.hypot(p.x-prev.x,p.y-prev.y)<=4*ratio);
 const mapped=still&&prev.manual?levels.findIndex(r=>stpKit.same(r,prev.rect)):-1;
 let index=mapped>=0?mapped:0;
 if(!still&&!step)snip.pendingStep=0;
 if(prev?.manual&&still&&mapped<0&&prev.leaf===leaf)index=prev.index;
 if(step&&levels.length===1&&edgeState==="running")snip.pendingStep=Math.max(0,(snip.pendingStep||0)+step);
 else if(snip.pendingStep&&levels.length>1){
  index=snip.pendingStep;snip.pendingStep=0;
 }
 index=Math.max(0,Math.min(levels.length-1,index+step));
 const rect=levels[index];
 snip.level={leaf,index,x:p.x,y:p.y,rect,manual:!!step||!!(still&&prev?.manual&&mapped>=0)};
 return rect;
}

