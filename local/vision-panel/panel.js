const esVisionPanel=(()=>{
 const ipc=require("electron").ipcRenderer;
 let host=null,root,manual=null,folded=false,drag=null,serial=0,id=0,feedback=0,frame=0,events;
 const $=sel=>root.querySelector(sel);
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
 const act=action=>ipc.invoke("es-vision:action",action,id).catch(()=>false);
 function position(){
   if(!host||host.hidden)return;
   const margin=10, gap=13;
   const [x,y,w,h]=finalRect;
   const l=src2screenX(x),t=src2screenY(y),r=src2screenX(x+w),b=src2screenY(y+h);
   const W=innerWidth,H=innerHeight;
   const width=Math.min(folded?232:400,W-2*margin),height=folded?37:Math.min(422,H-2*margin);
   const minW=Math.min(width,314),minH=Math.min(height,215);
   const dock=document.getElementById("es-dock");
   const bar=dock&&!dock.hidden?dock.getBoundingClientRect():null;
   const cap=(px,py,pw,ph)=>[clamp(px,margin,W-margin-pw),clamp(py,margin,H-margin-ph),pw,ph];
   const candidates=[];
   const add=(x,y,w,h)=>{
     if(w<minW||h<minH)return;
     const box=cap(x,y,w,h);
     const [a,c]=box;
     const hit=bar && a+w>bar.left-6&&a<bar.right+6&&c+h>bar.top-6&&c<bar.bottom+6;
     if(!hit){candidates.push(box);return;}
     const above=bar.top-margin-gap,below=H-margin-bar.bottom-gap;
     if(a>=r||a+w<=l){
       if(above>=minH)candidates.push(cap(a,bar.top-gap-Math.min(h,above),w,Math.min(h,above)));
       else if(below>=minH)candidates.push(cap(a,bar.bottom+gap,w,Math.min(h,below)));
     }
   };
   const availRight=Math.min(width,W-margin-r-gap),availLeft=Math.min(width,l-margin-gap);
   add(r+gap,t,availRight,height);
   add(l-gap-availLeft,t,availLeft,height);
   const low=bar&&bar.top>=b?bar.bottom:b,high=bar&&bar.bottom<=t?bar.top:t;
   add(r-width,low+gap,width,Math.min(height,H-low-gap-margin));
   const above=Math.min(height,high-margin-gap);
   add(r-width,high-gap-above,width,above);
   const fallback=cap(W-margin-width,bar&&bar.top<H/2?H-margin-height:margin,width,height);
   const [a,c,pw,ph]=manual?cap(...manual,width,height):candidates[0]||fallback;
   Object.assign(host.style,{left:Math.round(a)+"px",top:Math.round(c)+"px",width:Math.floor(pw)+"px",height:Math.floor(ph)+"px"});
 }
 function sync(){
   if(!host||host.hidden||frame)return;
   frame=requestAnimationFrame(()=>{frame=0;position();});
 }
 function dismiss(){
   if(!id)return;
   act("dismiss");id=0;clearTimeout(feedback);
   if(frame)cancelAnimationFrame(frame);
   frame=0;events.abort();host.remove();host=root=null;manual=drag=null;folded=false;
 }
 function fold(){
   folded=!folded;
   $("article").classList.toggle("folded",folded);
   $("#fold").title=folded?"展开面板":"收起面板";
   $("#fold").setAttribute("aria-label",$("#fold").title);
   position();
 }
 function mount(){
   host=document.createElement("aside");
   host.id="es-vision-panel";
   host.style.cssText="all:initial;position:fixed;display:block;pointer-events:auto;z-index:99;isolation:isolate;box-sizing:border-box;cursor:default";
   root=host.attachShadow({mode:"open"});
   root.innerHTML=__PANEL_HTML__;
   document.documentElement.append(host);
   // A drag starting in the editor must reach its mouseup even if it ends over the panel.
   events=new AbortController();
   const capture={capture:true,signal:events.signal};
   const panel=host;
   window.addEventListener("pointerdown",e=>{
     if(e.button===0&&e.target!==panel)panel.style.pointerEvents="none";
   },capture);
   const release=()=>{panel.style.pointerEvents="auto";};
   window.addEventListener("mouseup",release,capture);
   window.addEventListener("pointercancel",release,capture);
   window.addEventListener("blur",release,capture);
   window.addEventListener("pointermove",e=>{if(!e.buttons&&panel.style.pointerEvents==="none")release();},capture);
   for(const kind of ["mousedown","mousemove","mouseup","click","dblclick","pointerdown","pointerup","pointermove","wheel","auxclick","dragstart"]){
     host.addEventListener(kind,e=>e.stopPropagation());
   }
   host.addEventListener("keydown",e=>{if(e.key!=="Escape"&&e.key!=="Enter")e.stopPropagation();});
   host.addEventListener("keyup",e=>e.stopPropagation());
   const header=$("header");
   header.onpointerdown=e=>{
     if(e.button!==0||e.target.closest('button'))return;
     e.preventDefault();
     const rect=host.getBoundingClientRect();
     drag=[e.clientX-rect.left,e.clientY-rect.top];
     header.setPointerCapture(e.pointerId);
   };
   header.onpointermove=e=>{
     if(!drag||!(e.buttons&1))return;
     manual=[e.clientX-drag[0],e.clientY-drag[1]];position();
   };
   header.onlostpointercapture=header.onpointerup=header.onpointercancel=()=>{drag=null;};
   header.ondblclick=e=>{if(!e.target.closest("button"))fold();};
   for(const b of root.querySelectorAll("button")){
     b.onmousedown=e=>e.preventDefault();
     if(b.dataset.mode)b.onclick=()=>act(b.dataset.mode);
   }
   $("#fold").onclick=fold;
   $("#dismiss").onclick=dismiss;
   $("#action").onclick=()=>act($("#action").dataset.command);
   $("#copy").onclick=async()=>{
     const active=id;
     const ok=await act("copy");
     if(!active||active!==id)return;
     const label=$("#copy span");
     label.textContent=ok?"已复制":"复制失败";
     clearTimeout(feedback);feedback=setTimeout(()=>label.textContent="复制文字",1400);
   };
 }
 function render(state){
   if(!host||!id||state.id!==id)return;
   const {mode,phase,text="",error=""}=state;
   const busy=phase==="waiting"||phase==="streaming";
   const article=$("article");
   article.classList.toggle("busy",busy);article.classList.toggle("failed",!busy&&phase!=="ready");
   for(const b of root.querySelectorAll("[data-mode]")){
     const selected=b.dataset.mode===mode;
     b.setAttribute("aria-pressed",String(selected));
     if(selected)$("#title").textContent=b.textContent;
   }
   const textarea=$("textarea");
   if(textarea.value!==text)textarea.value=text;
   textarea.placeholder=busy?(mode==="ocr"?"正在提取文字…":"正在翻译选区…"):"";
   $("#info").textContent=error;$("#info").hidden=!error;
   $("#progress").textContent=({waiting:"正在连接",streaming:"正在接收",ready:text.length+" 字符",cancelled:"已停止",error:"未完成"})[phase];
   const action=$("#action");
   action.hidden=phase==="ready";action.dataset.command=busy?"cancel":"retry";
   action.textContent=busy?"停止":"重试";
   $("#copy").disabled=!text;
   if(phase==="waiting"||phase==="ready")$("#copy span").textContent="复制文字";
 }
 ipc.on("es-vision:state",(_,state)=>render(state));
 window.addEventListener("resize",sync);
 async function open(mode,bytes){
   id=++serial;
   const active=id;
   if(!host)mount();
   if(folded)fold();
   position();
   render({id,mode,phase:"waiting"});
   const ok=await ipc.invoke("es-vision:open",mode,bytes,id).catch(()=>false);
   if(!ok && id===active){dismiss();snipRecall.notice("无法识别这张图，请缩小选区后重试");}
 }
 return {open,dismiss,sync};
})();
