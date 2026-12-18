"use strict";
// One picker, one foreground window. Never arm the hidden preloaded renderer.
function create(e,getWindow,native=require("./local-shift.node")){
 const signal=0x8263,binds=new WeakSet();
 let current=null,selecting=false,token=0;
 function stop(){
  token=0;
  native.stop();
 }
 function clear(){
  selecting=false;current=null;
  stop();
 }
 function active(win){
  return win===current&&win===getWindow()&&!win.isDestroyed()&&win.isVisible()&&win.isFocused();
 }
 function arm(win){
  if(!selecting||token||!active(win))return;
  const handle=Number(win.getNativeWindowHandle().readBigUInt64LE(0));
  token=native.begin(handle);
 }
 function begin(win){
  clear();selecting=true;current=win;
  if(!binds.has(win)){
   binds.add(win);
   win.hookWindowMessage(signal,(value,generation)=>{
    if(!token||generation.readUInt32LE(0)!==token||win!==current)return;
    if(!selecting){if(!native.pressed())clear();return;}
    if(active(win)&&!win.webContents.isDestroyed())win.webContents.send("stp:shift",!!value.readUInt32LE(0));
   });
   const drop=()=>{if(current===win)clear();};
   win.on("show",()=>arm(win));
   win.on("focus",()=>arm(win));
   win.on("blur",()=>{
    if(current!==win)return;
    if(!selecting)return clear();
    stop();
    if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send("stp:shift",false);
   });
   for(const event of ["hide","close","closed","unresponsive"])win.on(event,drop);
   for(const event of ["render-process-gone","did-start-loading","destroyed"])win.webContents.prependListener(event,drop);
  }
  arm(win);
 }
 e.ipcMain.on("stp:selection-finished",(ev,cancel)=>{
  const win=current;
  if(!win||win!==getWindow()||win.isDestroyed()||ev.sender!==win.webContents||ev.senderFrame!==win.webContents.mainFrame)return;
  if(cancel||!active(win))return clear();
  if(!selecting)return;
  selecting=false;
  // Only a matching, previously consumed release may still belong to the editor.
  if(!native.finish())clear();
 });
 e.app.once("before-quit",clear);
 e.app.once("will-quit",clear);
 return {begin,arm,clear};
}
module.exports={create};
