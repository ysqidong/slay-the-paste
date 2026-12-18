"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [src,dest]=process.argv.slice(2),clip="clip-BQWEK11O.js";
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,"\n");
const write=(name,s)=>fs.writeFileSync(path.join(dest,name),s);
function checked(file,hash){
 const raw=fs.readFileSync(path.join(src,file),'utf8');
 assert.equal(crypto.createHash('sha256').update(raw).digest("hex").toUpperCase(),hash,file);
 return raw;
}
function change(a,b){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
function before(a,b){change(a,b+"\n"+a);}
function after(a,b){change(a,a+"\n"+b);}
let s=checked("main.js","7F12B517E4EE9CDF0271A6FDDAB8F25FFC36645EC76D05180A867925C7DC5626");
before("/* Capture history */",'require("./snip-vision.cjs").install(electron,()=>clipWindow);');
after("async function sendCaptureEvent(data, type) {",'  if(typeof longCompactActive!=="undefined" && longCompactActive){requestLongControlStop();return;}');
after("  longControlWindow = win;",[
 '  if(process.platform==="win32"){try{win.setContentProtection(true);}catch{}}',
 '  setTimeout(()=>{if(longControlWindow===win && longControlPhase==="positioning" && !wayland)requestLongControlStop();},5500).unref();'
].join('\n'));
change('  win.webContents.once("did-finish-load", () => {\n    if (longControlWindow !== win) return;',
       '  win.webContents.once("did-finish-load", () => {\n    if (longControlWindow !== win || longControlPhase==="finishing") return;');
after('  longControlPhase = "finishing";',[
 '  const sessionInfo=longControlInfo, capture=clipWindow;',
 '  const stillFinishing=()=>longCompactActive && longControlPhase==="finishing" && longControlInfo===sessionInfo && clipWindow===capture;',
 '  setTimeout(()=>{',
 '    if(!stillFinishing())return;',
 '    closeLongControl();',
 '    if(capture && !capture.isDestroyed()){clipWindow=null;clipWindowLoaded=false;capture.destroy();getClipWin().catch(()=>{});}',
 '    if(electron.Notification.isSupported())new electron.Notification({title:"eSearch",body:"长截图结束超时，已重置截图窗口。请重新截图。"}).show();',
 '  },7000).unref();'
].join('\n'));
change('    if (clipWindow && !clipWindow.isDestroyed()) {\n      mainSend(clipWindow.webContents, "clip_stop_long", []);',
       '    if (stillFinishing() && clipWindow && !clipWindow.isDestroyed()) {\n      mainSend(clipWindow.webContents, "clip_stop_long", []);');
change('    console.error("创建紧凑长截屏控制窗失败", error);\n    mainSend(clipWindow?.webContents, "clip_stop_long", []);',
       '    console.error("创建紧凑长截屏控制窗失败", error);\n    longCompactActive=true;requestLongControlStop();');
const builtMain=s;
s=checked(clip,"630E72963E3F2DD98F70CF9EBB39AAEF02F38729EA143D2A81AA2242899CCAFB");
before("async function runCopy() {",read('actions.js'));
before("    get cancelling(){return holdingRight;},","    notice,");
before('    ocr:\'<path d="M3 8V4h5M16 4h5v4m0 8v4h-5M8 20H3v-4M8 16l4-9 4 9m-6.6-3H15"/>\',',[
 '    translate:\'<path d="M2 6h12M8 3v3m3 0c-.8 4.8-3.4 8.5-8 11m1.5-8c1.2 2.7 3.1 4.6 5.5 6m2 6 5-12 5 12m-8-4h6"/>\',',
 '    record:\'<rect x="2.5" y="5.5" width="13" height="13" rx="2.5"/><path d="M15.5 10 21 7v10l-5.5-3"/><circle cx="7" cy="10" r="1.5" fill="#ee5252" stroke="none"/>\','
].join('\n'));
change([
 '  add("ocr","文字识别",()=>toolsX.ocr.f());',
 '  add("long","长截图",()=>toolsX.long.f());',
 '  add("ding","贴图",()=>toolsX.ding.f());',
 '  add("save","复制并保存到图片",()=>toolsX.save.f());',
 '  add("more","完整工具栏与更多设置",()=>setAdvanced(true));'
].join('\n'),[
 '  add("ocr","识别文字 · 发送选区至 DeepSeek",()=>runVision("ocr"));',
 '  add("translate","翻译成中文 · 发送选区至 DeepSeek",()=>runVision("zh"));',
 '  add("long","长截图 · 缓慢滚动，按 Alt+S 结束",()=>toolsX.long.f());',
 '  add("record","录制选区",()=>toolsX.record.f());',
 '  add("save","复制并保存到图片",()=>toolsX.save.f());'
].join('\n'));
after('  function setAdvanced(on){','    if(on && snip.mode)return;');
after('function toggleMoreSideBar() {','  if(snip.mode)return;');
before('for (const [_2, { el: el2, f: f2 }] of Object.entries(toolsX)) {',[
 'for(const id of ["ding","dingLive","search","QR","editor","open","ocr","translate"]){',
 '  const old=toolsX[id].f;toolsX[id].f=(...args)=>snip.mode?undefined:old(...args);',
 '}'
].join('\n'));
change('  const mode2 = toolsX.record.el.gv;', '  if(snip.mode && !canUseDesktop())return;\n  const mode2 = snip.mode ? "normal" : toolsX.record.el.gv;');
after('async function startLong() {','  if(snip.mode)return startSnipLong();');
after('async function stopLong() {','  if(snip.mode)return finishSnipLong();');
after('function startLongInput() {',[
 '  if(snip.mode && longCompact){',
 '    longClipTime=setInterval(()=>{if(longRunning && !finishingSnipLong)long_s();},350);',
 '    return;',
 '  }'
].join('\n'));
change('    const data = (await getNowScreen().capture()).toImageData();',[
 '    const target=getNowScreen();',
 '    const direct=snip.mode && target.captureDesktop ? await target.captureDesktop():null;',
 '    const data=direct??(await target.capture()).toImageData();',
 '    if(snip.mode && (!longRunning || !longCompact))return;',
 '    if(snip.mode && (!data || data.width!==mainCanvas.width || data.height!==mainCanvas.height))throw Error("Screen size changed");'
].join('\n'));
before('    if (!longCompact) renderSend("windowIgnoreMouse", [false]);',[
 '    if(snip.mode && longCompact){',
 '      longCapped=true;snipLongWarning="画面获取中断，保留已拼接部分";',
 '      if(!finishingSnipLong)renderSend("long_control_stop",[]);',
 '    }'
].join('\n'));
before('  const step = await longStitcher.addFrame(frame2, forceLast);',[
 '  if(snip.mode && sameLongPixels(longStitcher.lastFrame,frame2))return;',
 '  const activeStitcher=longStitcher;'
].join('\n'));
before('  updateLongWarn(step, forceLast);',[
 '  if(snip.mode && (activeStitcher!==longStitcher || !longRunning))return;',
 '  if(snip.mode && (step.bounds.width*step.bounds.height>16777216 || Math.max(step.bounds.width,step.bounds.height)>15000))return snipLongLimit();'
].join('\n'));
change("  recordLongDebug(frame2, step, forceLast);","  if(!snip.mode)recordLongDebug(frame2, step, forceLast);");
after('  applyLongStep(canvas, step);','  if(snip.mode && longCapped)snipLongLimit();');
const html=read("snip-viewer.html");
const hash=crypto.createHash('sha256').update(html.match(/<script>([\s\S]*?)<\/script>/)[1]).digest('base64');
write("snip-viewer.html",html.replace("INSERT_HASH",hash));
for(const name of ["snip-vision.cjs","snip-bridge.cjs"])write(name,read(name));
write("main.js",builtMain);write(clip,s);
