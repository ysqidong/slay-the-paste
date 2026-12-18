const snipRecall = (() => {
  const invoke=(...args)=>require("electron").ipcRenderer.invoke("ipc","snip_history",args);
  const eat=e=>{e.preventDefault();e.stopImmediatePropagation();};
  let session=null,ready=false,pending=0;
  function leave(){
    session?.root.remove();
    session=null;
    pending=0;
  }
  function notice(text){
    const n=document.createElement("div");
    n.style.cssText="position:fixed;left:50%;top:24px;transform:translateX(-50%);border-radius:6px;padding:9px 15px;background:#21262bf5;color:white;font:13px Microsoft YaHei UI;pointer-events:none;z-index:2147483647";
    n.textContent=text;
    document.documentElement.append(n);
    setTimeout(()=>n.remove(),1500);
  }
  function open(){
    if(!document.getElementById("es-recall-css")){
      const style=document.createElement("style");
      style.id="es-recall-css";
      style.textContent=RECALL_CSS;
      document.head.append(style);
    }
    const root=document.createElement("section");
    root.id="es-recall";
    root.setAttribute("aria-label","截图历史");
    root.innerHTML='<div class="info"></div><div class="picture"></div><div class="tools"></div>';
    document.documentElement.append(root);
    const s={root,info:root.children[0],picture:root.children[1],tools:root.children[2],
      list:null,at:0,canvas:null,frame:-1,loading:false,deleting:false,ask:""};
    s.info.textContent="截图历史";
    root.addEventListener("mousedown",e=>e.preventDefault());
    for(const name of ["pointerdown","mousedown","pointerup","mouseup","mousemove","pointermove","wheel","click","dblclick"])
      root.addEventListener(name,e=>e.stopPropagation());
    s.picture.ondblclick=()=>confirm(s);
    return s;
  }
  function confirm(s){
    if(session===s && s.frame===s.at && s.canvas && !s.ask && !s.deleting)confirmSnip();
  }
  function bar(s){
    const {tools,root,at,list}=s;
    tools.replaceChildren();
    const label=(text,cls="status")=>{
      const n=document.createElement("span");n.className=cls;n.textContent=text;tools.append(n);
    };
    const button=(action,text,fn,disabled=false)=>{
      const n=document.createElement("button");
      n.dataset.action=action;n.type="button";n.disabled=disabled;n.textContent=text;n.onclick=fn;tools.append(n);
    };
    if(s.ask){
      label(s.ask==="clear"?"清空全部 "+list.length+" 张历史？已另存的文件会保留。":"删除这张历史截图？");
      button("cancel","取消",()=>{s.ask="";bar(s);});
      button("yes","确认删除",()=>remove(s));
      return;
    }
    const ok=!!s.canvas && s.at===s.frame;
    root.dataset.count=String(list.length);
    root.dataset.index=ok?String(at+1):"";
    button("older","‹  较早  ,",()=>turn(1),at>=list.length-1);
    label((at+1)+" / "+list.length);
    button("newer",at?"较新  .  ›":"返回现场  .  ›",()=>turn(-1));
    label("","divider");
    button("remove","删除",()=>{s.ask="remove";bar(s);},s.loading);
    button("clear","清空",()=>{s.ask="clear";bar(s);},s.loading);
    label("","divider");
    button("back","退出回放  Esc",leave);
    button("confirm",snip.mode==="save"?"复制并保存  ↵":"复制  ↵",()=>confirm(s),!ok);
  }
  async function remove(s){
    if(s.deleting || !s.ask || s.loading || s!==session)return;
    s.deleting=true;
    try{
      s.list=await invoke(s.ask,s.list[s.at]);
      if(s!==session)return;
      if(!s.list.length){leave();return;}
      s.at=Math.min(s.at,s.list.length-1);s.frame=-1;
      s.canvas=null;s.picture.replaceChildren();s.ask="";
      refresh(s);
    }catch{
      if(s===session){leave();notice("删除失败，请重新打开历史查看");}
    }finally{s.deleting=false;}
  }
  // Only decode the requested entry. Skip superseded frames on rapid key presses.
  async function refresh(s){
    if(s.loading)return;
    s.loading=true;
    try{
      if(!s.list)s.list=await invoke("list");
      if(s!==session)return;
      if(!s.list.length){leave();notice("还没有已复制的截图");return;}
      s.at=Math.min(s.at,s.list.length-1);
      while(s===session && s.frame!==s.at){
        const at=s.at,id=s.list[at];
        bar(s);
        let image;
        try{
          const bytes=await invoke("read",id);
          if(s!==session || at!==s.at)continue;
          image=await createImageBitmap(new Blob([bytes]));
          if(s!==session || at!==s.at)continue;
          const canvas=document.createElement("canvas");
          canvas.width=image.width;canvas.height=image.height;
          const scale=Math.min(1/devicePixelRatio,(innerWidth-42)/image.width,(innerHeight-160)/image.height);
          canvas.style.width=(scale*image.width)+"px";canvas.style.height=(scale*image.height)+"px";
          canvas.getContext("2d").drawImage(image,0,0);
          const when=new Date(Number(id.slice(0,13))).toLocaleString("zh-CN",{hour12:false});
          s.info.textContent=when+"     ·     "+image.width+" × "+image.height;
          s.picture.replaceChildren(canvas);s.canvas=canvas;s.frame=at;
        }catch{
          if(s!==session || s.at!==at)continue;
          s.info.textContent="这张截图无法读取，可切换或删除";s.canvas=null;s.picture.replaceChildren();break;
        }finally{image?.close();}
      }
    }catch{
      if(s===session){leave();notice("暂时无法读取截图历史");}
    }finally{
      s.loading=false;
      if(s===session)bar(s);
    }
  }
  function turn(delta){
    if(session?.deleting || session?.ask)return;
    if(!session)session=open();
    else{
      const at=session.at+delta;
      if(at<0){leave();return;}
      session.at=Math.min(at,(session.list?.length||100)-1);
      if(session.list)bar(session);
    }
    refresh(session);
  }
  function right(e){
    if(e.button!==2 && e.type!=="contextmenu")return;
    if(longRunning || (ready && !snip.mode))return;
    eat(e);
    if(quickPreview.cancelled || snip.busy || (e.type!=="mousedown" && e.type!=="pointerdown"))return;
    leave();toolsX.close.f();
  }
  for(const name of ["pointerdown","mousedown","mouseup","auxclick","contextmenu"])
    window.addEventListener(name,right,true);
  window.addEventListener("keydown",e=>{
    const simple=!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.isComposing;
    const older=[",","，"].includes(e.key)||e.code==="Comma";
    const newer=[".","。"].includes(e.key)||e.code==="Period";
    if(session){
      eat(e);
      const s=session;
      if(e.key==="Escape"){
        if(s.ask){s.ask="";bar(s);}else leave();
      }else if(simple && (older||newer))turn(older?1:-1);
      else if(simple && e.key==="Enter" && !e.repeat)confirm(s);
      return;
    }
    if(!simple || !(older||newer) || quickPreview.cancelled || longRunning || snip.busy ||
       e.target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) ||
       fabricCanvas?.getActiveObject()?.isEditing || drawingShape || selecting || moving || snip.start ||
       colorPopoverOpen || fontPanelOpen || (ready && !snip.mode))return;
    eat(e);
    if(!ready){pending=older?1:-1;return;}
    turn(older?1:-1);
  },true);
  window.addEventListener("keyup",e=>{if(session&&e.key!=="Shift")eat(e);},true);
  return {
    start(){ready=true;if(pending && snip.mode && !quickPreview.cancelled)turn(pending);pending=0;},
    get canvas(){return session?.canvas||null;},
    get active(){return !!session;}
  };
})();
async function copySnipBlob(blob){
  if(!snip.mode || snipRecall.active)return writeImage(blob);
  const buffer=await blob.arrayBuffer();
  if(quickPreview.cancelled)return;
  renderSend(store.get("保存.复制为文件")?"copy_image_file":"copy_image",[buffer,blob.type,"snip"]);
}
