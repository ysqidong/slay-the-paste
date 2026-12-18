"use strict";
const path=require("node:path"),{randomUUID}=require("node:crypto");
function install(e,capture,start,busy){
 let offered=new Map(),epoch=0;
 const trusted=ev=>{
   const win=capture();
   return win&&!win.isDestroyed()&&win.webContents===ev.sender&&ev.senderFrame===ev.sender.mainFrame;
 };
 async function list(){
   let timer;
   try{
     const rows=await Promise.race([
       e.desktopCapturer.getSources({types:["window"],thumbnailSize:{width:0,height:0},fetchWindowIcons:false}),
       new Promise(resolve=>timer=setTimeout(()=>resolve([]),4500))
     ]);
     const exclude=new Set(e.BrowserWindow.getAllWindows().filter(w=>!w.isDestroyed()).map(w=>w.getMediaSourceId().split(':')[1]));
     return rows.filter(x=>/^window:\d+:\d+$/.test(x.id)&&x.name?.trim()&&!exclude.has(x.id.split(':')[1]));
   }catch{return [];}finally{clearTimeout(timer);}
 }
 e.ipcMain.handle("snap:windows",async ev=>{
    if(!trusted(ev)||busy())return [];
    offered.clear();const k=++epoch;
    const rows=await list();
    if(k!==epoch||!trusted(ev))return [];
    return rows.slice(0,120).map(x=>{
      const token=randomUUID();
      offered.set(token,{id:x.id,frame:ev.senderFrame,until:Date.now()+60000});
      return {token,name:x.name.slice(0,175)};
    });
 });
 e.ipcMain.handle("snap:choose",async(ev,token)=>{
    const item=offered.get(token);
    if(!item||item.frame!==ev.senderFrame||!trusted(ev)||busy()||Date.now()>item.until)return false;
    offered.clear();const k=++epoch;
    const rows=await list();
    if(!rows.some(w=>w.id===item.id)||k!==epoch||!trusted(ev)||busy()||capture().isVisible?.()===false)return false;
    start({windowSource:true,rect:[0,0,2,2],w:2,h:2,r:1},item.id);
    return true;
 });
 e.ipcMain.on("snap:discard",ev=>{if(trusted(ev)){offered.clear();epoch++;}});
}
function control(e,recorder,send,show=true){
 const a=e.screen.getDisplayNearestPoint(e.screen.getCursorScreenPoint()).workArea;
 const win=new e.BrowserWindow({show:false,frame:false,transparent:true,hasShadow:false,skipTaskbar:true,
   alwaysOnTop:true,autoHideMenuBar:true,resizable:false,width:242,height:44,x:a.x+a.width-258,y:a.y+15,
   webPreferences:{preload:path.join(__dirname,"snap-record-bar.cjs"),nodeIntegration:false,sandbox:true,contextIsolation:true}});
 win.setAlwaysOnTop(true,"screen-saver");
 const stop=ev=>{if(ev.sender===win.webContents&&!recorder.isDestroyed())send(recorder.webContents,"recordState",["stop"]);};
 e.ipcMain.on("snap:end-record",stop);
 win.once("closed",()=>{e.ipcMain.removeListener("snap:end-record",stop);if(!recorder.isDestroyed())send(recorder.webContents,"recordState",["stop"]);});
 win.webContents.once("did-finish-load",()=>{if(show&&!win.isDestroyed())win.showInactive();});
 win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<!doctype html><meta charset=utf-8><body></body>')).catch(()=>{if(!win.isDestroyed())win.destroy();});
 return win;
}
module.exports={install,control};
