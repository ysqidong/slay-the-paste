"use strict";
const path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const dir=process.argv[2];
const child=cp.spawn(path.join(dir,"ControlFixture.exe"),[],{windowsHide:true});
let probe,finish=false;
const timeout=setTimeout(()=>{child.kill();probe?.close();console.error("timeout");process.exitCode=1;},4500);
child.stdout.once("data",line=>{
 const [hwnd,x,y]=line.toString().trim().split(" ").map(Number);
 assert.ok(hwnd&&x<0&&y<0);
 const win={hwnd,pid:child.pid,left:-12000,top:-12000},p={x:x+12000,y:y+12000};
 probe=require(path.join(dir,"selection","probe.cjs")).create(()=>{
  const list=probe.lookup(win,p);
  console.log("fixture",list);
  try{
   assert.ok(list.some(r=>r[2]===550&&r[3]===300));
   assert.ok(list.some(r=>r[2]===173&&r[3]===48));
   assert.ok(list.every(a=>a.length===5&&a.every(Number.isInteger)));
   assert.deepEqual(probe.lookup({...win,hwnd:hwnd+1},p),[]);
   console.log("PASS isolated native widget lookup, physical coordinates, geometry only, no stale result");
  }finally{finish=true;clearTimeout(timeout);probe.close();child.stdin.end("\n");}
 });
 assert.deepEqual(probe.lookup(win,p),[]);
});
child.on("exit",()=>{if(!finish)process.exitCode=1;});
