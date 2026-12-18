let visionBusy=false,finishingSnipLong=false,snipLongWarning="";
function canUseSelection(){
  return snip.mode && snip.picked && !snip.busy && !longRunning && !visionBusy &&
    !quickPreview.cancelled && !snipRecall.active && !selecting && !moving;
}
function canUseDesktop(){
  if(!canUseSelection())return false;
  if(!snip.desktop){snipRecall.notice("请重新框选屏幕区域");return false;}
  if(fabricCanvas.size()){
    snipRecall.notice("请先撤销标注，再开始长截图或录屏");
    return false;
  }
  return true;
}
async function runVision(mode){
  if(!canUseSelection())return;
  if(finalRect[2]*finalRect[3]>33554432)return snipRecall.notice("选区太大，请分段识别");
  visionBusy=true;
  try{
    const crop=getClipPhoto();
    const blob=await getBlob(crop,"image/png");
    if(!blob || blob.size>33554432)return snipRecall.notice("图片过大，请缩小选区");
    const bytes=await blob.arrayBuffer();
    if(quickPreview.cancelled || snip.busy)return;
    const opened=await require("electron").ipcRenderer.invoke("es-vision:open",mode,bytes);
    if(quickPreview.cancelled)return;
    if(opened)toolsX.close.f();
    else snipRecall.notice("请先关闭其他识别结果窗口，再重试");
  }catch{
    if(!quickPreview.cancelled)snipRecall.notice("无法打开识别窗口，请重试");
  }finally{visionBusy=false;}
}
function snipLongLimit(){
  longCapped=true;
  snipLongWarning="已到长图尺寸上限，保留已拼接部分";
  if(longCompactStarted && !finishingSnipLong)renderSend("long_control_stop",[]);
}
async function startSnipLong(){
  if(!canUseDesktop())return;
  const [, ,w,h]=finalRect;
  if(w<64||h<96)return snipRecall.notice("请框选更大的滚动区域");
  if(w*h>16777216 || Math.max(w,h)>15000)return snipRecall.notice("选区太大，请缩小范围");
  const first=screenShotCache.get(nowScreenId);
  if(!first)return snipRecall.notice("当前画面不可用，请重新截图");
  try{
    longFX="y";snipLongWarning="";
    resetLongRunState();
    longCompact=true;
    await addLong(first);
    if(!longX.img)throw Error("No first frame");
    const preview=makeLongPreview();
    renderSend("clip_hide",[]);
    renderSend("long_compact_start",[{displayId:nowScreenId,rect:finalRect,ratio,
      preview:preview?{data:preview[0],w:preview[1],h:preview[2]}:void 0}]);
  }catch{
    longRunning=longCompact=longCompactStarted=false;
    longStitcher=null;longX.img=null;quickPreview.sync();
    renderSend("clip_show",[nowScreenId]);
    snipRecall.notice("无法开始长截图，请重新框选");
  }
}
function sameLongPixels(a,b){
  if(!a||a.width!==b.width||a.height!==b.height)return false;
  const x=new Uint32Array(a.data.buffer,a.data.byteOffset,a.width*a.height);
  const y=new Uint32Array(b.data.buffer,b.data.byteOffset,b.width*b.height);
  for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;
  return true;
}
async function finishSnipLong(){
  if(finishingSnipLong || !longRunning)return;
  finishingSnipLong=true;
  stopLongInput();
  longCompactPreview=false;
  try{
    for(let i=0;longBusy && i<40;i++)await new Promise(resolve=>setTimeout(resolve,50));
    if(!longBusy && !longCapped)await long_s(true);
    const result=longX.img;
    if(!result)throw Error("Empty longshot");
    const {width:w,height:h}=result;
    mainCanvas.width=w;mainCanvas.height=h;
    mainCanvas.getContext("2d").drawImage(result,0,0);
    setClipSize(w,h);
    fabricCanvas.setDimensions({width:w,height:h});
    finalRect=[0,0,w,h];isRect=true;
    snip.desktop=false;snip.picked=true;snip.target=null;
    const z=Math.min(1/devicePixelRatio,(innerWidth-48)/w,(innerHeight-120)/h);
    setEditorP(z,(innerWidth/z-w)/2,(innerHeight/z-h)/2);
    undoStack.reset({rect:finalRect,canvas:fabricCanvas.toJSON()});
  }catch{
    snipLongWarning="长图合成未完成，请缩小范围后再试";
  }finally{
    longRunning=longCompact=longCompactStarted=finishingSnipLong=false;
    longX.img=null;longStitcher=null;isShowBars=true;
    try{
      clearLongWarn();drawClip();showBars(true);quickPreview.sync();
      esStudio.align();
      if(snipLongWarning)snipRecall.notice(snipLongWarning);
    }finally{renderSend("long_compact_end",[]);}
  }
}
