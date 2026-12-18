"use strict";
const path=require("node:path"),{pathToFileURL}=require("node:url");
const {makeVault}=require("./vault.cjs");
const url=pathToFileURL(path.join(__dirname,"settings.html")).href;
function install(e,options){
 const vault=makeVault(e.app.getPath("userData"),e.safeStorage);
 let dialog=null,editing=false,section="general";
 const settings=options&&require("./controls.cjs").controls(e,options);
 function trusted(ev){
  return dialog&&!dialog.isDestroyed()&&ev.sender===dialog.webContents&&
   ev.senderFrame===ev.sender.mainFrame&&ev.senderFrame?.url===url;
 }
 e.ipcMain.handle("stp:preferences",async(ev,action,arg)=>{
  if(!trusted(ev))return {error:"窗口已失效"};
  if(action==="section")return section;
  if(action==="editing"){editing=arg===true;return true;}
  if(!settings)return null;
  try{return await settings.handle(dialog,action,arg);}
  catch{return {error:"设置未能保存，请检查路径或系统权限。"};}
 });
 e.ipcMain.handle("stp:deepseek-key",(ev,action,value)=>{
  if(!trusted(ev))return {error:"denied"};
  try{
   if(action==="save")vault.save(value);
   else if(action==="clear")vault.clear();
   else if(action!=="status")return {error:"denied"};
   return {source:vault.status()};
  }catch(err){return {error:err.message==="invalid"?"invalid":"storage"};}
 });
 function open(parent,page="api"){
  section=page;
  const inCapture=!!parent&&!parent.isDestroyed()&&parent.isVisible();
  if(dialog&&!dialog.isDestroyed()&&inCapture&&!dialog.getParentWindow())dialog.destroy();
  if(dialog&&!dialog.isDestroyed()){
   if(dialog.isMinimized())dialog.restore();
   dialog.webContents.send("stp:settings-section",page);
   dialog.show();dialog.focus();return;
  }
  const win=dialog=new e.BrowserWindow({
   ...(inCapture?{parent,modal:true}:{}),title:"Slay the Paste · 设置",show:false,
   width:762,height:508,minWidth:660,minHeight:430,useContentSize:true,fullscreenable:false,
   autoHideMenuBar:true,backgroundColor:"#fafaf9",
   icon:path.join(__dirname,"../../../assets/logo/128x128.png"),
   webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,
     preload:path.join(__dirname,"preload.cjs"),spellcheck:false,partition:"stp-key-settings"}
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  win.webContents.on("will-navigate",ev=>ev.preventDefault());
  win.webContents.on("will-attach-webview",ev=>ev.preventDefault());
  win.on("blur",()=>{editing=false;});
  win.on("closed",()=>{if(dialog===win){dialog=null;editing=false;}parent?.removeListener("hide",dismiss);});
  function dismiss(){if(!win.isDestroyed())win.close();}
  if(inCapture){win.setAlwaysOnTop(true,"screen-saver",1);parent.once("hide",dismiss);}
  win.once("ready-to-show",()=>{if(!win.isDestroyed()){win.show();win.focus();}});
  win.loadURL(url).catch(dismiss);
 }
 function intercept(key){
  if(!editing||!dialog||dialog.isDestroyed()||!dialog.isFocused())return false;
  dialog.webContents.send("stp:binding",key);return true;
 }
 return {open,preferences:()=>open(null,"general"),read:vault.read,intercept};
}
module.exports={install};
