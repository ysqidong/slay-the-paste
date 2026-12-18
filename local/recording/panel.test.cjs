"use strict";
// Run only as the main entry of the isolated offscreen test application.
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const {app,BrowserWindow,ipcMain}=require("electron"),{EventEmitter}=require("node:events");
const dir=path.join(__dirname,"rec-kit");
const engine=require(path.join(dir,"engine.cjs"));
const profile=process.argv.find(s=>s.startsWith("--userData=")).slice(11);
assert.ok(profile.includes("eSearch-offscreen-"));
app.setPath("userData",profile);
app.on("window-all-closed",()=>{});
const log=t=>fs.appendFileSync(path.join(profile,"panels.txt"),t+"\n");
const die=e=>{log("FAIL "+(e.stack||e));app.exit(1);};
process.on("uncaughtException",die);process.on("unhandledRejection",die);
setTimeout(()=>die("timed out"),18000);
const delay=n=>new Promise(resolve=>setTimeout(resolve,n));
app.whenReady().then(async()=>{
 const clip=new EventEmitter(),mock={mainFrame:{}};let visible=true;
 Object.assign(clip,{webContents:mock,isVisible:()=>visible,isDestroyed:()=>false,getBounds:()=>display.bounds});
 const display={id:120,workArea:{x:0,y:0,width:1700,height:900},bounds:{x:0,y:0,width:1700,height:920}};
 const ev={sender:mock,senderFrame:mock.mainFrame};
 const handlers={},shown=[],calls=[],messages=[];
 let bar,guide;
 class HiddenPanel extends BrowserWindow {
  constructor(opts){
   super({...opts,show:false,webPreferences:{...opts.webPreferences,offscreen:true}});
   assert.ok(this.webContents.isOffscreen());
   if(opts.movable)bar=this;else guide=this;
   this.webContents.on("console-message",d=>log(d.message.slice(0,180)));
   this.webContents.on("preload-error",(_,__,err)=>die(err));
   this.webContents.on("paint",(_e,_r,image)=>{this.latest=image;});
   this.showInactive=()=>{shown.push(this);assert.equal(this.isVisible(),false);};
  }
 }
 const fake={
  app:{on:()=>{},getPath:()=>profile},
  ipcMain:{on:(...a)=>ipcMain.on(...a),handle:(k,fn)=>{handlers[k]=fn;}},
  screen:{getAllDisplays:()=>[display],dipToScreenPoint:p=>p,getDisplayMatching:()=>display},
  Notification:class {static isSupported(){return false;}},
  BrowserWindow:HiddenPanel,
  desktopCapturer:{getSources:async()=>[{id:"window:765:0",name:"fixture"},{id:"unsafe",name:"no"}]}
 };
 let nv={ready:true,active:false,seconds:30};
 const ll=require(path.join(dir,"install.cjs")).install(fake,()=>clip,()=>false,{
  region:engine.region,nvStatus:()=>nv,sendNv:v=>calls.push(v),
  recording(t,folder,emit,mask){
   assert.equal(mask,1);
   const s={phase:"ready",mask,elapsed:0,began:0,hw:true};let resolve;
   calls.push(t.hwnd||"area");
   return {finished:new Promise(r=>{resolve=r;}),state:()=>s,start(){s.phase="recording";s.began=Date.now();emit(s);},
    command(cmd){messages.push(cmd);if(cmd==="stop")resolve({});else if(cmd==="pause")s.phase=s.phase==="paused"?"recording":"paused";else s.mask^=cmd==="system"?1:2;emit(s);}};
  }
 });
 const request=opt=>handlers["rec:start"](ev,{mask:1,...opt});
 const start=async opt=>{
  const n=calls.length;
  assert.deepEqual(await request(opt),{ok:true});assert.equal(calls.length,n);assert.ok(ll.busy());
  assert.ok((await request(opt)).error);visible=false;clip.emit("hide");await delay(560);
 };
 assert.ok((await handlers["rec:start"]({sender:{},senderFrame:{}},{action:"full",mask:1})).error);
 assert.ok((await request({action:"replay"})).error);
 assert.ok((await request({action:"window",token:"invalid"})).error);
 await start({action:"area",rect:[10,20,440,310],w:1700,h:920,id:"120"});
 assert.equal(shown.length,2);assert.ok(bar&&!bar.isVisible()&&guide&&!guide.isVisible());
 const run=code=>bar.webContents.executeJavaScript(code);
 const button=k=>run("document.getElementById('"+k+"').click()");
 assert.equal(await run("document.querySelectorAll('button').length"),4);
 assert.equal(await run("document.getElementById('mic').getAttribute('aria-pressed')"),"false");
 assert.ok(bar.latest);
 fs.writeFileSync(path.join(profile,"bar.png"),bar.latest.toPNG());
 await button("mic");await button("system");await button("pause");await delay(160);
 assert.equal(await run("document.getElementById('pause').title"),"继续");
 await button("pause");await delay(3050);
 assert.ok(await run("document.body.classList.contains('mini')"));
 await run("document.body.dispatchEvent(new MouseEvent('mousemove'))");await delay(90);
 assert.ok(!await run("document.body.classList.contains('mini')"));
 await button("stop");await delay(100);assert.ok(!ll.busy());
 assert.deepEqual(messages,["mic","system","pause","pause","stop"]);assert.equal(guide.isDestroyed(),true);
 visible=true;const windows=await handlers["rec:windows"](ev);assert.equal(windows.length,1);
 await start({action:"window",token:windows[0].token});await button("stop");await delay(90);
 visible=true;await start({action:"enable"});visible=true;nv.active=true;
 await start({action:"replay"});visible=true;await start({action:"full"});
 assert.deepEqual(calls,["area","765","enable","replay","full"]);
 log("PASS hidden real preload, edge, audio controls, pause, resume, fold, reveal, stop, token, hide-before-start, mocked NV routes");app.exit(0);
});
