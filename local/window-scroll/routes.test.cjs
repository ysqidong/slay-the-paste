const assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),path=require('node:path');
const base=process.argv[2]||__dirname;
const record=require(path.join(base,"snap-record.cjs"));
const scroll=require(path.join(base,"snap-long.cjs"));
(async()=>{
 const ipc=new EventEmitter();ipc.handle=(id,fn)=>ipc[id]=fn;
 const wc=new EventEmitter();wc.mainFrame={};
 const caller={sender:wc,senderFrame:wc.mainFrame};
 const clip={isDestroyed:()=>false,webContents:wc,getMediaSourceId:()=>"window:101:0"};
 let scope=[{name:"doc",id:"window:202:0"},{name:"self",id:"window:101:0"},{name:"bad",id:"screen:1:0"}];
 const e={ipcMain:ipc,desktopCapturer:{getSources:async op=>{assert.deepEqual(op.types,["window"]);return scope;}},BrowserWindow:{getAllWindows:()=>[clip]}};
 let started;
 record.install(e,()=>clip,(info,id)=>{started=[info,id];},()=>false);
 const list=(ev=caller)=>ipc["snap:windows"](ev);
 const choose=token=>ipc["snap:choose"](caller,token);
 assert.deepEqual(await list({...caller,senderFrame:{}}),[]);
 const rows=await list();assert.equal(rows.length,1);assert.equal(rows[0].name,"doc");
 assert.equal(await choose("window:202:0"),false);
 scope=[];assert.equal(await choose(rows[0].token),false);assert.equal(started,undefined);
 scope=[{name:"doc",id:"window:202:0"}];
 const [r]=await list();
 assert.equal(await choose(r.token),true);
 assert.equal(started[0].windowSource,true);assert.equal(started[1],"window:202:0");
 assert.equal(await choose(r.token),false);
 console.log("PASS single-window recording, reject self, vanished window, unknown and stale tokens, no fallback");
 const clock=[];let ticks=0,stop=0,reads=0;
 const loop=()=>scroll.loop({move:()=>{ticks++;return true;},request:()=>{reads++;},finish:()=>{stop++;},later:f=>{clock.push(f);}});
 const engine=loop();engine.start(400);
 for(const h of [480,560,640,640,640,640]){
   assert.equal(stop,0);clock.shift()();engine.frame(h);
 }
 assert.equal(stop,1);assert.equal(ticks,6);assert.equal(reads,6);
 engine.frame(700);assert.equal(ticks,6);
 const ended=loop();ended.start(250);ended.close();clock.shift()();assert.equal(reads,6);
 scroll.loop({move:()=>false,request:()=>assert.fail(),finish:()=>stop++,later:()=>assert.fail()}).start(400);
 assert.equal(stop,2);
 console.log("PASS auto-scroll, 3 stable frames, end, abort, target lost");
})().catch(e=>{console.error(e);process.exitCode=1;});
