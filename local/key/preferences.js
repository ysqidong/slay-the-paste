"use strict";
(()=>{
 const $=id=>document.getElementById(id),api=window.preferences;
 let view=null,editing="",tip,serial=0;
 function feedback(s){
  clearTimeout(tip);
  $("feedback").textContent=s;$("feedback").hidden=!s;
  tip=setTimeout(()=>$("feedback").hidden=true,3200);
 }
 function render(){
  if(!view)return;
  for(const k of ["login","recording","history"])$(k).checked=!!view[k];
  for(const k of ["copy","save"]){
   const b=view.bindings[k];
   $(k+"Key").textContent=b.key?b.key.replaceAll("+"," + "):"设置快捷键";
   $(k+"State").textContent=!b.active?"未启用，请选择可用的快捷键。":k==="copy"?"确认后复制到剪贴板。":"同时复制并保存为 PNG。";
  }
  $("path").textContent=$("path").title=view.folder;
  $("count").textContent="已保存 "+view.count+" 张";
  $("clearHistory").disabled=!view.count;
  const n=view.video;
  $("nvStatus").textContent=!n.ready?"未检测到 NVIDIA 配置":n.active?"即时重放已开启":"即时重放已关闭";
  $("nvHelp").textContent=n.ready?"当前回录时长 "+(Number(n.seconds)||0)+" 秒。录制状态以浮窗为准。":"请安装 NVIDIA App 并启用浮窗。";
 }
 async function request(op,arg){
  const seq=++serial;
  try{
   const data=await api.invoke(op,arg);
   if(seq!==serial||!data)return;
   if(data.bindings)view=data;
   render();
   if(data.error)feedback(data.error);
   else if(op==="shortcut")feedback("快捷键已更新");
  }catch{render();feedback("设置未能保存，请重试。");}
 }
 function cancel(){
  if(!editing)return;
  $(editing+"Key").classList.remove("listening");
  editing="";api.invoke("editing",false);render();
 }
 function record(k){
  cancel();editing=k;api.invoke("editing",true);
  $(k+"Key").classList.add("listening");$(k+"Key").textContent="请按组合键";
 }
 function apply(key){
  if(!editing)return;
  const kind=editing;cancel();request("shortcut",{kind,key});
 }
 window.addEventListener("keydown",e=>{
  if(!editing)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.key==="Escape")return cancel();
  if(e.repeat||["Control","Alt","Shift","Meta"].includes(e.key))return;
  const base=e.code.replace(/^(Key|Digit)/,"");
  if(e.metaKey||!/^([A-Z0-9]|F[1-9]|F1[0-2])$/.test(base)||(!e.ctrlKey&&!e.altKey&&!(base.startsWith("F")&&base.length>1&&!e.shiftKey))){
   feedback("请按 Ctrl 或 Alt 加字母、数字，或 F1 至 F12。");return;
  }
  apply([e.ctrlKey&&"Ctrl",e.altKey&&"Alt",e.shiftKey&&"Shift",base].filter(Boolean).join("+"));
 },true);
 window.addEventListener("blur",cancel);
 window.addEventListener("pointerdown",ev=>{if(editing&&ev.target!==$(editing+"Key"))cancel();},true);
 function page(id){
  cancel();feedback("");
  for(const section of document.querySelectorAll("section"))section.hidden=section.id!==id;
  for(const tab of document.querySelectorAll("[data-page]"))tab.setAttribute("aria-current",String(tab.dataset.page===id));
  document.querySelector("main").scrollTop=0;
  if(id!=="api")$("key").value="";
  else{update("status");$("key").focus();}
  request("read");
 }
 for(const b of document.querySelectorAll("[data-page]"))b.onclick=()=>page(b.dataset.page);
 for(const id of ["login","recording","history"])$(id).onchange=()=>request(id,$(id).checked);
 for(const id of ["folder","resetFolder","openFolder","clearHistory"])$(id).onclick=()=>request(id);
 $("refresh").onclick=()=>request("read");
 for(const k of ["copy","save"])$(k+"Key").onclick=()=>record(k);
 api.onPage(page);
 api.onKey(apply);
 api.invoke("section").then(page);
})();
