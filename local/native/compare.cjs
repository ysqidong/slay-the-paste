// Compare stable pixels in RAM only, and force repeated cancels during pending N-API work.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('../bounds-test.cjs');
const root=process.argv[3];
const out=path.join(root,'resources/app/out');
const mainFile=path.join(out,'main/main.js'),clipFile=path.join(out,'renderer/assets/clip-BQWEK11O.js');
let main=fs.readFileSync(mainFile,'utf8'),clip=fs.readFileSync(clipFile,'utf8');
function patch(s,from,to){assert.equal(s.split(from).length,2,from);return s.replace(from,()=>to)}
main=patch(main,'let marker;',[
 'let marker,mode=process.argv.includes("--reference-only")?"control":"pixels",verified=0;',
 'mainOn("pixel_stats",([v])=>{record(v);verified++;if(v.frame===144 || v.considered<100000 || v.mismatch>v.considered*0.001)fail("frame check failed");});',
 'mainOn("native_fail",([why])=>fail(why));',
 'mainOn("copy_image",()=>fail("unexpected clipboard request"));',
 'mainOn("copy_image_file",()=>fail("unexpected clipboard request"));'
].join('\n'));
main=patch(main,'mainOn("clip_close",()=>fail("capture did not finish"));',
 'mainOn("clip_close",()=>{if(mode!=="cancel")return fail("unexpected close");whenFinished("cancelled");});');
main=patch(main,'mainOn("clip_show",()=>whenFinished(performance.now()));',
 'mainOn("clip_show",()=>{if(mode==="cancel")return fail("cancelled frame became visible");whenFinished(performance.now());});');
main=patch(main,'{sent:performance.timeOrigin','{mode, sent:performance.timeOrigin');
main=patch(main,'  record("DONE");electron.app.exit(0);',[
 '  check.equal(verified,5);mode="cancel";',
 '  for(let i=0;i<12;i++){',
 '    exitFullScreen();',
 '    const cancelled=new Promise(r=>whenFinished=r);',
 '    await sendCaptureEvent(undefined,"copy");',
 '    check.equal(await cancelled,"cancelled");',
 '  }',
 '  exitFullScreen();mode="retry";',
 '  const retry=new Promise(r=>whenFinished=r);',
 '  await sendCaptureEvent(undefined,"save");await retry;',
 '  record("PASS 12 close/reload cycles followed by a native capture");',
 '  record("DONE");electron.app.exit(0);'
].join('\n'));
clip=patch(clip,'  const readyMs = performance.now(); await setScreen(i2);',[
 '  const readyMs=performance.now();',
 '  const direct=i2.captureDesktop;',
 '  if(!direct)renderSend("native_fail",["Path missing"]);',
 '  i2.captureDesktop=async()=>{',
 '    if(pointer.mode==="pixels"||pointer.mode==="control"){',
 '      const sample=pointer.mode==="control"?async()=>(await i2.capture()).toImageData():direct;',
 '      const before=(await i2.capture()).toImageData();',
 '      const now=await sample();',
 '      const after=(await i2.capture()).toImageData();',
 '      const old2=(await i2.capture()).toImageData();',
 '      const second=await sample();',
 '      const end=(await i2.capture()).toImageData();',
 '      if(!now){renderSend("native_fail",["Native path failed"]);return null;}',
 '      const a=new Uint32Array(before.data.buffer,before.data.byteOffset,before.width*before.height);',
 '      const b=new Uint32Array(now.data.buffer,now.data.byteOffset,now.width*now.height);',
 '      const c=new Uint32Array(after.data.buffer,after.data.byteOffset,after.width*after.height);',
 '      const d=new Uint32Array(old2.data.buffer,old2.data.byteOffset,old2.width*old2.height);',
 '      const e=new Uint32Array(second.data.buffer,second.data.byteOffset,second.width*second.height);',
 '      const f=new Uint32Array(end.data.buffer,end.data.byteOffset,end.width*end.height);',
 '      if(a.length!==b.length||c.length!==b.length)renderSend("native_fail",["Size mismatch"]);',
 '      let considered=0,mismatch=0,frame=0,top=0;',
 '      for(let j=0;j<a.length;j++){',
 '        if(j<12*now.width && j%now.width<12){++top;if(b[j]===0xffff00ff)++frame;}',
 '        if(a[j]!==c[j]||a[j]!==d[j]||a[j]!==f[j]||b[j]!==e[j])continue;',
 '        ++considered;',
 '        if(a[j]!==b[j])++mismatch;',
 '      }',
 '      renderSend("pixel_stats",[{considered,mismatch,frame,top}]);return now;',
 '    }',
 '    const request=direct();',
 '    if(pointer.mode==="cancel")document.body.dispatchEvent(new MouseEvent("mousedown",{bubbles:true,cancelable:true,button:2}));',
 '    const result=await request;',
 '    if(pointer.mode==="retry"&&!result)renderSend("native_fail",["retry path failed"]);',
 '    return result;',
 '  };',
 '  await setScreen(i2);'
].join('\n'));
clip=patch(clip,'  layer.append(frame);','  layer.append(frame);const marker=document.createElement("div");marker.style.cssText="position:fixed;top:0;left:0;width:12px;height:12px;background:#ff00ff";layer.append(marker);');
fs.writeFileSync(mainFile,main);fs.writeFileSync(clipFile,clip);
