"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const host=path.join(__dirname,"nvidia.exe");
function requireOk(value,message){if(!value)throw Error(message||"无法执行此操作");}
function nvidia(cfg,action){
 const {video:v,shortcuts:k}=cfg.settings;
 const keys={full:["RecordToggle","18,120"],enable:["DVRToggle","18,16,121"],replay:["DVRSave","18,121"]};
 requireOk(Object.hasOwn(keys,action));
 const [key,expected]=keys[action];
 requireOk(k[key]?.join(",")===expected,"NVIDIA 快捷键已更改，请在 Alt+Z 中确认");
 if(action!=="full"){
  requireOk(v.irBufferLength===30,"请先在 Alt+Z → 设置 → 视频捕获中设为 30 秒");
  requireOk(v.irEnabled===(action==="replay"),"即时重放状态已改变，请重新打开录屏菜单");
 }
 return action;
}
function nvConfig(){
 return JSON.parse(fs.readFileSync(path.join(process.env.LOCALAPPDATA,"NVIDIA Corporation","NVIDIA Overlay","ShareSettings.json"),"utf8").replace(/^\uFEFF/,""));
}
function nvStatus(){
 try{const v=nvConfig().settings.video;return {ready:true,active:v.irEnabled===true,seconds:v.irBufferLength};}
 catch{return {ready:false,active:false,seconds:0};}
}
function sendNv(action){
 const a=nvidia(nvConfig(),action);
 return new Promise((resolve,reject)=>cp.execFile(host,["nvidia",a],{windowsHide:true,timeout:3500},err=>{
  if(err)reject(Error("无法调用 NVIDIA，请确认浮窗已开启并松开组合键"));else resolve();
 }));
}
module.exports={nvidia,nvStatus,sendNv};
