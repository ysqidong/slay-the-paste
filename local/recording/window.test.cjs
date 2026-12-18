"use strict";
const path=require("node:path"),fs=require("node:fs"),cp=require("node:child_process"),assert=require("node:assert/strict");
const stage=process.argv[2],dir=path.join(stage,"rec-kit");
const app=cp.spawn(path.join(stage,"color-fixture.exe"),[],{windowsHide:true});
const engine=require(path.join(dir,"engine.cjs"));
const crop=process.env.ES_CROP==="1";
let routed=false;
const rawSpawn=cp.spawn;
cp.spawn=function(bin,args,opts){
 if(bin.endsWith("ffmpeg.exe")){
  const at=args.indexOf("-filter_complex")+1,original=args[at];
  assert.ok(/^gfxcapture=hwnd=[0-9]+:/.test(original));
  const id=original.match(/hwnd=(\d+)/)[1];
  if(crop){
   const a=engine.region({rect:[100,40,440,250],w:640,h:360});
   const region=engine.source({area:a},id);
   // Test the same crop path with only our private colour window as its source.
   args[at]=region.replace("hmonitor=","hwnd=")+":capture_border=1[out]";
  }
  routed=true;
 }
 return rawSpawn.call(this,bin,args,opts);
};
let rec,stopped=false,fin=false;
const timer=setTimeout(()=>{if(!fin){console.log("test timeout");rec?.command("stop");app.kill();process.exitCode=1;}},18000);
app.stderr.pipe(process.stderr);
app.stdout.once("data",buf=>{
 const hwnd=buf.toString().trim();assert.match(hwnd,/^[1-9]\d+$/);
 console.log('synthetic HWND received');
 const folder=fs.mkdtempSync(path.join(stage,'wgc-test-'));
 rec=engine.recording({hwnd},folder,s=>{
  console.log(s.phase,s.hw,s.warning);
  if(s.phase==="recording"&&!stopped){stopped=true;setTimeout(()=>rec.command("stop"),1600);}
 },0);
 rec.start();
 rec.finished.then(({file,reason})=>{
  fin=true;clearTimeout(timer);app.stdin.end("\n");
  console.log(file,reason);assert.ok(file);assert.ok(!reason);
  const data=cp.execFileSync(path.join(dir,'ffmpeg.exe'),["-v","error","-ss","0.5","-i",file,"-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"],{windowsHide:true});
  assert.equal(routed,true);
  const width=crop?440:640;
  assert.equal(data.length,width*(crop?250:360)*3);
  for(const [i,x] of (crop?[50,210,400]:[105,310,520]).entries()){
   const p=(width*120+x)*3,c=[...data.subarray(p,p+3)];
   console.log(x,c);assert.ok(c[i]>220&&c.filter((v,j)=>j!==i).every(v=>v<30));
  }
  console.log("PASS HWND targeted WGC fixture and colors, audio disabled",crop?"crop":process.env.ES_STILL==="1"?"static":"moving");
 }).catch(e=>{console.error(e);process.exitCode=1;});
});
app.on("exit",()=>{if(!rec){clearTimeout(timer);process.exitCode=1;}});
