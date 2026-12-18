"use strict";
const path=require("node:path"),{pathToFileURL}=require("node:url");
const {makeVault}=require("./vault.cjs");
const url=pathToFileURL(path.join(__dirname,"settings.html")).href;
function install(e){
 const vault=makeVault(e.app.getPath("userData"),e.safeStorage);
 let dialog=null;
 e.ipcMain.handle("stp:deepseek-key",(ev,action,value)=>{
  if(!dialog||dialog.isDestroyed()||ev.sender!==dialog.webContents||
     ev.senderFrame!==ev.sender.mainFrame||ev.senderFrame.url!==url)return {error:"denied"};
  try{
   if(action==="save")vault.save(value);
   else if(action==="clear")vault.clear();
   else if(action!=="status")return {error:"denied"};
   return {source:vault.status()};
  }catch(err){return {error:err.message==="invalid"?"invalid":"storage"};}
 });
 function open(parent){
  if(dialog&&!dialog.isDestroyed()){
   if(dialog.isMinimized())dialog.restore();
   dialog.show();dialog.focus();return;
  }
  const inCapture=!!parent&&!parent.isDestroyed()&&parent.isVisible();
  const win=dialog=new e.BrowserWindow({
   ...(inCapture?{parent,modal:true}:{}),title:"DeepSeek API 密钥",show:false,
   width:450,height:342,useContentSize:true,resizable:false,maximizable:false,fullscreenable:false,
   autoHideMenuBar:true,backgroundColor:"#fafaf9",
   icon:path.join(__dirname,"../../../assets/logo/128x128.png"),
   webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,
     preload:path.join(__dirname,"preload.cjs"),spellcheck:false,partition:"stp-key-settings"}
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  win.webContents.on("will-navigate",ev=>ev.preventDefault());
  win.webContents.on("will-attach-webview",ev=>ev.preventDefault());
  win.on("closed",()=>{if(dialog===win)dialog=null;parent?.removeListener("hide",dismiss);});
  function dismiss(){if(!win.isDestroyed())win.close();}
  if(inCapture){win.setAlwaysOnTop(true,"screen-saver",1);parent.once("hide",dismiss);}
  win.once("ready-to-show",()=>{if(!win.isDestroyed()){win.show();win.focus();}});
  win.loadURL(url).catch(dismiss);
 }
 return {open,read:vault.read};
}
module.exports={install};
