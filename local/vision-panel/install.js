function install(electron,capture,options={}){
 const {ipcMain}=electron;
 let current=null;
 function trusted(ev){
   const win=capture();
   return win&&!win.isDestroyed()&&ev.sender===win.webContents&&ev.senderFrame===ev.sender.mainFrame;
 }
 function clear(){
   const s=current;if(!s)return;
   current=null;
   s.wc.removeListener('destroyed',clear);
   s.wc.removeListener('did-start-navigation',clear);
   s.wc.removeListener('render-process-gone',clear);
   clearTimeout(s.timer);s.active?.abort();s.active=null;
   s.cache.clear();s.text='';s.image=null;
 }
 function paint(s){
   clearTimeout(s.timer);s.timer=null;
   if(current!==s||s.wc.isDestroyed())return;
   const {id,mode,text,phase,error}=s;
   s.wc.send("es-vision:state",{id,mode,text,phase,error});
 }
 async function run(s,mode){
   if(current!==s || !(mode in tasks) || !s.image)return;
   if(s.active && mode===s.mode)return;
   s.active?.abort();s.active=null;
   s.mode=mode;s.error="";s.text=s.cache.get(mode)||"";
   if(s.text){s.phase="ready";paint(s);return;}
   const ctrl=new AbortController();
   s.active=ctrl;s.phase="waiting";paint(s);
   try{
     const result=await ask(mode,s.image,{...options.api,...(options.getKey?{key:options.getKey()}:{}),signal:ctrl.signal,change:value=>{
       if(current!==s||s.active!==ctrl||ctrl.signal.aborted)return;
       s.text=value;s.phase="streaming";
       if(!s.timer)s.timer=setTimeout(()=>paint(s),65);
     }});
     if(current!==s||s.active!==ctrl||ctrl.signal.aborted)return;
     s.text=result;s.cache.set(mode,result);s.phase="ready";
   }catch(err){
     if(current!==s||s.active!==ctrl)return;
     s.phase="error";s.error=describe(err);
     if(err.visionCode==="key"||err.visionCode===401){
       s.error=err.visionCode==="key"?"请在托盘菜单设置 DeepSeek API 密钥，保存后点击重试。":"密钥无效，请在托盘菜单更新 DeepSeek API 密钥后重试。";
       if(options.configure)options.configure(capture());
     }
   }finally{if(s.active===ctrl){s.active=null;paint(s);}}
 }
 ipcMain.handle("es-vision:open",(ev,mode,bytes,id)=>{
   if(!trusted(ev)||!["ocr","zh"].includes(mode)||!(bytes instanceof ArrayBuffer)||!Number.isSafeInteger(id))return false;
   const image=Buffer.from(bytes);
   try{validate(mode,image);}catch{return false;}
   if(current && current.wc===ev.sender && current.image.equals(image)){
     current.id=id;
     if(current.active && current.mode===mode){paint(current);return true;}
   }else{
     clear();
     const wc=ev.sender;
     current={wc,id,image,active:null,cache:new Map(),timer:null};
     for(const name of ['destroyed','did-start-navigation','render-process-gone'])wc.once(name,clear);
   }
   run(current,mode);
   return true;
 });
 ipcMain.handle("es-vision:action",async(ev,action,id)=>{
   const s=current;
   if(!s||!trusted(ev)||s.wc!==ev.sender||s.id!==id)return false;
   if(action==="dismiss"){clear();}
   else if(action==="cancel"){
     if(s.active){s.active.abort();s.active=null;s.phase="cancelled";paint(s);}
   }else if(action==="copy"){
     if(!s.text)return false;
     try{
       if(typeof electron.clipboard.writeText==="function")await electron.clipboard.writeText(s.text);
       else await electron.clipboard.write([new electron.ClipboardItem({"text/plain":new Blob([s.text],{type:"text/plain"})})]);
     }catch{return false;}
   }else if(action==="retry"){
     if(!s.active && s.phase!=="ready")run(s,s.mode);
   }else if(typeof action==="string"&&Object.hasOwn(tasks,action))run(s,action);
   else return false;
   return true;
 });
}
module.exports={ask,validate,describe,install};
