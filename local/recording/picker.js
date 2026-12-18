const snapWindowPicker=(()=>{
 const ipc=require("electron").ipcRenderer;
 const svg={
  area:'<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="4 4"/><path d="M8 12h8m-4-4v8"/>',
  window:'<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M3 9h18M6 6.6h.25M9 6.6h.25"/>',
  full:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M7 21h10M12 18v3"/>',
  replay:'<path d="M4 10a8.5 8.5 0 1 1 .8 7M3.5 4.5v6h6M12 8v5l3 1.8"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>',
  system:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0q3 3 0 6m3-9q6 6 0 12"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
 };
 const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+svg[id]+'</svg>';
 let current;
 function clear(){
  if(!current)return;
  current.abort.abort();current.el.remove();current=null;ipc.send("rec:discard");
 }
 async function open(){
  if(current){clear();return;}
  if(!canUseDesktop())return;
  const el=document.createElement("aside");el.id="es-record-picker";
  el.style.cssText="all:initial;position:fixed;display:block;pointer-events:auto;z-index:145;width:min(352px,calc(100vw - 20px));box-sizing:border-box;";
  const root=el.attachShadow({mode:"open"}),$=s=>root.querySelector(s);
  root.innerHTML='<style>'+
  '*{box-sizing:border-box}[hidden]{display:none!important}section{background:#202124;border:1px solid #ffffff24;border-radius:13px;color:#fafafa;padding:12px;box-shadow:0 4px 20px #0004,0 1px 3px #0005;font:13px/1.4 "Segoe UI","Microsoft YaHei UI";user-select:none}button{font:inherit;color:inherit;border:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;border-radius:7px;height:32px;background:none;padding:0 9px;outline:none;transition:background .1s}button:disabled{opacity:.45;cursor:default}button:hover:enabled,button:focus-visible{background:#ffffff19}svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}header,footer,nav,.tools,.line{display:flex;align-items:center;gap:4px}header{height:22px;margin:0 0 12px 3px;font-weight:600;font-size:14px}header span,small{font-size:12px;font-weight:400;color:#b7babe}header span{margin-left:auto;margin-right:3px}header button{padding:0 4px;height:25px;color:#c8c9cc}nav{background:#0f1012;padding:3px;border-radius:9px}nav button{flex:1;height:31px;color:#ccc}nav button[aria-pressed=true]{color:white;background:#3f4145;box-shadow:0 1px 3px #0005}.tools{margin:10px 0}.tools button{padding:0;width:32px;position:relative}.tools [aria-pressed=false]{color:#b7babe}.tools [aria-pressed=false]::after{content:"";position:absolute;width:22px;height:1.7px;transform:rotate(47deg);background:currentColor;box-shadow:0 -1px 0 1px #202124}.tools span{margin-right:auto;color:#d4d6da;padding-left:3px;font-variant-numeric:tabular-nums}.tools #start{background:#f6f6f6;color:#17181a;padding:0 14px;margin-left:4px;width:auto;font-weight:600}.tools #start:hover{background:#dadada}main{max-height:min(220px,calc(100vh - 255px));overflow-y:auto;overscroll-behavior:contain}main button{display:block;width:100%;text-align:left;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;padding-left:10px}footer{margin-top:10px;border-top:1px solid #ffffff1c;padding:10px 0 0 3px;gap:8px}footer small{margin-right:auto}footer button{background:#ffffff12;height:29px;font-size:12px}footer svg{width:18px;height:18px}#msg{display:block;margin:8px 3px 1px;color:#ddd}'+
  '</style><section><header>录屏<span></span><button id="close" aria-label="关闭">'+icon("close")+'</button></header><nav>'+
  [["area","区域"],["window","窗口"],["full","全屏"]].map(([id,title])=>'<button data-mode="'+id+'">'+icon(id)+title+'</button>').join("")+
  '</nav><div class="tools"><span></span><button id="mic">'+icon("mic")+'</button><button id="system">'+icon("system")+'</button><button id="start">开始</button></div><main hidden></main><footer>'+icon("replay")+'即时重放<small>NVIDIA · 30 秒</small><button id="replay" disabled>读取中</button></footer><small id="msg" hidden></small></section>';
  document.documentElement.append(el);
  const item=current={el,abort:new AbortController(),mode:"area",mask:1,nv:null,seq:0};
  function pos(){
   if(item!==current)return;
   const b=document.querySelector('#es-dock [data-act="record"]').getBoundingClientRect();
   const top=b.bottom+10+el.offsetHeight<innerHeight?b.bottom+10:b.top-10-el.offsetHeight;
   el.style.left=Math.max(8,Math.min(b.right-el.offsetWidth+24,innerWidth-el.offsetWidth-8))+"px";
   el.style.top=Math.max(8,top)+"px";
  }
  function msg(s){$("#msg").hidden=!s;$("#msg").textContent=s||"";pos();}
  for(const key of ["pointerdown","pointermove","pointerup","mousemove","mousedown","mouseup","wheel","click","dblclick","keydown"])el.addEventListener(key,e=>e.stopPropagation());
  window.addEventListener("pointerdown",e=>{if(!e.composedPath().includes(el)&&!e.target?.closest?.('[data-act="record"]'))clear();},{capture:true,signal:item.abort.signal});
  window.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();clear();}},{capture:true,signal:item.abort.signal});
  $("#close").onclick=clear;
  async function commit(action,token){
   if(item!==current||item.waiting||!canUseDesktop())return;
   item.waiting=true;
   const payload={action,token,mask:item.mask};
   if(action==="area")Object.assign(payload,{rect:Array.from(finalRect).map(Math.round),id:String(nowScreenId),w:mainCanvas.width,h:mainCanvas.height});
   const r=await ipc.invoke("rec:start",payload).catch(()=>({error:"启动失败，请重试"}));
   if(item!==current)return;
   item.waiting=false;
   if(r?.ok){clear();toolsX.close.f();}else msg(r?.error||"请重新选择");
  }
  function audio(){
   for(const [id,bit,label] of [["system",1,"系统声音"],["mic",2,"麦克风"]]){
    const b=$("#"+id);b.hidden=item.mode==="full";b.setAttribute("aria-pressed",String(!!(item.mask&bit)));
    b.title=label+((item.mask&bit)?"已开":"已关");b.setAttribute("aria-label",b.title);
    b.onclick=()=>{item.mask^=bit;audio();};
   }
  }
  async function mode(id){
   const seq=++item.seq;item.mode=id;
   root.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===id)));
   $("header span").textContent=id==="full"?"NVIDIA ShadowPlay":"FFmpeg  ·  60 FPS  ·  MP4";
   $(".tools span").textContent=id==="area"?Math.floor(finalRect[2]/2)*2+" × "+Math.floor(finalRect[3]/2)*2:id==="full"?"Alt+F9  ·  含任务栏":"点选窗口开始录制";
   const start=$("#start");start.hidden=id==="window";start.textContent=id==="full"?"开始 / 停止":"开始";
   start.title=id==="full"?"调用 NVIDIA 全屏录制，再按 Alt+F9 停止":"录制框选范围";start.onclick=()=>commit(id);
   const main=$("main");main.hidden=id!=="window";main.replaceChildren();audio();msg("");
   if(id!=="window")return;
   main.textContent="正在获取窗口…";pos();
   const rows=await ipc.invoke("rec:windows").catch(()=>[]);
   if(current!==item||item.seq!==seq)return;
   main.textContent=rows.length?"":"没有可用窗口，请打开目标窗口后重试";
   for(const r of rows){
    const b=document.createElement("button");b.textContent=b.title=r.name;b.onclick=()=>commit("window",r.token);main.append(b);
   }
   pos();
  }
  root.querySelectorAll("nav button").forEach(b=>b.onclick=()=>mode(b.dataset.mode));
  mode("area");
  const n=item.nv=await ipc.invoke("rec:nv").catch(()=>null);
  if(item!==current)return;
  const replay=$("#replay");replay.disabled=false;
  if(!n?.ready||n.seconds!==30){
   replay.textContent="查看设置";replay.onclick=()=>msg("按 Alt+Z 打开 NVIDIA 浮窗，在设置的「视频捕获」中将即时重放时长设为 30 秒");
  }else{
   replay.textContent=n.active?"保存前 30 秒":"开启回录";
   replay.title=n.active?"Alt+F10 直接保存，无需打开截图界面":"开始在后台滚动录制，Alt+Shift+F10 可关闭";
   replay.onclick=()=>commit(n.active?"replay":"enable");
  }
  pos();
 }
 return {open,clear};
})();
