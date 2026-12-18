"use strict";
const {contextBridge,ipcRenderer}=require("electron");
const key="stp:deepseek-key";
contextBridge.exposeInMainWorld("keySettings",{
 status:()=>ipcRenderer.invoke(key,"status"),
 save:value=>ipcRenderer.invoke(key,"save",value),
 clear:()=>ipcRenderer.invoke(key,"clear")
});
