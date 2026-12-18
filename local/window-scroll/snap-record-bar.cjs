const {ipcRenderer}=require('electron');
window.addEventListener("DOMContentLoaded",()=>{
 document.body.style.cssText="margin:0;display:flex;align-items:center;justify-content:space-between;height:42px;padding:0 8px 0 14px;background:#24272c;border-radius:8px;border:1px solid #ffffff40;color:white;font:13px 'Segoe UI','Microsoft YaHei UI';-webkit-app-region:drag;user-select:none";
 document.body.innerHTML='<span style="display:flex;align-items:center;gap:8px"><i style="width:8px;height:8px;border-radius:50%;background:#ff575e"></i>窗口录制</span><span id="timer" style="font-variant-numeric:tabular-nums">准备中</span><button disabled style="-webkit-app-region:no-drag;cursor:pointer;padding:5px 11px;border:none;border-radius:5px;color:white;background:#d33d48">结束</button>';
 const button=document.querySelector("button");
 let ending=false;
 ipcRenderer.on("ipc",(_,key,[time])=>{
   if(key!=="recordTime")return;
   document.getElementById("timer").textContent=String(time);button.disabled=ending;
 });
 button.onclick=()=>{ending=true;button.disabled=true;ipcRenderer.send("snap:end-record");};
});
