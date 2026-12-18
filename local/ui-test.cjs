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
const mainTest=String.raw`
const assertTest=require("node:assert/strict");
const profile=electron.app.getPath("userData");
const logPath=node_path.join(profile,"checks.txt");
function report(line) {node_fs.appendFileSync(logPath,line+"\n");}
function fail(err) {report("FAIL "+(err.stack||String(err)));electron.app.exit(1);}
process.on('unhandledRejection',fail);
process.on('uncaughtException',fail);
setTimeout(()=>fail(Error("Timeout")),19000);
const output=node_path.join(profile,"check.png");
assertTest.equal(store.get("全局工具快捷键.copy"),"Alt+S");
assertTest.equal(store.get("全局工具快捷键.save"),"Alt+C");
assertTest.equal(store.get("快捷键.截屏搜索.key"),"");
assertTest.equal(store.get("保存.快速保存"),true);
assertTest.equal(store.get("保存.保存路径.图片"),electron.app.getPath("pictures"));
store.set("图像编辑.形状属性.rect",{});
assertTest.equal(store.get("保存.保存并复制"),true);
assertTest.equal(store.get("框选.识别窗口"),false);
assertTest.equal(store.get("框选.自动框选.图像识别"),false);
report("PASS clean profile defaults");
let copied=[], saved=[], instance, step=0;
if(process.argv.includes("--levels-only"))step=16;
if(process.argv.includes("--arrows-only"))step=17;
mainOn('runPath',()=>runPath);
mainOn('userDataPath',()=>profile);
mainOn('copy_image',([buf])=>{copied.push(Buffer.from(buf))});
mainOn('clip_ocr',()=>fail(Error('Enter triggered OCR')));
mainOn('save_file_path',()=>output);
mainOn('ok_save',([p])=>saved.push(p));
mainOn('clip_hide',()=>{});
mainOn('test_fail',([msg])=>fail(Error(msg)));
mainOn('test_report',([msg])=>report(msg));
mainOn('clip_close',()=>{
  setTimeout(async()=>{
    const [W,H]=[[2560,1380],[501,251],[160,80],[0,0],[501,251],[2560,1380],[0,0],[501,251],[2560,1380],[2480,1440],[2560,1380],[251,101],[0,0],[2560,1380],[2560,1380],[2560,1380],[320,190],[506,251],[0,0]][step];
    assertTest.equal(copied.length,W===0?0:1);
    assertTest.equal(saved.length,step===1||step===7||step===9?1:0);
    if(copied.length){
      const img=electron.nativeImage.createFromBuffer(copied[0]);
      if(step===0) {
        const raw=img.toBitmap();
        for(let x=500;x<1500;x++) assertTest.equal(raw[(350*2560+x)*4],x%2?255:0);
        report("Original pixels preserved after export");
      }
      if(step===2) {
        const bounds=img.getSize();
        report("Control crop: "+JSON.stringify(bounds));
        assertTest.ok(Math.abs(bounds.width-160)<=4 && Math.abs(bounds.height-80)<=4);
      } else assertTest.deepEqual(img.getSize(),{width:W,height:H});
      if(step===9)assertTest.ok(copied[0].equals(node_fs.readFileSync(output)));
      if(step===1){
        assertTest.ok(copied[0].equals(node_fs.readFileSync(output)));
        const a=img.toBitmap();
        let red=0; for(let i=0;i<a.length;i+=4) if(a[i+2]>190 && a[i+1]<90)red++;
        assertTest.ok(red>100,"annotation missing");
        report("Annotated PNG matches copied bytes, red pixels: "+red);
      }
    }
    report("PASS case "+step+": "+W+"x"+H+" copied="+copied.length+" saved="+saved.length);
    copied=[];saved=[];step++;
    if(step>18){report('DONE');electron.app.exit(0);return;}
    clipWindowLoaded=false;instance.reload();runInput();
  },40);
});
mainOn('clip_show',()=>{
  report("clip_show "+step);
  if(step===6) fail(Error("cancelled preview became visible"));
  if((step===7||step===8))return;
  setTimeout(async()=>{
    if(step===0){
      for(let n=0;n<35 && (!lastImage||lastImage.toBitmap()[4*(2560*350+300)+3]<245);n++)
        await new Promise(r=>setTimeout(r,24));
      const page=lastImage;
      assertTest.ok(page,'No offscreen frame');
      const size=page.getSize(),buf=page.toBitmap({scaleFactor:1.25});
      report("Frame "+JSON.stringify([size,buf.length,page.getScaleFactors(),electron.screen.getPrimaryDisplay().scaleFactor]));
      const scale=Math.sqrt(buf.length/(size.width*size.height*4));
      const row=Math.round(size.width*scale);
      let bad=0;
      for(let x=500;x<1500;x++)if(Math.abs(buf[(350*row+x)*4]-(x%2?212:0))>5)bad++;
      report("DPI sample: "+row+" px wide, mismatches="+bad+"/1000");
      report("Border: "+JSON.stringify([0,1,2,3,4,2557,2558,2559].map(x=>buf[(350*row+x)*4])));
      assertTest.deepEqual([0,1,2,2557,2558,2559].map(x=>buf[(350*row+x)*4]),[255,255,212,212,255,255]);
      assertTest.equal(row,2560);assertTest.equal(bad,0);
    }
    mainSend(instance.webContents,'test_run',[step]);
  },150);
});
let lastImage;
electron.app.whenReady().then(()=>{
  instance=new electron.BrowserWindow({width:2048,height:1152,show:false,skipTaskbar:true,frame:false,
    transparent:true,enableLargerThanScreen:true,useContentSize:true,webPreferences:{
      backgroundThrottling:false,nodeIntegration:true,contextIsolation:false,offscreen:true,zoomFactor:1.25
    }});
  instance.setContentSize(2560,1440);
  const wc=instance.webContents;
  clipWindow=instance;
  wc.on('paint',(_ev,_rect,image)=>{lastImage=image});
  wc.on('console-message',d=>{report("renderer: "+d.message.slice(0,280))});
  runInput=async()=>{
    const got=await getClipWin();
    assertTest.equal(got,instance);
    report('Loaded '+step);
    if(step===0) {
      await new Promise(r=>setTimeout(r,180));
      if(lastImage) {
        const buf=lastImage.toBitmap({scaleFactor:1.25});
        report("Pre-rendered frame: "+JSON.stringify([0,1,2,3,4,100,2557,2558,2559].map(x=>Array.from(buf.subarray((350*2560+x)*4,(350*2560+x+1)*4)))));
      }
    }
    const disp={id:3,bounds:{x:0,y:0,width:2048,height:1152},scaleFactor:1.25};
    disp.workArea={...disp.bounds,height:1104};
    if(step===9) {
      disp.bounds.x=-2048;
      disp.workArea={x:-1984,y:0,width:1984,height:1152};
    }
    if(step===10) disp.workArea={x:0,y:48,width:2048,height:1104};
    mainSend(wc,"clip_init",[[disp],null,3,step===15?undefined:step===1||step===7||step===9?'save':'copy',process.pid,{x:120,y:120,test:step}]);
  };
  instance.loadFile(node_path.join(runPath,'out/renderer/capture.html'));
  runInput();
});
`;
const fakeFrame=String.raw`
  console.log("viewport",innerWidth,innerHeight,devicePixelRatio);
  const test=pointer.test;
  if(test>=4&&test<=8){
    const root=document.getElementById("es-quick-preview");
    const emit=(type,x,y)=>root.dispatchEvent(new MouseEvent(type,{clientX:x,clientY:y,button:0,buttons:type==="mouseup"?0:1,detail:1,bubbles:true,cancelable:true}));
    const key=k=>window.dispatchEvent(new KeyboardEvent("keydown",{key:k,code:k,bubbles:true,cancelable:true}));
    if(test===6) key("Escape");
    else {
      emit("mousedown",120,120);
      if(test===4||test===7){
        emit("mousemove",305,210);
        if(parseFloat(root.firstElementChild.style.width)<180) throw Error("drag missing in early frame");
        if(test===7)emit("mouseup",520,320);
      } else emit("mouseup",120,120);
      if(test===7) key("Enter");
      if(test===8) emit("dblclick",120,120);
    }
    await new Promise(r=>setTimeout(r,30));
  }
  const pix=new Uint8ClampedArray(2560*1440*4);
  new Uint32Array(pix.buffer).fill(0xffffffff);
  if(test===18)for(let y=52;y<252;y++)new Uint32Array(pix.buffer).fill(0xff919191,y*2560+45,y*2560+375);
  for(let y=110;y<190;y++) new Uint32Array(pix.buffer).fill(0xff111111,y*2560+100,y*2560+260);
  for(let y=300;y<400;y++) for(let x=400;x<1600;x+=2){
    const j=(y*2560+x)*4;pix[j]=pix[j+1]=pix[j+2]=0;
  }
  const wx={type:"normal",window:[],screen:[{..._displays[0],size:{width:2560,height:1440},
    capture:async()=>({toImageData:()=>new ImageData(pix,2560,1440)})}]};
`;
const rendererTest=String.raw`
renderOn("test_run",async([step])=>{
  const assert=require('node:assert/strict');
  const evt=(x,y,shift=false)=>({clientX:x,clientY:y,offsetX:x,offsetY:y,button:0,shiftKey:shift,detail:1,target:clipEl});
  const key=(type,k)=>document.body.dispatchEvent(new KeyboardEvent(type,{key:k,code:k,bubbles:true,cancelable:true}));
  try{
    assert.equal(devicePixelRatio,1.25);assert.equal(editorP.zoom,0.8);
    const frame=document.getElementById("es-quick-preview").firstElementChild;
    if(step===4||step===5) {
      if(step===4){
        assert.equal(selecting,true);
        clipEl.dispatchEvent(new MouseEvent("mouseup",{clientX:520,clientY:320,bubbles:true,button:0}));
      }
      assert.equal(snip.picked,true);
      assert.deepEqual(finalRect,step===4?[150,150,501,251]:[0,0,2560,1380]);
      assert.equal(getComputedStyle(frame).backgroundColor,"rgba(0, 0, 0, 0)");
      key("keydown","Enter");
      return;
    }
    assert.equal(toolBar.style.opacity,'0');
    assert.equal(clipEdge.el.childElementCount,0);
    assert.equal(document.elementFromPoint(120,120),clipEl);
    const press=(id)=>{const btn=document.querySelector('#es-dock [data-act="'+id+'"]');assert.ok(btn,id);btn.click();};
    const wheel=(deltaY,deltaX=0)=>clipEl.dispatchEvent(new WheelEvent("wheel",{deltaY,deltaX,shiftKey:true,clientX:120,clientY:120,bubbles:true,cancelable:true}));
    const arrow=(key,mods={})=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key,code:key,bubbles:true,cancelable:true,...mods}));
    const fixed=()=>assert.deepEqual([editorP.x,editorP.y,editorP.zoom],[0,0,0.8],"canvas shifted");
    if(step===16){
      snip.windows=[{z:9,r:[10,10,600,420]},{z:8,r:[0,0,320,270]}];
      edgeState="done";
      for(const [x,y,width,height] of [[90,100,160,80],[88,98,164,84],[100,78,175,100],[42,50,320,190],[390,115,112,58]])edgeRect.push({x,y,width,height,type:"image"});
      key("keydown","Shift");
      assert.deepEqual(snip.target,[90,100,160,80]);
      wheel(-100);fixed();
      assert.deepEqual(snip.target,[42,50,320,190],"Skip duplicate and overlapping edges");
      wheel(-100);assert.deepEqual(snip.target,[10,10,600,420]);
      wheel(-100);wheel(-100);assert.deepEqual(snip.target,[0,0,2560,1380]);
      wheel(100);wheel(0,100);assert.deepEqual(snip.target,[42,50,320,190]);
      document.onmousemove(evt(121,120,true));
      await new Promise(r=>requestAnimationFrame(()=>r()));
      assert.deepEqual(snip.target,[42,50,320,190],"Chosen level reset on mouse jitter");
      assert.equal(clipEdge.el.childElementCount,1);
      clipEl.onmousedown(evt(121,120,true));document.onmouseup(evt(121,120,true));
      assert.deepEqual(finalRect,[42,50,320,190],"Click must lock the highlighted ancestor");
      fixed();key('keyup','Shift');key('keydown','Enter');return;
    }
    if(step===17){
      document.onmousemove(evt(100,80));arrow("ArrowLeft");fixed();
      clipEl.onmousedown(evt(120,120));document.onmouseup(evt(520,320));
      document.onmousemove(evt(750,750));await new Promise(r=>requestAnimationFrame(()=>r()));
      arrow("ArrowRight");arrow("ArrowDown",{shiftKey:true});fixed();
      assert.deepEqual(finalRect,[151,160,501,251],"Move selection from outside");
      document.onmousemove({...evt(520,200),offsetX:650,offsetY:250});
      await new Promise(r=>requestAnimationFrame(()=>r()));
      arrow("ArrowRight",{ctrlKey:true});fixed();
      assert.deepEqual(finalRect,[151,160,506,251],"Resize the highlighted edge");
      document.onmousemove(evt(900,800));await new Promise(r=>requestAnimationFrame(()=>r()));
      for(let n=0;n<6;n++)arrow("ArrowLeft",{ctrlKey:true,shiftKey:true});
      assert.deepEqual(finalRect,[0,160,506,251],"Moving against the screen edge shrank the crop");
      fixed();key('keydown','Enter');return;
    }
    if(step===18){
      snip.windows=[{z:1,r:[0,0,900,700]}];
      key('keydown','Shift');
      for(let i=0;i<110 && edgeState!=='done';i++)await new Promise(r=>setTimeout(r,20));
      assert.equal(edgeState,"done");
      const levels=[snip.target];
      for(let n=0;n<3;n++){wheel(-100);levels.push(snip.target);}
      renderSend("test_report",["Real nested borders "+JSON.stringify(levels)]);
      assert.ok(Math.abs(levels[0][2]-160)<6);
      assert.ok(Math.abs(levels[1][2]-330)<6);
      assert.equal(levels[2][2],900);
      assert.deepEqual(levels[3],[0,0,2560,1380]);
      wheel(100);wheel(100);wheel(100);wheel(100);assert.deepEqual(snip.target,levels[0]);
      wheel(-100);key('keyup','Shift');assert.equal(snip.target,null);
      key('keydown','Shift');assert.deepEqual(snip.target,levels[0]);
      fixed();key('keyup','Shift');toolsX.close.f();return;
    }
    if(step===9||step===10){
      assert.deepEqual(finalRect,step===9?[80,0,2480,1440]:[0,60,2560,1380]);
      key('keydown','Enter');return;
    }
    if(step===11){
      clipEl.onmousedown(evt(440,1070));document.onmouseup(evt(640,1150));
      assert.deepEqual(finalRect,[550,1338,251,101]);
      press('ok');return;
    }
    if(step===12){
      clipEl.onmousedown(evt(470,330));document.onmouseup(evt(1010,630));
      assert.equal(document.querySelectorAll("#es-quick-preview .es-grip").length,8);
      await new Promise(r=>setTimeout(r,70));
      const bar=document.querySelector('#es-dock').getBoundingClientRect();
      assert.ok(bar.width>340 && bar.height<=46 && bar.top>=630);
      for(const [id,main,kind] of [['rect','shape','rect'],['arrow','shape','arrow'],['text','shape','text'],['pixelate','filter','pixelate'],['pen','draw','free']]){
        press(id);
        assert.equal(nowType,main);
        assert.equal(main==='shape'?shape:main==='draw'?mode:willFilter,kind);
        assert.ok(document.querySelector('#es-dock [data-act="'+id+'"]').getAttribute("aria-pressed")==="true");
      }
      press('pen'); assert.equal(drawingMode,false);
      const pos=(x,y)=>({...evt(x,y),offsetX:Math.round(x*1.25),offsetY:Math.round(y*1.25)});
      clipEl.onmousedown(pos(690,440));
      assert.ok(moving,"moving crop");
      renderClip(pos(730,470));
      document.onmouseup(pos(730,470));
      assert.ok(document.getElementById("es-dock").getBoundingClientRect().width>340,"Toolbar lost after moving crop");
      const [x,y,w,h]=finalRect;
      const nearCorner=pos((x+w+2)/1.25,(y+h+2)/1.25);
      clipEl.onmousedown(nearCorner);
      assert.ok(moving,"dragging the outer edge of a resize handle should resize");
      renderClip(pos(1060,680));document.onmouseup(pos(1060,680));
      assert.equal(finalRect[0],x);
      assert.ok(finalRect[2]>w);
      press("rect");
      const upper=fabricCanvas.upperCanvasEl;
      const paint=(node,type,x,y)=>node.dispatchEvent(new MouseEvent(type,{clientX:x,clientY:y,buttons:type==="mouseup"?0:1,button:0,bubbles:true,cancelable:true,view:window}));
      paint(upper,"mousedown",610,465);paint(document,"mousemove",790,563);paint(document,"mouseup",790,563);
      const object=fabricCanvas.getActiveObject();
      assert.equal(object?.形状,"rect");
      assert.equal(object.fill,"#00000000");
      document.querySelector('#es-panel [data-ink="#0084ef"]').click();
      assert.equal(object.stroke,"#0084ef");
      document.querySelector('#es-panel [data-value="5"]').click();
      assert.equal(object.strokeWidth,5);
      press("more");assert.notEqual(getComputedStyle(toolBar).display,"none");
      document.querySelector("#es-back").click();assert.ok(!document.querySelector("#es-dock").hidden);
      press("pixelate");paint(upper,"mousedown",830,475);paint(document,"mousemove",935,540);paint(document,"mouseup",935,540);
      assert.ok(fabricCanvas.getActiveObject()?.filters?.some(f=>f?.type==="Pixelate"),"mosaic filter was not applied");
      renderSend("test_report",["PASS grip resizing, toolbar restoration, real drawing, width, color, switch to full editor, mosaic"]);
      press('close');return;
    }
    if(step===13){
      clipEl.onmousedown(evt(120,120));document.onmouseup(evt(520,320));
      const a = new KeyboardEvent("keydown",{key:"a",code:"KeyA",ctrlKey:true,keyCode:65,which:65,bubbles:true});
      document.body.dispatchEvent(a);
      assert.deepEqual(finalRect,[0,0,2560,1380]);
      key('keydown','Enter');return;
    }
    if(step===14||step===15){
      snip.windows=[];
      clipEl.onmousedown(evt(700,660,step===14));document.onmouseup(evt(700,660,step===14));
      assert.deepEqual(finalRect,[0,0,2560,1380],"Tray and desktop selections must also exclude the taskbar");
      press("ok");return;
    }
    if(step===3){document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",code:"Escape",keyCode:27,bubbles:true}));return;}
    if(step===2){
      snip.windows=[{z:2,r:[0,0,900,700]},{z:1,r:[0,0,300,300]}];
      key('keydown','Shift');assert.equal(clipEdge.el.childElementCount,1);
      for(let i=0;i<90 && edgeState!=='done';i++) await new Promise(r=>setTimeout(r,20));
      assert.equal(edgeState,'done');
      assert.equal(clipEdge.el.childElementCount,1);
      renderSend('test_report',["Detected target: "+JSON.stringify(snip.target)]);
      assert.equal(getComputedStyle(frame).backgroundColor,"rgba(0, 0, 0, 0)");
      assert.ok(Math.abs(parseFloat(frame.style.width)-130)<4);
      key('keyup','Shift');assert.equal(clipEdge.el.childElementCount,0);
      assert.equal(frame.getBoundingClientRect().width,2048);
      key('keydown','Shift');
    }
    clipEl.onmousedown(evt(120,120,step===2));
    document.onmouseup(step===1?evt(520,320):evt(120,120,step===2));
    assert.equal(snip.picked,true);assert.equal(clipEdge.el.childElementCount,0);
    assert.notEqual(toolBar.style.opacity,'0');
    assert.notEqual(getComputedStyle(drawBar).pointerEvents,'none');
    const target=step===0?[0,0,2560,1380]:step===1?[150,150,501,251]:[100,110,160,80];
    if(step!==2)assert.deepEqual(finalRect,target);
    await new Promise(r=>setTimeout(r,40));
    assert.notEqual(document.documentElement.style.display,'none');
    if(step===1){
      const rect=new (M.getClass("Rect"))({left:210,top:200,width:75,height:40,fill:"#ff0000"});
      fabricCanvas.add(rect);fabricCanvas.renderAll();
    }
    if(step===2)clipEl.ondblclick();
    else key('keydown','Enter');
  }catch(err){renderSend('test_fail',[err.stack]);}
});
`;
const inClip=read(clipFile),call='const wx = await screenShots(_displays, imgBuffer, 识别窗口);';
const html=path.join(assets,'../capture.html');
const hook='<script id="testlog">window.addEventListener("error",e=>console.error(e.message+" "+e.error?.stack));window.addEventListener("unhandledrejection",e=>console.error(String(e.reason?.stack)))</script>';
if (!fs.readFileSync(html,'utf8').includes('id="testlog"'))fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace('<head>','<head>'+hook));
assert.equal(inClip.split(call).length,2);
fs.writeFileSync(path.join(appDir,'out/main/main.js'),pre+readiness+'\nlet runInput;\n'+mainTest);
fs.writeFileSync(path.join(assets,clipFile),inClip.replace(call,()=>fakeFrame)+'\n'+rendererTest);
fs.writeFileSync(path.join(assets,screenFile),read(screenFile));
