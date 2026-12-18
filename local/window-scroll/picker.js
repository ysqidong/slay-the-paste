const snapWindowPicker=(()=>{
 const ipc=require("electron").ipcRenderer;
 let current=null;
 function clear(){
   if(!current)return;
   current.abort.abort();
   current.el.remove();
   current=null;
   ipc.send("snap:discard");
 }
 async function open(){
   if(current){clear();return;}
   if(!canUseSelection()||!snip.desktop)return;
   const el=document.createElement("aside");el.id="es-record-picker";
   el.style.cssText="all:initial;position:fixed;display:block;pointer-events:auto;z-index:125;width:min(370px,calc(100vw - 20px));box-sizing:border-box;";
   const root=el.attachShadow({mode:"open"});
   root.innerHTML='<style>*{box-sizing:border-box}section{background:#24272c;border:1px solid #ffffff26;border-radius:9px;color:#f6f8fc;padding:6px;box-shadow:0 6px 24px #0003;font:13px/1.45 "Segoe UI","Microsoft YaHei UI";user-select:none}header{display:flex;align-items:center;justify-content:space-between;padding:0 4px 4px 8px;font-weight:600;border-bottom:1px solid #ffffff25}button{cursor:pointer;display:block;background:none;border:0;color:inherit;text-align:left;border-radius:5px;font:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:9px 10px;width:100%}header button{width:28px;text-align:center;padding:4px;font-size:16px}button:hover,button:focus-visible{background:#147df4;outline:none}main{padding-top:3px;max-height:min(315px,calc(100vh - 135px));overflow:auto;overscroll-behavior:contain}footer{font-size:12px;color:#b6c4d6;padding:6px 8px 4px}span{display:block;padding:14px 8px;color:#c1cee0}</style><section><header>选择录制窗口<button title="关闭">×</button></header><main><span>正在获取窗口…</span></main><footer>单击窗口名称即可录制整个窗口</footer></section>';
   document.documentElement.append(el);
   const item=current={el,abort:new AbortController()};
   const list=root.querySelector("main");
   const pos=()=>{
     const btn=document.querySelector('#es-dock [data-act="recordWindow"]').getBoundingClientRect();
     const top=btn.bottom+12+el.offsetHeight<innerHeight?btn.bottom+12:btn.top-12-el.offsetHeight;
     el.style.left=Math.max(8,Math.min(btn.right-el.offsetWidth,innerWidth-el.offsetWidth-8))+"px";
     el.style.top=Math.max(8,top)+"px";
   };
   pos();
   for(const key of ['pointerdown','pointermove','pointerup','mousemove','mousedown','mouseup','wheel','click','dblclick','keydown'])el.addEventListener(key,e=>e.stopPropagation());
   root.querySelector("header button").onclick=clear;
   window.addEventListener("pointerdown",e=>{if(e.target!==el)clear();},{capture:true,signal:item.abort.signal});
   window.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();clear();}},{capture:true,signal:item.abort.signal});
   const rows=await ipc.invoke("snap:windows").catch(()=>[]);
   if(item!==current)return;
   if(!rows.length){list.firstChild.textContent="无可录制窗口，请打开目标窗口或结束当前录制";return;}
   list.replaceChildren();
   for(const entry of rows){
     const b=document.createElement("button");
     b.textContent=b.title=entry.name;
     b.onclick=async()=>{
       if(item.waiting)return;
       item.waiting=true;b.textContent="正在连接窗口…";
       const ok=await ipc.invoke("snap:choose",entry.token).catch(()=>false);
       if(item!==current)return;
       clear();
       if(ok)toolsX.close.f();
       else snipRecall.notice("窗口不可用，请重新选择");
     };
     list.append(b);
   }
   pos();
 }
 return {open,clear};
})();
