"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),crypto=require("node:crypto"),readline=require("node:readline");
const host=path.join(__dirname,"capture-host.exe"),ff=path.join(__dirname,"ffmpeg.exe");
const opt={windowsHide:true,stdio:["pipe","pipe","pipe"],shell:false};
function requireOk(x,m="录制范围无效，请重新框选"){if(!x)throw Error(m);}
function region({rect,w:W,h:H}){
 requireOk(Array.isArray(rect)&&rect.length===4&&[...rect,W,H].every(Number.isSafeInteger));
 const [x,y,w,h]=rect;
 requireOk(x>=0&&y>=0&&w>=32&&h>=32&&W<=32768&&H<=32768&&x+w<=W&&y+h<=H);
 return {x,y,w:w-w%2,h:h-h%2,W,H};
}
function source(t,id,w,h){
 requireOk(/^[1-9]\d{0,18}$/.test(String(id)));
 const options=':max_framerate=60:dup_frames=1:capture_cursor=1:display_border=0:output_fmt=bgra';
 if(t.area){
  const a=t.area;
  return 'gfxcapture=hmonitor='+id+':crop_left='+a.x+':crop_top='+a.y+':crop_right='+(a.W-a.x-a.w)+':crop_bottom='+(a.H-a.y-a.h)+':width='+a.w+':height='+a.h+options;
 }
 requireOk(String(t.hwnd)===String(id)&&[w,h].every(x=>Number.isInteger(x)&&x>=32&&x<=32768&&x%2===0));
 return 'gfxcapture=hwnd='+id+':capture_border=1:width='+w+':height='+h+':resize_mode=scale_aspect'+options;
}
function encoding(filter,pipe,target,hardware){
 const synthetic=filter.startsWith('testsrc2=');
 const enc=hardware?["-c:v","h264_nvenc","-preset","p4","-tune","hq","-rc","vbr","-cq","19","-b:v","0","-delay","0"]:
 ["-c:v","libx264","-preset","veryfast","-crf","19","-threads","6"];
 const transform=synthetic?",realtime,format=yuv420p":hardware?"":",hwdownload,format=bgra,format=yuv420p";
 return ["-hide_banner","-loglevel","warning","-nostats","-stats_period","0.2","-progress","pipe:1","-stdin","-n",
  "-probesize","32","-analyzeduration","1","-f","s16le","-ar","48000","-ac","2","-i","\\\\.\\pipe\\"+pipe,
  "-filter_complex",filter+transform+"[out]","-map","[out]","-map","0:a","-fps_mode","cfr","-r","60",...enc,"-bf","0","-g","120",
  "-colorspace","smpte170m","-color_range","tv","-color_primaries","bt709","-color_trc","bt709",
  "-c:a","aac","-b:a","160k","-ar","48000","-movflags","+frag_keyframe+empty_moov+default_base_moof","-frag_duration","1000000",target];
}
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
function safeWrite(p,s){if(p?.stdin.writable&&!p.stdin.destroyed)p.stdin.write(s+"\n");}
function spawn(bin,args){
 const p=cp.spawn(bin,args,opt);p.stdin.on("error",()=>{});return p;
}
function single(t,mask,file,hw,callback){
 const pipe="es-"+crypto.randomBytes(16).toString("hex");
 const kind=t.fixture?"fixture":t.area?"monitor":"window";
 const params=t.fixture?[]:t.area?[t.cx,t.cy]:[t.hwnd];
 const audio=spawn(host,[kind,pipe,mask,...params].map(String));
 let encoder,complete,ended=false,started=false,ending=false,error="",timeout,watchdog,aborted="";
 const result=new Promise(res=>{complete=res;});
 function end(problem){
  if(ended)return;ended=true;clearTimeout(timeout);clearTimeout(watchdog);
  safeWrite(audio,"quit");audio.stdin.end();
  setTimeout(()=>{if(audio.exitCode==null&&!audio.killed)audio.kill();},1200).unref();
  let bytes=0;
  try{bytes=fs.statSync(file).size;}catch{}
  complete({started,bytes,problem,detail:error.slice(-1200),file});
 }
 function abort(message){
  if(ended)return;
  if(encoder&&encoder.exitCode==null&&!encoder.killed){
   aborted=message;encoder.kill();
   watchdog=setTimeout(()=>end(message),1500);return;
  }
  end(message);
 }
 timeout=setTimeout(()=>abort("录制启动超时，请检查窗口是否被最小化"),8500);
 audio.on("error",()=>abort("无法启动录音组件"));
 audio.stderr.on("data",b=>{error=(error+b).slice(-1200);});
 audio.on("close",code=>{
  if(ended||ending)return;
  if(!encoder)end(code===3?"窗口已关闭或最小化":"无法初始化屏幕与声音");
  else if(!watchdog) {safeWrite(encoder,"q");watchdog=setTimeout(()=>abort("录音组件已退出"),3000);}
 });
 readline.createInterface({input:audio.stdout}).on("line",line=>{
  if(ended||ending)return;
  const [op,id,W,H,pid]=line.split(" ");
  if(op==="closed"){if(encoder){safeWrite(encoder,"q");watchdog=setTimeout(()=>abort("窗口已关闭"),4000);}return;}
  if(op==="unavailable"){callback("unavailable",Number(id));return;}
  if(op!=="ready"||encoder)return;
  try{
   if(t.area)requireOk(+W===t.area.W&&+H===t.area.H,"屏幕尺寸已改变，请重新框选");
   if(kind==="window"){
    requireOk(!t.pid||pid===t.pid,"窗口已改变，已停止录制");
    t.pid=pid;t.w??=+W-(+W%2);t.h??=+H-(+H%2);
   }
   const filter=t.fixture?"testsrc2=size=640x360:rate=60":source(t,id,t.w,t.h);
   encoder=spawn(ff,encoding(filter,pipe,file,hw));
   encoder.on("error",()=>end("无法启动 FFmpeg"));
   encoder.stderr.on("data",b=>{error=(error+b).slice(-1200);});
   readline.createInterface({input:encoder.stdout}).on("line",line=>{
    if(!started&&!ended&&/^frame=\s*[1-9]/.test(line)){
     started=true;clearTimeout(timeout);callback("started",hw);
    }
   });
   encoder.on("close",code=>end(aborted||(code===0?"":"FFmpeg 录制中断，请确认窗口可见或驱动可用")));
  }catch(e){end(e.message);}
 });
 return {result,change(m){safeWrite(audio,m);},stop(){
  if(ending||ended)return;ending=true;
  if(!encoder){end("");return;}
  clearTimeout(timeout);safeWrite(encoder,"q");
  watchdog=setTimeout(()=>abort("录制结束超时"),6000);
 }};
}
function merge(folder,parts,destination){
 const list=path.join(folder,"parts.txt");
 fs.writeFileSync(list,parts.map(f=>"file '"+path.basename(f)+"'").join("\n")+"\n");
 return new Promise((resolve,reject)=>{
  cp.execFile(ff,["-nostdin","-hide_banner","-loglevel","error","-n","-f","concat","-safe","1","-i",list,"-c","copy","-movflags","+faststart",destination],
   {windowsHide:true},(e)=>{if(e)reject(Error("合并失败，原片段已保留在视频目录"));else resolve();});
 });
}
function recording(target,folder,notify,mask=1){
 const iso=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,19).replace("T"," ").replaceAll(":","-");
 const work=fs.mkdtempSync(path.join(folder,".es-rec-"));
 const destination=path.join(folder,"录屏 "+iso+" "+path.basename(work).slice(-5)+".mp4");
 const parts=[];let next=0,current,phase="ready",began=0,elapsed=0,hw=true,ending=false,done;
 const finished=new Promise(r=>{done=r;});
 function emit(warning=""){notify({phase,mask,hw,elapsed,began,warning});}
 function saveClock(){if(began)elapsed+=Date.now()-began;began=0;}
 async function finish(reason){
  if(ending)return;ending=true;saveClock();phase="saving";emit();
  let saved=false;
  try{
   if(parts.length){
    await merge(work,parts,destination);
    saved=true;
   }
  }catch(e){reason=e.message;}
  if(saved||!parts.length){
   try{fs.rmSync(work,{recursive:true,force:true,maxRetries:3,retryDelay:60});}catch{}
  }
  phase="done";done({file:saved?destination:null,reason:reason||(!saved?"未产生有效画面":"")});
 }
 function launch(){
  if(ending)return;
  phase="starting";emit();
  const file=path.join(work,'part-'+String(++next).padStart(5,'0')+'.mp4');
  const p=current=single(target,mask,file,hw,(event,v)=>{
   if(current!==p||ending)return;
   if(event==="unavailable"){
    mask&=~v;p.change(mask);emit(v===2?"麦克风不可用":"系统声音不可用");return;
   }
   if(phase==="starting"){phase="recording";began=Date.now();emit(hw?"":"已切换至软件编码");}
  });
  p.result.then(r=>{
   if(current!==p)return;current=null;saveClock();
   if(r.bytes>1024&&r.started)parts.push(file);
   if(!r.started&&phase==="starting"&&hw&&/nvenc|no capable devices|unsupported device|OpenEncodeSession/i.test(r.detail)){
    hw=false;launch();return;
   }
   if(phase==="pausing"&&!r.problem&&r.bytes>1024){phase="paused";emit();return;}
   finish(r.problem||(!r.started&&phase==="starting"?"未能取得画面，窗口可能已关闭":""));
  });
 }
 const api={finished,start(){if(phase==="ready")launch();},state(){return {phase,mask,hw,elapsed,began};},
  command(cmd){
   if(ending)return;
   if(cmd==="stop"){if(current){phase="stopping";emit();current.stop();}else finish("");}
   else if(cmd==="pause"&&phase==="recording"){phase="pausing";emit();current.stop();}
   else if(cmd==="pause"&&phase==="paused"){launch();}
   else if((cmd==="mic"||cmd==="system")&&["recording","paused","starting"].includes(phase)){
    mask^=cmd==="mic"?2:1;current?.change(mask);emit();
   }
  }};
 return api;
}
module.exports={region,source,encoding,recording,nvidia,nvStatus,sendNv};
