"use strict";
const {EventEmitter}=require("node:events"),assert=require("node:assert/strict");
const e={ipcMain:new EventEmitter(),app:new EventEmitter()};
const messages=[];let held=0,enabled=false,installs=0,visible=false,focused=false,seq=0,draining=false;
const native={
 begin(h){assert.equal(h,1492);assert.ok(visible&&focused);assert.ok(!enabled);enabled=true;return ++seq;},
 stop(){enabled=false;held=0;draining=false;},
 finish(){if(!held)this.stop();else draining=true;return held;},
 pressed(){return held;}
};
const win=Object.assign(new EventEmitter(),{
 isDestroyed:()=>false,isVisible:()=>visible,isFocused:()=>focused,getNativeWindowHandle:()=>Buffer.from("d405000000000000","hex"),
 hookWindowMessage(msg,cb){assert.equal(msg,0x8263);this.dispatch=cb;installs++;},
 webContents:Object.assign(new EventEmitter(),{mainFrame:{},isDestroyed:()=>false,send:(...a)=>messages.push(a)})
});
const api=require("./guard.cjs").create(e,()=>win,native);
function shift(v,id=seq){
 if(id===seq){
  held=v;
  if(!held&&draining)native.stop();
 }
 win.dispatch(Buffer.from([v,0,0,0,0,0,0,0]),Buffer.from([id,0,0,0,0,0,0,0]));
}
function lock(cancel=false){e.ipcMain.emit("stp:selection-finished",{sender:win.webContents,senderFrame:win.webContents.mainFrame},cancel);}
api.begin(win);assert.ok(!enabled);
visible=true;win.emit("show");assert.ok(!enabled);
focused=true;win.emit("focus");assert.ok(enabled);
win.emit("show");win.emit("focus");api.arm(win);assert.equal(seq,1);
e.ipcMain.emit("stp:selection-finished",{sender:win.webContents,senderFrame:{}});
assert.ok(enabled);
shift(1);assert.deepEqual(messages.at(-1),["stp:shift",true]);
shift(0);assert.deepEqual(messages.at(-1),["stp:shift",false]);
lock();assert.ok(!enabled);
api.begin(win);shift(1);lock();assert.ok(enabled&&draining);
shift(0);assert.ok(!enabled);
win.emit("focus");assert.ok(!enabled);
api.begin(win);shift(2);lock();assert.ok(draining);win.emit("blur");assert.ok(!enabled);
win.emit("focus");assert.ok(!enabled);
api.begin(win);shift(1);lock(true);assert.ok(!enabled);
api.begin(win);const count=messages.length;shift(1,seq-1);assert.equal(messages.length,count);
api.clear();win.emit("focus");assert.ok(!enabled);
api.begin(win);shift(1);lock();api.clear();assert.ok(!enabled);
api.begin(win);shift(1);win.emit("blur");assert.ok(!enabled);assert.deepEqual(messages.at(-1),["stp:shift",false]);
win.emit("focus");assert.ok(enabled);win.emit("hide");assert.ok(!enabled);
win.emit("focus");assert.ok(!enabled);
api.begin(win);win.webContents.emit("did-start-loading");assert.ok(!enabled);
api.begin(win);win.webContents.emit("render-process-gone");assert.ok(!enabled);
api.begin(win);win.emit("closed");assert.ok(!enabled);
api.begin(win);e.app.emit("will-quit");assert.ok(!enabled);
assert.equal(installs,1);
console.log("PASS visible/focused picker only, release-only edit, stale event rejection, immediate cancel, blur, hide, reload, crash and quit");
