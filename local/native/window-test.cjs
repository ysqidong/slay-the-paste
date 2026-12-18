// Instrument the packaged renderer in the isolated Electron harness.
// Each capture uses a fresh renderer. Alternate order and shortcut (ABBA).
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
require("../bounds-test.cjs");
const [stage,root]=process.argv.slice(2);
const out=path.join(root,'resources/app/out');
const mainFile=path.join(out,'main/main.js');
const clipFile=path.join(out,'renderer/assets/clip-BQWEK11O.js');
const screenFile=path.join(out,'renderer/assets/screenShot-DNkyzGJ5.js');
function patch(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}
let main=fs.readFileSync(mainFile,"utf8"),clip=fs.readFileSync(clipFile,"utf8");
const reverse=process.argv.includes("--reverse");
main=patch(main,"let marker;","let marker,iteration=0;");
main=patch(main,'{sent:performance.timeOrigin','{iteration, sent:performance.timeOrigin');
main=patch(main,'for(let i=0;i<4;i++){','for(let i=0;i<24;i++){ iteration=i;');
main=patch(main,'if(i<3)exitFullScreen();','if(i<23)exitFullScreen();');
main=patch(main,'const item={wait,shown,ready,marker};',[
  'const item={wait,shown,ready,marker};',
  'check.equal(marker.fast, '+(reverse?'i%4===0||i%4===3':'i%4===1||i%4===2')+', "native path not active in pass "+i+" "+JSON.stringify(marker));',
  'check.equal(marker.ok,true,"wrong dimensions or transparent pixels");'
].join('\n'));
main=patch(main,'  // A request during reload',[
  '  iteration=24;',
  '  // A request during reload'
].join('\n'));
main=patch(main,'  record("PASS request during reload");',[
  '  record("PASS request during reload");',
  '  check.equal(marker.fast,false,"failed native capture did not fall back");',
  '  check.equal(marker.error,"Desktop frame unavailable","did not exercise geometry fallback");',
  '  check.ok(marker.ok);'
].join('\n'));
clip=patch(clip,'  const readyMs = performance.now(); await setScreen(i2);',[
  '  const fastFn=i2.captureDesktop;',
  '  let hit=false,err="",ms=0;',
  '  const p=pointer.iteration;',
  '  if(p<24&&('+(reverse?'p%4===1||p%4===2':'p%4===0||p%4===3')+'))delete i2.captureDesktop;',
  '  else if(fastFn)i2.captureDesktop=async()=>{const img=await fastFn();hit=!!img;return img;};',
  '  const readyMs=performance.now();await setScreen(i2);',
  '  const captured=screenShotCache.get(i2.id);',
  '  const grabCost=performance.now()-readyMs;',
  '  const ok=captured && captured.width===2560 && captured.height===1440 && captured.data[3]===255 && captured.data.at(-1)===255;'
].join('\n'));
clip=patch(clip,'[{crop:quickPreview.workRect','[{fast:hit,ok,error:globalThis.grabError||"",grabCost,crop:quickPreview.workRect');
clip=patch(clip,'  const wx = await screenShots','  globalThis.forceFailure=pointer.iteration===24;\n  const wx = await screenShots');
let screen=fs.readFileSync(screenFile,'utf8');
screen=screen.replace("const result=await backend.capture(width,height);","const result=await backend.capture(width+(globalThis.forceFailure?1:0),height);")
 .replace('catch(fastFailure){return null;}','catch(fastFailure){globalThis.grabError=String(fastFailure?.message||fastFailure).slice(0,180);return null;}');
fs.writeFileSync(mainFile,main);fs.writeFileSync(clipFile,clip);fs.writeFileSync(screenFile,screen);
