// Build a private, hidden Electron harness from a separate, extracted copy.
const fs=require("node:fs"), path=require("node:path"),assert=require("node:assert/strict");
const [stage,root]=process.argv.slice(2);
assert(path.basename(root).startsWith("eSearch-offscreen-"));
const appDir=path.join(root,'resources/app'),assets=path.join(appDir,'out/renderer/assets');
const clipFile='clip-BQWEK11O.js',screenFile='screenShot-DNkyzGJ5.js';
const read=f=>fs.readFileSync(path.join(stage,f),'utf8');
const main=read('main.js');
assert(main.indexOf('\nlet dev;')>0 && main.indexOf('\nlet dev;')<main.indexOf('const isFirstInstance'));
const pre=main.slice(0,main.indexOf('\nlet dev;'));
const readiness=main.slice(main.indexOf('let clipWindow = null;'),main.indexOf('const LONG_CONTROL_HEADER ='))
  .replace('    fullscreenable: true,','    fullscreenable: true, focusable: false,');
assert.ok(readiness.includes('mainOn("clip_ready"'));
const testMain=String.raw`
const check=require("node:assert/strict");
const file = node_path.join(electron.app.getPath("userData"),"bounds.txt");
node_fs.writeFileSync(file,"");
const record=v=>node_fs.appendFileSync(file,JSON.stringify(v)+"\n");
const fail=e=>{record(String(e.stack||e));electron.app.exit(1)};
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
setTimeout(()=>fail("timeout"),125000);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const stats=[];
const dev=false, theIcon=undefined;
function pushLog(item){ if (item.type==="error") record(item.message.slice(0,150)); }
function rendererPath(win,page){win.loadFile(node_path.join(runPath,'out/renderer',page));}
let primary;
const keepClip=true;
function closeLongControl(){}
let whenFinished;
store.set("框选.识别窗口",false);
store.set("框选.自动框选.图像识别",false);
mainOn("runPath",()=>runPath);
mainOn("userDataPath",()=>electron.app.getPath("userData"));
mainOn("clip_close",()=>fail("capture did not finish"));
mainOn("clip_show",()=>whenFinished(performance.now()));
let marker;
mainOn("test_marker",([result])=>marker=result);
electron.app.whenReady().then(async()=>{
  primary=electron.screen.getPrimaryDisplay().bounds;
  let loadTime=performance.now();
  const win=clipWindow=createClipWindow();
  win.setIgnoreMouseEvents(true);
  for(let i=0;i<4;i++){
    await getClipWin();
    const wait=performance.now()-loadTime;
    const pause=150;await sleep(pause);
    const before=win.getBounds();
    record({pass:i,primary,before,wait});
    if(i===0)check.deepEqual(before,primary,"First frame is smaller than the desktop");
    if(i>0)check.deepEqual(before,primary,"Hidden capture window lost the display size");
    check.ok(canShowPreview(win),"protection not available");
    marker=false;
    const done=new Promise(r=>whenFinished=r);
    const t=performance.now();
    const requested=sendCaptureEvent(undefined,i%2?"save":"copy");
    check.ok(win.isVisible(),"An already prepared capture window must be shown before returning to the hotkey event loop");
    await requested;
    const shown=performance.now()-t;
    check.ok(win.isVisible(),"not visible");
    const ready=(await done)-t;
    check.deepEqual(win.getBounds(),primary);
    if(marker?.crop){
      const d=electron.screen.getPrimaryDisplay();
      const px=v=>Math.round(v*d.scaleFactor);
      check.deepEqual(marker.crop,[px(d.workArea.x-primary.x),px(d.workArea.y-primary.y),px(d.workArea.width),px(d.workArea.height)]);
    }
    if(process.argv.includes("--check-timing")){
      const logPath=node_path.join(electron.app.getPath("userData"),"snip-latency.json");
      let samples=[];
      for(let q=0;q<30;q++){
        await sleep(20);
        try { samples=JSON.parse(node_fs.readFileSync(logPath,"utf8")); } catch {}
        if (samples.length===i+1 && samples.at(-1).frameMs>=0) break;
      }
      check.equal(samples.length,i+1,"Missing timing sample");
      for(const field of ["windowMs","dispatchMs","showMs","frameMs","grabMs","readyMs"])
        check.ok(Number.isFinite(samples[i][field]) && samples[i][field]>=0,field);
      check.ok(Object.values(samples[i]).every(Number.isFinite),"Only durations should be logged");
    }
    releasePreview(win);
    check.equal(win.isContentProtected(),false);

    const item={wait,shown,ready,marker};
    record(item);
    stats.push(item);

    loadTime=performance.now();
    if(i<3)exitFullScreen(); else win.hide();
  }
  // A request during reload must still wait for the new renderer.
  exitFullScreen();
  const duringReload=new Promise(r=>whenFinished=r);
  const queued=sendCaptureEvent(undefined,"copy");
  check.equal(win.isVisible(),false,"Old session must stay hidden while reloading");
  await queued;
  await duringReload;
  check.ok(win.isVisible(),"Lost screenshot request during reload");
  check.deepEqual(win.getBounds(),primary);
  win.hide();
  record("PASS request during reload");
  record("DONE");electron.app.exit(0);
});
`;
const send=main.slice(main.indexOf('async function sendCaptureEvent(data, type) {'),main.indexOf('function hideClip() {'))
  .replace('const b = display.bounds;', 'const b = primary;')
  .replace('const display = electron.screen.getDisplayNearestPoint(pointer);','const display = electron.screen.getPrimaryDisplay();');
assert.ok(send.includes("canShowPreview"));
fs.writeFileSync(path.join(appDir,'out/main/main.js'),pre+readiness+send.replace('{x: pointer.x - b.x,','{sent:performance.timeOrigin+performance.now(),x: pointer.x - b.x,')+testMain);
const tag = '  document.body.style.opacity = "";\n  const screensEl';
const inject=`  renderSend("test_marker",[{crop:quickPreview.workRect?.()||null,inner:[innerWidth,innerHeight],scale:devicePixelRatio,ipc:Math.round(initMs),setup:Math.round(readyMs-initMs),grab:Math.round(performance.now()-readyMs)}]);
  const screensEl`;
const s=read(clipFile);
assert.equal(s.split(tag).length,2);
fs.writeFileSync(path.join(assets,clipFile),s.replace(tag,()=>inject)
  .replace('  beginSnip(','  const initMs=performance.timeOrigin+performance.now()-pointer.sent; beginSnip(')
  .replace('  await setScreen(i2);','  const readyMs = performance.now(); await setScreen(i2);')
  .replace('setup:Math.round(readyMs-initMs)','setup:Math.round(performance.timeOrigin+readyMs-pointer.sent-initMs)')
  .replace('  layer.id = "es-quick-preview";','  layer.id = "es-quick-preview"; document.documentElement.style.clipPath="inset(0 calc(100% - 12px) calc(100% - 12px) 0)";'));
fs.writeFileSync(path.join(assets,screenFile),read(screenFile));
