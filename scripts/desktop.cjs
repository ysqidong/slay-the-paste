"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
module.exports=({code,local,main,assets,clip,work,copy})=>{
 const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b);};
 const span=(s,a,b,text)=>{
  const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>0&&j>i,a);
  return s.slice(0,i)+text+"\n"+s.slice(j);
 };
 const file=path.join(assets,clip);
 let c=fs.readFileSync(file,"utf8");
 const nv=path.join(main,"nvidia");
 copy(path.join(work,"nvidia/nvidia.exe"),path.join(nv,"nvidia.exe"));
 for(const name of ["engine.cjs","install.cjs"])copy(path.join(local,"recording",name),path.join(nv,name));
 const picker=fs.readFileSync(path.join(local,"recording/picker.js"),"utf8");
 c=span(c,"function initRecord() {","let longBusy = false;",picker+"\nfunction initRecord(){return snapWindowPicker.open();}");
 c=once(c,"async function closeWin() {","async function closeWin() {\n  snapWindowPicker.clear();");
 c=once(c,'  add("record","录制选区",()=>toolsX.record.f());',
  '  if(store.get("slay.nvidia")!==false)add("record","NVIDIA 全屏录制与即时回放",()=>toolsX.record.f());');
 c=once(c,'if(ev.target?.id==="es-vision-panel" || ev.target?.closest?.(','if(ev.target?.id==="es-record-picker" || ev.target?.id==="es-vision-panel" || ev.target?.closest?.(');
 fs.writeFileSync(file,c);
 code=span(code,'mainOn("clip_recordx",','function showPhoto(','');
 code=span(code,"let _recorder;",'mainOn("reloadMainFromSetting"',
  'require("./nvidia/install.cjs").install(electron,()=>clipWindow,()=>longCompactActive);');
 code=span(code,"let settingWindow = null;","async function createHelpWindow()",
  "function createSettingWindow(){stpKey.preferences();}");
 code=once(code,"  return {save};",[
  '  return {save,count:()=>queue(async()=>(await list()).length),',
  '    clear:()=>queue(async()=>{for(const entry of await list())await fs.unlink(filename(entry));})};'
 ].join("\n"));
 code=once(code,"  function save(buffer) {\n    return queue(async()=>{",
  '  function save(buffer) {\n    if(store.get("slay.history")===false)return;\n    return queue(async()=>{');
 copy(path.join(local,"key"),path.join(main,"key"));
 code=once(code,'require("./snip-vision.cjs").install(electron,()=>clipWindow);',[
  'function stpCapture(kind){',
  '  if(!stpKey.intercept(store.get("全局工具快捷键."+kind)))sendCaptureEvent(void 0,kind);',
  '}',
  'const stpKey=require("./key/index.cjs").install(electron,{store,capture:stpCapture,refresh:setTray,history:()=>snipArchive,',
  ' video:require("./nvidia/engine.cjs").nvStatus,',
  ' reload:()=>{if(clipWindow&&!clipWindow.isDestroyed()&&!clipWindow.isVisible()){clipWindowLoaded=false;clipWindow.reload();}}',
  '});',
  'require("./snip-vision.cjs").install(electron,()=>clipWindow,{getKey:stpKey.read,configure:stpKey.open});'
 ].join("\n"));
 code=once(code,'require("./mono-tray/index.cjs")(electron,store,sendCaptureEvent,createSettingWindow)',
  'require("./mono-tray/index.cjs")(electron,store,sendCaptureEvent,createSettingWindow,()=>stpKey.open())');
 code=once(code,'      sendCaptureEvent(void 0, k);','      stpCapture(k);');
 code=once(code,'      工具快捷键[k] = "";\n      store.set("全局工具快捷键", 工具快捷键);','      // Keep the binding so it can be retried after a conflict.');
 return code;
};
