"use strict";
const {contextBridge,ipcRenderer}=require("electron");
const key="stp:deepseek-key";
contextBridge.exposeInMainWorld("preferences",{
 invoke:(op,arg)=>ipcRenderer.invoke("stp:preferences",op,arg),
 onPage:fn=>ipcRenderer.on("stp:settings-section",(_e,p)=>fn(p)),
 onKey:fn=>ipcRenderer.on("stp:binding",(_e,k)=>fn(k))
});
contextBridge.exposeInMainWorld("keySettings",{
 status:()=>ipcRenderer.invoke(key,"status"),
 save:value=>ipcRenderer.invoke(key,"save",value),
 clear:()=>ipcRenderer.invoke(key,"clear")
});
