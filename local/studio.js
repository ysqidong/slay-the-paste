// Inserted by ui-build.cjs after the native editor has finished initialising.
var esStudio = (() => {
  const style=document.createElement("style");
  style.textContent=/* STUDIO_STYLES */;
  document.head.append(style);
  const make=(tag,parent,cls="")=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    parent.append(n);
    return n;
  };
  function surface(id,tag="div"){
    const n=make(tag,document.body);
    n.id="es-"+id; n.hidden=true;
    return n;
  }
  const dock=surface("dock"), panel=surface("panel"), lens=surface("lens");
  const hint=surface("hint"), back=surface("back","button");
  dock.setAttribute("role","toolbar");
  dock.setAttribute("aria-label","截图标注");
  panel.setAttribute("role","group");
  panel.setAttribute("aria-label","标注样式");
  const glass=make("div",lens,"es-glass"), pix=make("canvas",glass);
  pix.width=15;pix.height=11;
  const ctx=pix.getContext("2d",{alpha:false});
  const info=make("div",lens,"es-info"), swatch=make("i",info), hex=make("b",info);
  make("kbd",info).textContent="C";
  const point=make("div",lens,"es-point");
  const glyphs={
    grab:'<path stroke-width="2.8" d="M8 4h.1 M16 4h.1 M8 12h.1 M16 12h.1 M8 20h.1 M16 20h.1"/>',
    rect:'<rect x="3" y="5" width="18" height="14" rx="1.3"/>',
    circle:'<ellipse cx="12" cy="12" rx="9" ry="8"/>',
    arrow:'<path d="M3.5 20.5 19.5 4.5 M9.5 4.5h10v10" stroke-width="2.25"/>',
    pen:'<path d="m4 15 12.3-12.2q.9-.9 1.9 0l3 3q.9.9 0 1.9L9 20l-6 1zM14 5l5 5M4 15l5 5"/>',
    text:'<path d="M4 8V4h16v4M12 4v16m-4 0h8" stroke-width="2.1"/>',
    pixelate:'<path stroke="none" fill="currentColor" d="M2 2h6v6H2zm7 7h6v6H9zm7 7h6v6h-6zM16 2h6v6h-6zM2 16h6v6H2z"/><path fill="currentColor" opacity=".45" stroke="none" d="M9 2h6v6H9zM2 9h6v6H2zm14 0h6v6h-6zM9 16h6v6H9z"/>',
    number:'<circle cx="12" cy="12" r="9.1"/><path d="m9.5 9 3-2v10"/>',
    eraser:'<path d="m3 13 10-10a1.6 1.6 0 0 1 2.4 0l5.6 5.6a1.6 1.6 0 0 1 0 2.4L12 20H8l-5-5q-1-1 0-2ZM7 9l8 8M12 20h9"/>',
    undo:'<path d="m8 5-5 5 5 5M3 10h10a8 8 0 0 1 8 8v1"/>',
    redo:'<path d="m16 5 5 5-5 5m5-5H11a8 8 0 0 0-8 8v1"/>',
    ocr:'<path d="M3 8V4h5M16 4h5v4m0 8v4h-5M8 20H3v-4M8 16l4-9 4 9m-6.6-3H15"/>',
    long:'<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M12 6v11m-3.5-3.5 3.5 3.5 3.5-3.5"/>',
    ding:'<path d="M14 3l7 7m-8-6-5 5-4 1 10 10 1-4 5-5M9 15l-6 6"/>',
    save:'<path d="M12 3v12M7 10l5 5 5-5M3 15v4.5q0 1 1 1h16q1 0 1-1V15"/>',
    close:'<path d="M5 5l14 14M5 19 19 5" stroke-width="2"/>',
    ok:'<path d="m3.8 12 5.3 5.5L20.2 6.7"/>',
    more:'<path stroke-width="3.25" d="M4 12h.05 M12 12h.05 M20 12h.05"/>',
    move:'<path d="M12 2v20M2 12h20m-3-3 3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3"/>'
  };
  const modes={
    rect:["shape","rect"],circle:["shape","circle"],arrow:["shape","arrow"],
    pen:["draw","free"],text:["shape","text"],pixelate:["filter","pixelate"],
    number:["shape","number"], eraser:["draw","eraser"],move:["select","draw"]
  };
  const clamp=(n,min,max)=>Math.min(Math.max(n,min),Math.max(min,max));
  function at(el,x,y){el.style.transform="translate3d("+Math.round(x)+"px,"+Math.round(y)+"px,0)";}
  const split=root=>make("span",root,"es-split");
  let frame, running=false, advanced=false, manual=null, dragging=null, overTimer, lastInk="";
  const grips=[], buttons={};
  const compact=()=>running&&!advanced;
  const prefs=store.get("图像编辑.形状属性")||{};
  function hideHint(){clearTimeout(overTimer);hint.hidden=true;}
  function button(root,title,action,icon){
    const b=make("button",root);
    b.setAttribute("aria-label",title);b.type="button";
    if(icon) b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+glyphs[icon]+'</svg>';
    b.addEventListener("pointerenter",()=>{
      hideHint();
      overTimer=setTimeout(()=>{
        if(!b.isConnected||!b.getClientRects().length)return;
        hint.textContent=b.getAttribute("aria-label");
        hint.hidden=false;
        const r=b.getBoundingClientRect();
        at(hint,clamp(r.left+r.width/2-hint.offsetWidth/2,4,innerWidth-hint.offsetWidth-4),r.top>38?r.top-hint.offsetHeight-9:r.bottom+9);
      },360);
    });
    b.addEventListener("pointerleave",hideHint);
    b.addEventListener("mousedown",e=>e.preventDefault());
    b.addEventListener("click",e=>{e.stopPropagation();hideHint();b.blur();action();});
    return b;
  }
  function add(id,title,action) {
    const b=button(dock,title,action||(()=>choose(id)),id);
    b.dataset.act=id;
    buttons[id]=b;
  }
  function setAdvanced(on){
    advanced=on;
    document.body.classList.toggle("es-compact",!on);
    closeColorPopover(); closeFontPanel(); showSideBar(false);
    if(on) {followBar({x:src2screenX(finalRect[0]+finalRect[2]),y:src2screenY(finalRect[1]+finalRect[3])});refreshPropertyPanel();}
    sync();refresh();
  }
  back.textContent="返回精简工具栏";
  back.onclick=()=>{back.blur();setAdvanced(false);};
  add("grab","拖动工具栏",()=>{});
  add("rect","矩形");add("circle","圆形");add("arrow","箭头");add("pen","画笔");
  add("text","文字");add("pixelate","马赛克");add("number","序号");add("eraser","橡皮擦");
  split(dock);add("undo","撤销  Ctrl+Z",()=>{undo(true);refresh();});
  add("redo","重做  Ctrl+Y",()=>{undo(false);refresh();});
  split(dock);
  add("ocr","文字识别",()=>toolsX.ocr.f());
  add("long","长截图",()=>toolsX.long.f());
  add("ding","贴图",()=>toolsX.ding.f());
  add("save","复制并保存到图片",()=>toolsX.save.f());
  add("more","完整工具栏与更多设置",()=>setAdvanced(true));
  split(dock);add("close","取消  Esc",()=>toolsX.close.f());add("ok","复制  Enter",()=>confirmSnip());
  buttons.grab.onpointerdown=e=>{
    if(e.button!==0)return;
    const r=dock.getBoundingClientRect();
    dragging=[e.clientX-r.left,e.clientY-r.top];
    buttons.grab.setPointerCapture(e.pointerId);hideHint();
  };
  buttons.grab.onpointermove=e=>{
    if(!dragging)return;
    manual=[e.clientX-dragging[0],e.clientY-dragging[1]];align();
  };
  buttons.grab.onlostpointercapture=()=>{dragging=null;};
  buttons.grab.ondblclick=()=>{manual=null;align();};
  function current(){
    if(!drawingMode)return "";
    if(shape)return shape;
    if(willFilter)return willFilter;
    if(fabricCanvas.isDrawingMode)return mode==="free"?"pen":mode;
    return "move";
  }
  function choose(id) {
    if(current()===id) setEditType("select","rect");
    else setEditType(...modes[id]);
    sync();refresh();
  }
  function defaults(){
    // In-memory starting styles. Explicit choices in eSearch take priority.
    for (const kind of ["rect","circle","arrow","number","text","free"]) {
      const st=shapePro[kind]??(shapePro[kind]={}), pref=prefs[kind]||{};
      if(pref.sc==null)st.sc="#ff454c";
      if(pref.sw==null)st.sw=kind==="text"?1:3;
      if(pref.fc==null)st.fc=kind==="text"?"#ff454c":kind==="number"?"#ffffff":"#00000000";
    }
  }
  const inks=[["#ff454c","红"],["#ff952e","橙"],["#ffcd24","黄"],["#26bb78","绿"],["#0084ef","蓝"],["#985adf","紫"],["#181b22","黑"],["#ffffff","白"]];
  function refresh(){
    if(!compact()||dock.hidden)return;
    const id=current();
    for(const key of Object.keys(modes)){
      buttons[key]?.setAttribute("aria-pressed",String(id===key));
    }
    buttons.undo.disabled=undoStack.index<=0;
    buttons.redo.disabled=undoStack.index>=undoStack.history.length-1;
    const kind=modes[id]?.[1];
    panel.replaceChildren();panel.hidden=true;
    if(!kind||id==="move")return;
    const mosaic=id==="pixelate", text=id==="text", erase=id==="eraser", brush=id==="pen"||erase;
    const obj=fabricCanvas.getActiveObject();
    const canEdit=obj&&(getObjectKind(obj)===kind || (mosaic && getObjectKind(obj)==="filter") || (id==="pen" && getObjectKind(obj)==="path"));
    const source=mosaic?filtetMap.pixelate.value:getShapePro(kind);
    const key=text?"fontSize":mosaic?"value":"sw";
    const target=text?"fontSize":"strokeWidth";
    const curr=canEdit&&!mosaic?obj[target]??source[key]:source[key];
    const prop=text?"fc":"sc";
    const ink=canEdit&&!mosaic?obj[text?"fill":"stroke"]??source[prop]:source[prop];
    const commit=(name,value)=>{
      if(brush)setFreePro(name,value);
      else setShapeDefault(kind,name,value);
      if(mosaic)source.value=value;
      if(canEdit){
        if(mosaic) applyFilter(Object.keys(filtetMap).indexOf(kind),filtetMap.pixelate.fun(value));
        else {
          obj.set(({sc:"stroke",fc:"fill",sw:"strokeWidth",fontSize:"fontSize"})[name],value);
          obj.setCoords();fabricCanvas.requestRenderAll();
        }
        schedulePropertyHistory();
      }
      refresh();
    };
    if(mosaic)make("span",panel,"es-name").textContent="马赛克";
    if(text)make("span",panel,"es-name").textContent="字号";
    const sizes=mosaic?[6,10,16,24,36]:text?[18,24,32,40,56]:erase?[6,12,24,36]:[1,3,5,8];
    sizes.forEach((v,i)=>{
      const b=button(panel,(text?"字号":mosaic?"块大小":"粗细")+" "+v+" px",()=>commit(key,v));
      b.dataset.value=v;
      if(text)b.textContent=v;
      else{
        const d=make("span",b,mosaic?"es-dot es-square":"es-dot");
        d.style.width=d.style.height=(5+i*3)+"px";
      }
      b.setAttribute("aria-pressed",String(v===Number(curr)));
    });
    if(!mosaic&&!erase){
      split(panel);
      for(const [color,name]of inks) {
        const b=button(panel,name+"色",()=>commit(prop,color));
        b.dataset.ink=color;
        b.setAttribute("aria-pressed",String(String(ink).toLowerCase()===color));
        make("span",b,"es-swatch").style.background=color;
      }
    }
    panel.hidden=false;align();
  }
  function rect(){
    const [x,y,w,h]=snip.target||finalRect;
    return [src2screenX(x),src2screenY(y),src2screenX(x+w),src2screenY(y+h)];
  }
  function dimensions(){
    if(!running||!isRect||longRunning)return;
    const visible=!!(snip.target||snip.picked||selecting||moving);
    const wh=whEl.el;
    wh.style.visibility=visible?"":"hidden";
    if(!visible)return;
    const [x,y,right,bottom]=rect();
    if(snip.target){
      whW.el.value=snip.target[2]; whH.el.value=snip.target[3];
      checkWhBarWidth();
    }
    const width=(String((snip.target||finalRect)[2]).length+String((snip.target||finalRect)[3]).length)*8+39;
    const top=y>=31?y-30:y+9;
    at(wh,clamp(x+(x<6?9:0),5,innerWidth-width-5),clamp(top,5,innerHeight-27));
    wh.style.pointerEvents=snip.picked&&!drawingMode&&!selecting&&!moving?"auto":"none";
  }
  function align(){
    if(!compact()||dock.hidden)return;
    const [x,y,r,b]=rect(), w=dock.offsetWidth,h=dock.offsetHeight, pad=6;
    let left=r-w, top=b+pad;
    if(top+h>innerHeight-2){
      top=y>h+pad+3?y-h-pad:b-h-10;
      if(top<y && left<x+124) top=b-h-10;
    }
    if(manual)[left,top]=manual;
    left=clamp(left,pad,innerWidth-w-pad);
    top=clamp(top,3,innerHeight-h-3);
    at(dock,left,top);
    if(panel.hidden)return;
    const active=buttons[current()];
    const pw=panel.offsetWidth,ph=panel.offsetHeight;
    const sx=left+(active?.offsetLeft||0);
    const upper=(top+h+ph+10>innerHeight)||(top<y&&top>ph+9);
    const sy=upper?top-ph-5:top+h+5;
    at(panel,clamp(sx-5,6,innerWidth-pw-6),clamp(sy,4,innerHeight-ph-4));
  }
  function move(ev){
    if(!running)return;
    const p=ev?{x:ev.clientX,y:ev.clientY}:snip.pointer;
    if(!p||longRunning||snip.picked||drawingMode||rightKey){lens.hidden=true;return;}
    const img=screenShotCache.get(nowScreenId);
    if(!img?.data||!img.width)return;
    const q=src2pXYdb(p);
    const x=clamp(Math.floor(q.x),0,img.width-1),y=clamp(Math.floor(q.y),0,img.height-1);
    const offset=4*(y*img.width+x);
    const color="#"+[img.data[offset],img.data[offset+1],img.data[offset+2]].map(n=>n.toString(16).padStart(2,"0")).join("").toUpperCase();
    if(color!==lastInk){lastInk=color;swatch.style.background=color;hex.textContent=color;}
    point.textContent="("+x+", "+y+")";
    if(x<7||y<5||x>=img.width-7||y>=img.height-5){ctx.fillStyle="#c5c7cc";ctx.fillRect(0,0,15,11);}
    const sx=Math.max(0,x-7),sy=Math.max(0,y-5);
    ctx.putImageData(img,7-x,5-y,sx,sy,Math.min(15,img.width-sx),Math.min(11,img.height-sy));
    const left=p.x+150>innerWidth?p.x-146:p.x+18;
    const top=p.y+168>innerHeight?p.y-162:p.y+18;
    at(lens,clamp(left,5,innerWidth-133),clamp(top,5,innerHeight-152));
    lens.hidden=false;
  }
  window.addEventListener("keydown",e=>{
    if(!running||lens.hidden||!lastInk||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.repeat||e.key.toLowerCase()!=="c")return;
    e.preventDefault();e.stopImmediatePropagation();writeText(lastInk);toolsX.close.f();
  },true);
  function sync(){
    if(!running)return;
    const active=!!(snip.picked||selecting||snip.target);
    const show=!!(isShowBars&&snip.picked&&!longRunning&&!selecting&&!moving);
    frame.dataset.phase=active?"marked":"idle";
    frame.style.setProperty("--es-line",active?"#147df4":"#fff");
    const visual=active&&isRect&&!longRunning&&!selecting&&snip.picked;
    const [l,t,r,b]=rect();
    for(const [dot,px,py] of grips) {
      dot.hidden=!visual||r-l<13||b-t<13||((px===.5||py===.5)&&(r-l<36||b-t<36));
      if(!dot.hidden){
        dot.style.left=clamp(l+(r-l)*px,3.5,innerWidth-3.5)+"px";
        dot.style.top=clamp(t+(b-t)*py,3.5,innerHeight-3.5)+"px";
      }
    }
    dimensions();
    if(snip.picked||longRunning||rightKey)lens.hidden=true;
    const reveal=dock.hidden&&show&&!advanced;
    dock.hidden=!show||advanced;
    back.hidden=!show||!advanced;
    if(dock.hidden){panel.hidden=true;hideHint();}
    else if(reveal)refresh();
    if(show)align();
  }
  function start(el){
    running=true;frame=el;
    document.body.classList.add("es-compact","es-snip");
    for(const x of [0,.5,1])for(const y of [0,.5,1]){
      if(x===.5&&y===.5)continue;
      const dot=make("span",el.parentNode,"es-grip");
      dot.hidden=true;grips.push([dot,x,y]);
    }
    buttons.ok.setAttribute("aria-label",snip.mode==="save"?"复制并保存到图片  Enter":"复制  Enter");
    buttons.save.hidden=snip.mode==="save";
    sync();move();
  }
  function close(){running=false;dock.hidden=panel.hidden=lens.hidden=back.hidden=true;hideHint();}
  undoStack.on("change",()=>{if(running&&compact()&&!dock.hidden)refresh();});
  window.addEventListener("resize",()=>{if(running){quickPreview.sync();align();}});
  return {start,defaults,sync,move,refresh,align,compact,dimensions,close};
})();
