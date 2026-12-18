"use strict";
const path=require("node:path");
function loop({move,request,finish,later}){
 let live=false,awaiting=false,cycles=0,stalled=0,previous=0;
 function end(why){if(live){live=false;finish(why);}}
 function tick(){
   if(!live)return;
   if(++cycles>180)return end("limit");
   if(!move())return end("lost");
   later(()=>{if(!live)return;awaiting=true;request();});
 }
 return {
  start(h){if(!live){previous=h;live=true;tick();}},
  frame(h){
    if(!live||!awaiting)return;
    awaiting=false;
    if(h>previous){stalled=0;previous=h;}else stalled++;
    if(stalled>=3)return end("bottom");
    tick();
  },
  close(){live=false;}
 };
}
function create(e,capture,send,finish,options={}){
 let session=null;
 const ipc=e.ipcMain;
 function tell(s,w,key,args=[]){if(session===s&&w&&!w.isDestroyed())send(w.webContents,key,args);}
 function clear(){
   const s=session;session=null;
   if(!s)return;
   s.engine?.close();
   clearTimeout(s.watch);clearTimeout(s.tick);
   if(s.frame&&!s.frame.isDestroyed())s.frame.destroy();
 }
 function open(display,data,bar){
   clear();
   if(!data.snap||process.platform!=="win32")return;
   const [x,y,w,h]=data.rect;
   const scale=data.ratio||display.scaleFactor;
   const box={x:display.bounds.x+Math.round(x/scale),y:display.bounds.y+Math.round(y/scale),
     width:Math.max(1,Math.round(w/scale)),height:Math.max(1,Math.round(h/scale))};
   const frame=new e.BrowserWindow({...box,show:false,skipTaskbar:true,focusable:false,frame:false,transparent:true,
     resizable:false,movable:false,alwaysOnTop:true,hasShadow:false,enableLargerThanScreen:true,
     webPreferences:{preload:path.join(__dirname,"snap-guide.cjs"),sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}});
   const s=session={frame,bar,mode:"ready",h};
   frame.setBounds(box,false);
   frame.setAlwaysOnTop(true,"screen-saver");
   frame.setContentProtection(true);
   frame.webContents.on("did-finish-load",()=>{
     if(s!==session)return;
     if(!options.test){frame.showInactive();if(!bar.isDestroyed())bar.moveTop();}
     tell(s,bar,"snap_long_status",["ready"]);
   });
   frame.webContents.once("render-process-gone",()=>{if(session===s)finish();});
   frame.once("closed",()=>{if(session===s)finish();});
   frame.loadURL("data:text/html;charset=utf-8,"+encodeURIComponent('<!doctype html><meta charset=utf-8><body></body>')).catch(()=>{if(session===s)finish();});
 }
 ipc.on("snap:anchor",(ev,fx,fy,mode)=>{
   const s=session;
   if(!s||s.mode!=="ready"||s.frame.isDestroyed()||ev.sender!==s.frame.webContents||!Number.isFinite(fx)||!Number.isFinite(fy)||
       fx<0||fx>1||fy<0||fy>1)return;
   const bounds=s.frame.getBounds();
   const point=e.screen.dipToScreenPoint({x:bounds.x+Math.floor(fx*bounds.width),y:bounds.y+Math.floor(fy*bounds.height)});
   s.frame.setIgnoreMouseEvents(true);
   s.mode=mode==="auto"?"auto":"manual";
   s.frame.webContents.send("snap:mode",s.mode);
   tell(s,s.bar,"snap_long_status",[s.mode]);
   if(s.mode!=="auto")return;
   tell(s,capture(),"snap_auto_start",[]);
   const end=why=>{
     if(session!==s)return;
     if(why==="lost"||why==="limit")tell(s,capture(),"snap_auto_reason",[why]);
     finish();
   };
   s.tick=setTimeout(()=>{
     if(s!==session)return;
     let wheel;
     try{wheel=options.wheel||require("./snap-scroll.node");}catch{return end("lost");}
     if(!wheel.begin(point.x,point.y))return end("lost");
     s.engine=loop({
       move:()=>s===session&&wheel.step(),
       request:()=>{
         s.watch=setTimeout(()=>end("lost"),4500);
         tell(s,capture(),"snap_auto_frame",[]);
       },
       later:f=>{s.tick=setTimeout(f,420);},finish:end
     });
     s.engine.start(s.h);
   },90);
 });
 ipc.on("snap:height",(ev,h)=>{
   const s=session;
   if(!s?.engine||ev.sender!==capture()?.webContents||!Number.isSafeInteger(h))return;
   clearTimeout(s.watch);s.engine.frame(h);
 });
 return {open,clear};
}
module.exports={create,loop};
