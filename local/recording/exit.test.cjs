"use strict";
const path=require("node:path"),fs=require("node:fs"),cp=require("node:child_process"),assert=require("node:assert/strict");
const stage=process.argv[2],out=fs.mkdtempSync(path.join(stage,"shutdown-"));
const kit=path.join(stage,"rec-kit");
if(process.argv[3]==="child"){
 const spawn=cp.spawn;
 cp.spawn=function(...args){const p=spawn(...args);process.send({pid:p.pid});return p;};
 const r=require(path.join(kit,"engine.cjs")).recording({fixture:true},out,s=>{if(s.phase==="recording")process.send({started:true});},0);
 r.start();
}else{
 const p=cp.fork(__filename,[stage,"child"],{windowsHide:true,stdio:["ignore","ignore","inherit","ipc"]});
 const workers=[];
 const guard=setTimeout(()=>{p.kill();process.exitCode=1;},10500);
 p.on("message",m=>{if(m.pid)workers.push(m.pid);if(m.started)setTimeout(()=>p.kill(),350);});
 p.on("exit",()=>setTimeout(()=>{
  clearTimeout(guard);assert.equal(workers.length,2);
  let live=0;
  for(const pid of workers){try{process.kill(pid,0);live++;}catch{}}
  assert.equal(live,0);
  console.log("PASS isolated fixture host interrupted, no audio or FFmpeg worker left");
 },1700));
}
