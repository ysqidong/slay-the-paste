"use strict";
const path=require("node:path");
const artwork=require("./menu.json");

module.exports=function createTray(e,store,capture,settings,openKey){
  const {nativeImage,nativeTheme,app}=e;
  const icons=new Map();
  function trayIcon(color){
    if(!icons.has(color)){
      const image=nativeImage.createFromPath(path.join(__dirname,color+".ico"));
      if(image.isEmpty())throw Error("Cannot load eSearch tray icon");
      icons.set(color,image);
    }
    return icons.get(color);
  }
  function itemIcon(color,name){
    const key=color+"/"+name;
    if(!icons.has(key)){
      const image=nativeImage.createEmpty();
      for(const [px,png] of Object.entries(artwork[color][name])){
        image.addRepresentation({scaleFactor:Number(px)/16,buffer:Buffer.from(png,"base64")});
      }
      icons.set(key,image);
    }
    return icons.get(key);
  }
  function foreground(){
    const pref=store.get("托盘");
    if(pref==="白")return "white";
    if(pref==="黑")return "black";
    const dark=nativeTheme.shouldUseDarkColorsForSystemIntegratedUI??nativeTheme.shouldUseDarkColors;
    return (pref==="跟随系统反"?!dark:dark)?"white":"black";
  }
  const tray=new e.Tray(trayIcon(foreground()));
  const leftClick=Boolean(store.get("点击托盘自动截图"));
  let menu,last="";
  function refresh(){
    const fg=foreground();
    const color=nativeTheme.shouldUseDarkColors?"white":"black";
    const copy=store.get("全局工具快捷键.copy")||"";
    const save=store.get("全局工具快捷键.save")||"";
    const signature=JSON.stringify([fg,color,copy,save]);
    if(last===signature)return;
    const command=(name,label,click,key="")=>({
      id:name,label,icon:itemIcon(color,name),click,
      ...(key?{accelerator:key,registerAccelerator:false}:{})
    });
    const next=e.Menu.buildFromTemplate([
      command("copy","截图并复制",()=>capture(undefined,"copy"),copy),
      command("save","截图并保存到图片",()=>capture(undefined,"save"),save),
      {type:"separator"},
      ...(openKey?[{...command("settings","DeepSeek API 密钥…",()=>openKey()),id:"api-key"}]:[]),
      command("settings","设置",()=>settings()),
      {type:"separator"},
      command("restart","重启",()=>{app.relaunch();app.exit(0);}),
      command("quit","退出",()=>app.quit())
    ]);
    if(last)tray.setImage(trayIcon(fg));
    tray.setToolTip(app.getName()+(leftClick?" · 单击截图":""));
    menu=next;
    if(!leftClick)tray.setContextMenu(menu);
    last=signature;
  }
  refresh();
  if(leftClick){
    tray.on("click",()=>capture(undefined,"copy"));
    tray.on("right-click",()=>{refresh();tray.popUpContextMenu(menu);});
  }
  return {refresh,tray};
};
