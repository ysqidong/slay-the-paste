"use strict";
const path=require("node:path"),core=require("./engine.cjs");
function install(e,capture,otherBusy,engine=core){
 const ipc=e.ipcMain;
 let pending=null;
 function trusted(ev){
  const win=capture();
  return !!win&&!win.isDestroyed()&&win.isVisible()&&win.webContents===ev.sender&&ev.senderFrame===ev.sender.mainFrame;
 }
 function notify(body){if(e.Notification.isSupported())new e.Notification({title:"Slay the Paste · NVIDIA",body,silent:true,icon:path.join(__dirname,"../../../assets/logo/128x128.png")}).show();}
 ipc.handle("rec:nv",ev=>trusted(ev)?engine.nvStatus():null);
 ipc.handle("rec:start",async(ev,request)=>{
  if(!trusted(ev)||pending||otherBusy())return {error:"请先结束当前操作"};
  const win=capture(),action=request?.action;
  if(!["full","enable","replay"].includes(action))return {error:"仅支持 NVIDIA 全屏和回录"};
  const status=engine.nvStatus();
  if(!status.ready)return {error:"请先在 NVIDIA App 中开启浮窗"};
  if(action!=="full"&&(status.seconds!==30||status.active!==(action==="replay")))return {error:"请先在 NVIDIA 浮窗中检查即时重放设置"};
  // Wait for the actual capture overlay to disappear, including the last composed frame.
  const lock=pending={};
  const cancel=()=>{if(pending===lock)pending=null;win.removeListener("hide",hidden);};
  const guard=setTimeout(cancel,2200);
  function hidden(){
   clearTimeout(guard);
   setTimeout(async()=>{
    if(pending!==lock)return;
    try{
     if(otherBusy()||(!win.isDestroyed()&&win.isVisible()))return;
     await engine.sendNv(action);
    }catch(err){notify(err.message||"录制启动失败");}finally{cancel();}
   },145);
  }
  win.once("hide",hidden);
  return {ok:true};
 });

 e.app.on("before-quit",()=>{pending=null;});
}
module.exports={install};
