"use strict";
const {ipcRenderer}=require("electron");
window.addEventListener("DOMContentLoaded",()=>{
 const icons={
  pause:'<rect x="5" y="4" width="5" height="16" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="4" width="5" height="16" rx="1.2" fill="currentColor" stroke="none"/>',
  resume:'<path d="M6 4v16l13-8z" fill="currentColor"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>',
  system:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0q3 3 0 6m3-9q6 6 0 12"/>'
 };
 const svg=id=>'<svg viewBox="0 0 24 24">'+icons[id]+'</svg>';
 document.body.innerHTML='<style>'+
 'html,body{margin:0;background:transparent;overflow:hidden;user-select:none;color:#fafafa;font:13px "Segoe UI","Microsoft YaHei UI"}body{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.004)}section{background:#1e1f22fa;display:flex;align-items:center;justify-content:center;gap:2px;border:1px solid #ffffff35;border-radius:11px;padding:4px 7px;box-shadow:0 1px 3px #0005;transition:opacity .18s,transform .18s}.mini section{opacity:0;transform:translateY(-4px) scale(.93)}aside{opacity:0;position:absolute;left:calc(50% - 21px);height:4px;width:42px;border-radius:4px;background:#fff;box-shadow:0 0 0 1px #0008;pointer-events:none}.mini aside{opacity:.78}header{-webkit-app-region:drag;padding:0 4px;display:flex;align-items:center;gap:7px;height:31px;min-width:80px;font-variant-numeric:tabular-nums}i{width:8px;height:8px;display:block;border-radius:100%;background:#aaaaae}.active i{background:#ff525c}.paused i{background:#eee}time{font-weight:600}b{width:1px;height:20px;background:#ffffff27;margin:0 3px}button{cursor:pointer;display:grid;place-items:center;border:0;border-radius:7px;color:inherit;background:none;width:32px;height:32px;padding:0;position:relative}button:hover{background:#ffffff25}button:disabled{opacity:.4;cursor:default}svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}button[aria-pressed=false]{color:#bababe}button[aria-pressed=false]::after{content:"";position:absolute;width:22px;height:1.7px;transform:rotate(47deg);background:currentColor;box-shadow:0 -1px 0 1px #202124}'+
 '</style><section><header><i></i><time>准备中</time></header><b></b><button id="mic">'+svg("mic")+'</button><button id="system">'+svg("system")+'</button><b></b><button id="pause">'+svg("pause")+'</button><button id="stop" title="停止并保存到视频" aria-label="停止并保存到视频">'+svg("stop")+'</button></section><aside></aside>';
 const $=s=>document.querySelector(s);
 let state={phase:"ready",mask:1},over=false,timeout,notice="";
 function update(){
  const {phase,elapsed,began}=state;
  const sec=Math.floor(((elapsed||0)+(began?Date.now()-began:0))/1000);
  const num=x=>String(x).padStart(2,"0");
  const label=(sec>=3600?num(Math.floor(sec/3600))+":":"")+num(Math.floor(sec/60)%60)+":"+num(sec%60);
  $("time").textContent=({ready:"准备中",starting:"启动中",stopping:"停止中",saving:"保存中",pausing:"暂停中"})[phase]||label;
  $("header").title=(phase==="paused"?"已暂停":"拖动浮条")+" · "+(state.hw?"NVENC":"软件编码");
 }
 function unfold(){
  clearTimeout(timeout);
  if(document.body.classList.contains("mini")){
    document.body.classList.remove("mini");ipcRenderer.send("rec:cmd","unfold");
  }
  if(!over&&state.phase==="recording")timeout=setTimeout(()=>{
   if(!over&&state.phase==="recording"){document.body.classList.add("mini");ipcRenderer.send("rec:cmd","fold");}
  },2800);
 }
 document.body.addEventListener("mouseenter",()=>{over=true;unfold();});
 document.body.addEventListener("mouseleave",()=>{over=false;unfold();});
 document.body.addEventListener("mousemove",()=>{if(document.body.classList.contains("mini")){over=true;unfold();}});
 for(const el of document.querySelectorAll("button"))el.onclick=()=>ipcRenderer.send("rec:cmd",el.id);
 ipcRenderer.on("rec:state",(_,s)=>{
  state=s;unfold();update();
  const paused=s.phase==="paused";
  document.body.classList.toggle("paused",paused);document.body.classList.toggle("active",s.phase==="recording");
  $("#pause").disabled=!(paused||s.phase==="recording");
  $("#pause").innerHTML=svg(paused?"resume":"pause");
  $("#pause").title=paused?"继续":"暂停";$("#pause").setAttribute("aria-label",$("#pause").title);
  $("#stop").disabled=["saving","stopping"].includes(s.phase);
  for(const [name,bit,label] of [["mic",2,"麦克风"],["system",1,"系统声音"]]){
   const b=$("#"+name);b.setAttribute("aria-pressed",String(!!(s.mask&bit)));
   b.title=label+((s.mask&bit)?"已开":"已关");b.setAttribute("aria-label",b.title);
  }
 });
 setInterval(update,240);
});
