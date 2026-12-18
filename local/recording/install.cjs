"use strict";
const path=require("node:path"),crypto=require("node:crypto"),fs=require("node:fs");
const core=require("./engine.cjs");
function install(e,capture,otherBusy,engine=core){
 const ipc=e.ipcMain;
 let current=null,pending=null,offered=new Map(),epoch=0;
 function trusted(ev){
  const win=capture();
  return !!win&&!win.isDestroyed()&&win.isVisible()&&win.webContents===ev.sender&&ev.senderFrame===win.webContents.mainFrame;
 }
 function busy(){return !!(current||pending||otherBusy());}
 function notify(body,file){
  if(!e.Notification.isSupported())return;
  const toast=new e.Notification({title:"eSearch 录屏",body,silent:true});
  if(file)toast.once("click",()=>e.shell.showItemInFolder(file));
  toast.show();
 }
 async function list(){
  let timer;
  try{
   const rows=await Promise.race([e.desktopCapturer.getSources({types:["window"],thumbnailSize:{width:0,height:0},fetchWindowIcons:false}),new Promise(r=>timer=setTimeout(()=>r([]),4000))]);
   const own=new Set(e.BrowserWindow.getAllWindows().filter(w=>!w.isDestroyed()).map(w=>w.getMediaSourceId().split(":")[1]));
   return rows.filter(w=>/^window:[1-9]\d*:\d+$/.test(w.id)&&w.name?.trim()&&!own.has(w.id.split(":")[1]));
  }catch{return [];}finally{clearTimeout(timer);}
 }
 ipc.handle("rec:windows",async ev=>{
  if(!trusted(ev)||busy())return [];
  const my=++epoch;offered.clear();
  const rows=await list();
  if(epoch!==my||!trusted(ev)||busy())return [];
  return rows.slice(0,160).map(w=>{
   const token=crypto.randomUUID();
   offered.set(token,{id:w.id,frame:ev.senderFrame,expires:Date.now()+60000});
   return {name:w.name.slice(0,180),token};
  });
 });
 ipc.on("rec:discard",ev=>{if(trusted(ev)){epoch++;offered.clear();}});
 ipc.handle("rec:nv",ev=>trusted(ev)?engine.nvStatus():null);
 function panel(bounds,guide){
  const w=new e.BrowserWindow({...bounds,show:false,frame:false,transparent:true,skipTaskbar:true,resizable:false,focusable:false,
   movable:!guide,hasShadow:false,alwaysOnTop:true,autoHideMenuBar:true,enableLargerThanScreen:true,
   webPreferences:{preload:path.join(__dirname,guide?"edge.cjs":"bar.cjs"),contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:false}});
  w.setContentProtection(true);w.setAlwaysOnTop(true,"screen-saver");
  if(guide)w.setIgnoreMouseEvents(true);
  w.webContents.setZoomFactor(1);
  w.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  w.webContents.on("will-navigate",ev=>ev.preventDefault());
  w.setBounds(bounds,false);return w;
 }
 function showBar(t,d,mask){
  const box=d.workArea;let bar,edge;
  const width=282,height=50;
  let x=box.x+box.width-width-20,y=box.y+16;
  const folder=e.app.getPath("videos");fs.mkdirSync(folder,{recursive:true});
  function close(){for(const w of [bar,edge])if(w&&!w.isDestroyed())w.destroy();}
  try{
   if(t.area){
    const a=t.area,b=d.bounds,sx=b.width/a.W,sy=b.height/a.H;
    const rect={x:b.x+Math.round(a.x*sx),y:b.y+Math.round(a.y*sy),width:Math.round(a.w*sx),height:Math.round(a.h*sy)};
    edge=panel({x:rect.x-2,y:rect.y-2,width:rect.width+4,height:rect.height+4},true);
    x=Math.max(box.x+4,Math.min(box.x+box.width-width-4,rect.x+rect.width-width));
    y=rect.y+rect.height+8;
    if(y+height>box.y+box.height)y=rect.y-height-8;
    if(y<box.y)y=box.y+14;
   }
   bar=panel({x,y,width,height},false);
   const report=state=>{
    if(state.warning)notify(state.warning);
    if(!bar.isDestroyed())bar.webContents.send("rec:state",state);
   };
   const session=engine.recording(t,folder,report,mask);
   const s=current={session,bar};
   session.finished.then(({file,reason})=>{
    if(current===s)current=null;close();
    if(file)notify((reason?reason+"，已保存可用部分\n":"已保存到「视频」\n")+path.basename(file),file);
    else notify(reason||"没有可保存的录制内容");
   });
   bar.once("closed",()=>{if(current===s)session.command("stop");});
   bar.webContents.once("render-process-gone",()=>session.command("stop"));
   const bootstrap=w=>w.loadURL("data:text/html;charset=utf-8,"+encodeURIComponent('<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><body></body>'));
   const guard=setTimeout(()=>{if(current===s&&session.state().phase==="ready")session.command("stop");},5000);
   Promise.all([bootstrap(bar),...(edge?[bootstrap(edge)]:[])]).then(()=>{
    clearTimeout(guard);
    if(current!==s||bar.isDestroyed())return;
    if(edge&&!edge.isDestroyed())edge.showInactive();
    bar.showInactive();session.start();
   }).catch(()=>session.command("stop"));
  }catch(err){close();throw err;}
 }
 ipc.on("rec:cmd",(ev,command)=>{
  const s=current;
  if(!s||s.bar.isDestroyed()||s.bar.webContents!==ev.sender||ev.senderFrame!==ev.sender.mainFrame)return;
  if(command==="fold")s.bar.setIgnoreMouseEvents(true,{forward:true});
  else if(command==="unfold")s.bar.setIgnoreMouseEvents(false);
  else if(["stop","pause","mic","system"].includes(command))s.session.command(command);
 });
 ipc.handle("rec:start",async(ev,request)=>{
  if(!trusted(ev)||busy())return {error:"请先结束当前录制或长截图"};
  const win=capture();const {action,mask}=request||{};
  if(!Number.isInteger(mask)||mask<0||mask>3)return {error:"声音设置无效"};
  let target,display;
  try{
   if(action==="area"){
    const area=engine.region(request);
    display=e.screen.getAllDisplays().find(d=>String(d.id)===request.id);
    if(!display)return {error:"屏幕已改变，请重新框选"};
    const b=display.bounds;
    const p=e.screen.dipToScreenPoint({x:b.x+Math.floor(b.width/2),y:b.y+Math.floor(b.height/2)});
    target={area,cx:p.x,cy:p.y};
   }else if(action==="window"){
    const item=offered.get(request.token),my=epoch;
    if(!item||item.expires<Date.now()||item.frame!==ev.senderFrame)return {error:"请重新选择窗口"};
    const valid=(await list()).some(w=>w.id===item.id);
    if(!valid||my!==epoch||busy()||!trusted(ev))return {error:"窗口已改变，请重新选择"};
    target={hwnd:item.id.split(":")[1]};display=e.screen.getDisplayMatching(win.getBounds());
   }else if(["full","enable","replay"].includes(action)){
    const status=engine.nvStatus();
    if(!status.ready)return {error:"请先在 NVIDIA App 中打开浮窗"};
    if(action!=="full"&&(status.seconds!==30||status.active!==(action==="replay")))return {error:"即时重放设置已变化，请重新打开菜单"};
   }else return {error:"录制模式不可用"};
  }catch(ex){return {error:ex.message};}
  epoch++;offered.clear();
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
     if(target)showBar(target,display,mask);
     else await engine.sendNv(action);
    }catch(err){notify(err.message||"录制启动失败");}finally{cancel();}
   },145);
  }
  win.once("hide",hidden);
  return {ok:true};
 });
 let exiting=false;
 e.app.on("before-quit",ev=>{
  if(!current)return;
  ev.preventDefault();if(exiting)return;exiting=true;
  const session=current.session;session.command("stop");session.finished.finally(()=>e.app.quit());
 });
 return {busy:()=>!!(pending||current)};
}
module.exports={install};
