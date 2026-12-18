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
const readiness=main.slice(main.indexOf('let clipWindow = null;'),main.indexOf('function createClipWindow()'));
assert.ok(readiness.includes('mainOn("clip_ready"'));
const testMain=String.raw`
const check=require("node:assert/strict");
const file = node_path.join(electron.app.getPath("userData"),"bench.txt");
node_fs.writeFileSync(file,"");
const record=v=>node_fs.appendFileSync(file,JSON.stringify(v)+"\n");
const fail=e=>{record(String(e.stack||e));electron.app.exit(1)};
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
setTimeout(()=>fail("timeout"),15000);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const stats=[];
const primary={x:16,y:16,width:48,height:48};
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
  const options={...primary,show:false,skipTaskbar:true,transparent:true,alwaysOnTop:true,focusable:false,
    frame:false,resizable:false,movable:false,hasShadow:false};
  const base=new electron.BrowserWindow(options);
  base.setIgnoreMouseEvents(true);
  await base.loadURL("data:text/html,<body style='background:rgb(127,153,161)'>");
  base.showInactive();
  const win=clipWindow=new electron.BrowserWindow({...options,webPreferences:{backgroundThrottling:false,nodeIntegration:true,contextIsolation:false}});
  win.setAlwaysOnTop(true,"screen-saver");
  win.setIgnoreMouseEvents(true);
  preparePreview(win);
  win.webContents.on("console-message",info=>{if(info.level==="error")record(info.message.slice(0,160))});
  win.webContents.on("did-start-loading",()=>clipWindowLoaded=false);
  let loadTime=performance.now();
  win.loadFile(node_path.join(runPath,'out/renderer/capture.html'));
  for(let i=0;i<7;i++){
    await getClipWin();
    const wait=performance.now()-loadTime;
    await sleep(95);
    check.ok(canShowPreview(win),"protection not available");
    marker=false;
    const done=new Promise(r=>whenFinished=r);
    const t=performance.now();
    await sendCaptureEvent(undefined,i%2?"save":"copy");
    const shown=performance.now()-t;
    check.ok(win.isVisible(),"not visible");
    const ready=(await done)-t;
    releasePreview(win);
    check.equal(win.isContentProtected(),false);
    win.hide();
    const item={wait,shown,ready,marker};
    record(item);
    stats.push(item);
    check.ok(marker,"missing test patch");
    loadTime=performance.now();
    if(i<6)exitFullScreen();
  }
  base.hide();
  const mid=k=>stats.map(s=>s[k]).sort((a,b)=>a-b)[3];
  record({medianShow:mid("shown"),medianGrab:mid("ready"),medianReload:mid("wait")});
  electron.app.exit(0);
});
`;
const send=main.slice(main.indexOf('async function sendCaptureEvent(data, type) {'),main.indexOf('function hideClip() {'))
  .replace('const b = display.bounds;', 'const b = primary;')
  .replace('const display = electron.screen.getDisplayNearestPoint(pointer);','const display = electron.screen.getPrimaryDisplay();');
assert.ok(send.includes("canShowPreview"));
fs.writeFileSync(path.join(appDir,'out/main/main.js'),pre+readiness+send+testMain);
const tag = '  document.body.style.opacity = "";\n  const screensEl';
const inject=`  const dataTest=screenShotCache.get(i2.id);
  const at=(50*dataTest.width+50)*4;
  renderSend("test_marker",[[127,153,161].every((v,i)=>Math.abs(dataTest.data[at+i]-v)<5)]);
  const screensEl`;
const s=read(clipFile);
assert.equal(s.split(tag).length,2);
fs.writeFileSync(path.join(assets,clipFile),s.replace(tag,()=>inject));
fs.writeFileSync(path.join(assets,screenFile),read(screenFile));
