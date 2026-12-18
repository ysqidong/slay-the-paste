"use strict";
const cp=require("node:child_process"),readline=require("node:readline"),path=require("node:path");
function create(refresh){
 let proc=null,queued=null,pending=null,last=null,id=0,timer=null,deadline=null,failed=false;
 const close=()=>{
  clearTimeout(timer);clearTimeout(deadline);
  const old=proc;
  proc=null;last=null;queued=null;pending=null;
  if(old){old.stdin.destroy();if(!old.killed)old.kill();}
 };
 function fail(){close();failed=true;}
 function next(){
  timer=null;
  if(pending||!queued||failed)return;
  const q=pending=queued;queued=null;
  if(!proc){
   const child=proc=cp.spawn(path.join(__dirname,"bounds.exe"),[],{stdio:["pipe","pipe","ignore"],windowsHide:true,shell:false});
   const gone=()=>{if(child===proc)fail();};
   child.once("error",gone);child.once("exit",gone);child.stdin.once("error",gone);
   readline.createInterface({input:child.stdout}).on("line",line=>{
    if(child!==proc||!pending)return;
    try{
     const [key,rows]=JSON.parse(line);
     if(key!==pending.id||!Array.isArray(rows))return;
     clearTimeout(deadline);
     const hit=pending;pending=null;
     hit.items=rows.filter(a=>Array.isArray(a)&&a.length===5&&a.every(Number.isSafeInteger)).map(([x,y,w,h,t])=>[x-hit.left,y-hit.top,w,h,t]);
     last=hit;
     if(!queued)refresh();
     else next();
    }catch{fail();}
   });
  }
  deadline=setTimeout(fail,700);
  proc.stdin.write([q.id,q.hwnd,q.pid,q.x+q.left,q.y+q.top].join(" ")+"\n");
 }
 function lookup(win,p){
  if(!win?.hwnd||!win.pid||failed)return [];
  const x=Math.floor(p.x),y=Math.floor(p.y);
  const near=q=>q&&q.hwnd===win.hwnd&&Math.abs(q.x-x)<=3&&Math.abs(q.y-y)<=3;
  if(!near(queued)&&!near(pending)&&!near(last)){
   queued={x,y,id:++id,hwnd:win.hwnd,pid:win.pid,left:win.left,top:win.top};
   if(!timer&&!pending)timer=setTimeout(next,24);
  }
  if(!last||last.hwnd!==win.hwnd)return [];
  return last.items.filter(([l,t,w,h])=>x>=l&&y>=t&&x<l+w&&y<t+h);
 }
 return {lookup,close};
}
module.exports={create};
