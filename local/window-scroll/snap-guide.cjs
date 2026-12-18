const {ipcRenderer}=require("electron");
window.addEventListener("DOMContentLoaded",()=>{
 const body=document.body;
 document.documentElement.style.cssText="background:transparent;overflow:hidden";
 body.style.cssText="margin:0;position:fixed;inset:0;cursor:crosshair;user-select:none;background:rgba(7,13,30,.012);box-shadow:inset 0 0 0 1px #fff,inset 0 0 0 3px #147df4,inset 0 0 0 4px #001a4636;";
 const info=document.createElement("div");
 info.textContent="单击自动向下滚动 · 滚轮手动";
 info.style.cssText="position:absolute;top:9px;left:50%;transform:translateX(-50%);pointer-events:none;color:white;background:#1f252dec;border-radius:6px;white-space:nowrap;font:12px 'Microsoft YaHei UI';padding:6px 11px;";
 if(innerWidth>=225&&innerHeight>=95)body.append(info);
 let activated=false;
 function engage(ev,mode){
   ev.preventDefault();
   if(activated)return;
   activated=true;
   info.remove();body.style.background="transparent";
   ipcRenderer.send("snap:anchor",ev.clientX/innerWidth,ev.clientY/innerHeight,mode);
 }
 window.addEventListener("mouseup",ev=>{if(ev.button===0)engage(ev,"auto");});
 window.addEventListener("wheel",ev=>engage(ev,"manual"),{passive:false});
 window.addEventListener("contextmenu",ev=>ev.preventDefault());
 ipcRenderer.on("snap:mode",(_,mode)=>{if(mode==="auto")body.style.boxShadow="inset 0 0 0 1px white,inset 0 0 0 3px #147df4,inset 0 0 0 4px #03224355";});
});
