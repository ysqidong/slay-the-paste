const snapWindowPicker=(()=>{
 const ipc=require("electron").ipcRenderer;
 let current;
 function clear(){
  if(!current)return;
  current.abort.abort();current.el.remove();current=null;
 }
 async function open(){
  if(current){clear();return;}
  if(!canUseDesktop())return;
  const el=document.createElement("aside");el.id="es-record-picker";
  el.style.cssText="all:initial;position:fixed;display:block;pointer-events:auto;z-index:145;width:min(352px,calc(100vw - 20px));box-sizing:border-box;";
  const root=el.attachShadow({mode:"open"}),$=s=>root.querySelector(s);
  root.innerHTML=`<style>
  *{box-sizing:border-box}section{background:#202124;color:white;border:1px solid #ffffff25;padding:14px;border-radius:13px;box-shadow:0 8px 34px #0004;font:14px "Microsoft YaHei UI",sans-serif}
  header{font-weight:600;display:flex;align-items:center;justify-content:space-between;padding:0 6px 8px}button{font:inherit;cursor:pointer;color:inherit;background:none;border:0;border-radius:7px;padding:10px}
  button:hover{background:#fff2}#close{padding:2px 6px;font-size:18px}main{display:flex;flex-direction:column}main button{text-align:left}button:disabled{opacity:.5}small{float:right;opacity:.66}p{margin:7px;font-size:12px;line-height:1.6;color:#ffdfaf}</style>
  <section><header>NVIDIA 录屏<button id="close" aria-label="关闭">×</button></header>
  <main><button id="start"><small>Alt + F9</small>开始 / 停止全屏录制</button><button id="replay" disabled>读取即时重放状态…</button></main><p id="msg" hidden></p></section>`;
  document.documentElement.append(el);
  const item=current={el,abort:new AbortController(),nv:null};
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
  async function commit(action){
   if(item!==current||item.waiting||!canUseDesktop())return;
   item.waiting=true;const payload={action};
   const r=await ipc.invoke("rec:start",payload).catch(()=>({error:"启动失败，请重试"}));
   if(item!==current)return;
   item.waiting=false;
   if(r?.ok){clear();toolsX.close.f();}else msg(r?.error||"请重新选择");
  }
  $("#start").onclick=()=>commit("full");
  pos();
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
