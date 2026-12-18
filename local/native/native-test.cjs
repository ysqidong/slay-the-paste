const assert=require("node:assert/strict");
const path=require("node:path");
const folder=process.argv[2];
const original=require(process.argv[3]);
const m=original.Monitor.all()[0],w=m.width(),h=m.height();
const candidate=require(path.join(folder,'test-grab.node'));
const now=()=>performance.now();
async function run(){
  for(const [width,height] of [[1,1],[3,3],[17,9],[501,251],[2560,1440]]){
    const a=new Uint8ClampedArray(await candidate.testPattern(width,height));
    assert.equal(a.length,width*height*4);
    for(let i=0;i<width*height;i++){
      const x=i%width,y=(i/width)|0,j=i*4;
      if(a[j]!==((x*5+7)&255)||a[j+1]!==((y*3+11)&255)||a[j+2]!==((x+y*2)&255)||a[j+3]!==255)throw Error("incorrect color or row orientation");
    }
  }
  console.log("PASS synthetic GDI bitmap, RGBA, odd sizes and opaque alpha");
  for(const args of [[0,h],[-1,5],[w,0],[1,100000],[w+1,h],[w,h-1],[w],[w,'2']]){
    await assert.rejects(async()=>candidate.capture(...args));
  }
  console.log('PASS invalid arguments + stale geometry rejected');
  const t=await candidate.capture(w,h);
  assert.ok(t instanceof ArrayBuffer && t.byteLength===w*h*4);
  const a=new Uint8Array(t);
  for(let i=3;i<a.length;i+=4)if(a[i]!==255)throw Error('transparent capture');
  let tick=false;
  const p=candidate.capture(w,h);
  setImmediate(()=>{tick=true});await p;
  assert(tick,"Must not block the event loop while grabbing desktop");
  console.log("PASS physical pixel dimensions, nonblocking");
  const old=[],fast=[];
  const get=async f=>{
    const ts=now();
    let bytes;
    if(f)bytes=await candidate.capture(w,h);
    else bytes=(await m.captureImage()).toRawSync(true);
    const time=now()-ts;
    assert.equal(bytes.byteLength,w*h*4);
    (f?fast:old).push(time);
    await new Promise(r=>setTimeout(r,30));
  };
  for(let run=0;run<18;run++){
    await get(run%2===0);await get(run%2!==0);
  }
  function stats(arr){
    const a=arr.slice(2).sort((a,b)=>a-b);
    return Object.fromEntries([['median',.5],['p90',.9],['max',1]].map(([k,q])=>[k,+a[Math.ceil(a.length*q)-1].toFixed(2)]));
  }
  console.log(JSON.stringify({w,h,original:stats(old),candidate:stats(fast)}));
}
run().catch(err=>{console.error(err);process.exitCode=1});
