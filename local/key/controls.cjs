"use strict";
const fs=require("node:fs");
const hot=name=>"全局工具快捷键."+name;
const launchName="SlayThePaste.Desktop";
const keys=["copy","save"];
function controls(e,{store,capture,refresh,history,reload,video}){
 const shortcuts=e.globalShortcut;
 const display=(kind)=>store.get(hot(kind))||"";
 const folder=()=>store.get("保存.保存路径.图片")||e.app.getPath("pictures");
 const login=()=>e.app.getLoginItemSettings({name:launchName,path:process.execPath}).openAtLogin;
 function change(kind,value){
  if(!keys.includes(kind)||typeof value!=="string"||
     !/^(?:(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?)(?:[A-Z0-9]|F(?:[1-9]|1[0-2]))$/.test(value)||
     !/^(Ctrl\+|Alt\+|F[1-9])/.test(value))return "请使用 Ctrl 或 Alt 组合键，或 F1 至 F12。";
  const old=display(kind);
  if(old===value&&shortcuts.isRegistered(old))return "";
  if(keys.some(k=>k!==kind&&display(k)===value))return "这组快捷键已分配给另一个截图操作。";
  let ok=false;
  try{ok=shortcuts.register(value,()=>capture(kind));}catch{}
  if(!ok)return "此快捷键已被占用，原快捷键保持不变。";
  try{store.set(hot(kind),value);}
  catch{shortcuts.unregister(value);throw Error("write");}
  if(old&&old!==value)shortcuts.unregister(old);
  refresh();
  return "";
 }
 async function info(){
  const list=await history().count();
  return {folder:folder(),login:login(),history:store.get("slay.history")!==false,count:list,
   recording:store.get("slay.nvidia")!==false,video:video(),
   bindings:Object.fromEntries(keys.map(k=>[k,{key:display(k),active:!!display(k)&&shortcuts.isRegistered(display(k))}]))};
 }
 async function handle(win,action,arg){
  let error="";
  switch(action){
   case "read":break;
   case "shortcut":error=change(arg?.kind,arg?.key);break;
   case "login":
    if(typeof arg!=="boolean")return {error:"请求无效"};
    e.app.setLoginItemSettings({openAtLogin:arg,name:launchName,path:process.execPath});
    if(login()!==arg)error="请在 Windows 启动应用中检查权限。";
    break;
   case "folder":{
    const out=await e.dialog.showOpenDialog(win,{title:"选择截图保存位置",defaultPath:folder(),properties:["openDirectory","createDirectory"]});
    if(!out.canceled&&out.filePaths.length===1){
     const target=out.filePaths[0];
     if(!fs.statSync(target).isDirectory())throw Error("folder");
     fs.accessSync(target,fs.constants.W_OK);store.set("保存.保存路径.图片",target);
    }
    break;
   }
   case "openFolder":if(await e.shell.openPath(folder()))error="无法打开目录，请重新选择。";break;
   case "resetFolder":store.set("保存.保存路径.图片",e.app.getPath("pictures"));break;
   case "clearHistory":{
    const {response}=await e.dialog.showMessageBox(win,{type:"warning",title:"清空截图历史",message:"永久删除所有本机截图历史？",detail:"另存的图片和当前剪贴板不会受到影响。",buttons:["取消","清空历史"],defaultId:0,cancelId:0,noLink:true});
    if(response===1)await history().clear();
    break;
   }
   case "history":case "recording":
    if(typeof arg!=="boolean")return {error:"请求无效"};
    store.set(action==="history"?"slay.history":"slay.nvidia",arg);
    if(action==="recording")reload();
    break;
   default:return {error:"请求无效"};
  }
  return {...await info(),error};
 }
 return {handle};
}
module.exports={controls};
