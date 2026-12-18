'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('vision',{
  listen(handler){ipcRenderer.on("es-vision:state",(_,state)=>handler(state));},
  act(action){return ipcRenderer.invoke("es-vision:action",action);}
});
