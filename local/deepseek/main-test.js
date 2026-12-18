let hiding=false,recorded=false,requests=0,textCopy="";
const pause=n=>new Promise(r=>setTimeout(r,n));
mainOn('test_fail',([msg])=>fail(Error(msg)));
mainOn('test_report',([msg])=>report(msg));
mainOn('clip_hide',()=>{hiding=true;});
mainOn('windowIgnoreMouse',([on])=>{if(on)fail(Error('Overlay click-through used'));});
mainOn('test_finish',async()=>{
 assertTest.equal(hiding,true);assertTest.equal(longControlPhase,'running');
 if(step===4){await sendCaptureEvent(undefined,'save');await sendCaptureEvent(undefined,'copy');return;}
 await longControlWindow.webContents.executeJavaScript('document.querySelector("#lc_btn").click()');
});
async function fullScreen(){
 assertTest.equal(longCompactActive,false);assertTest.equal(longControlWindow,null);hiding=false;
 mainSend(instance.webContents,'test_finished',[]);
}
mainOn('clip_recordx',([data])=>{
 assertTest.deepEqual(data.rect,[150,150,651,401]);
 assertTest.equal(data.id,'3');recorded=true;
});
if(node_fs.existsSync(node_path.join(__dirname,'snip-vision.cjs'))){
 const api={key:"test",request:async(url,init)=>{
   try{
   const body=JSON.parse(init.body),content=body.messages[1].content;
   const crop=electron.nativeImage.createFromBuffer(Buffer.from(content[1].image_url.url.split(',')[1],'base64'));
   assertTest.deepEqual(crop.getSize(),{width:651,height:401});
   if(step===1){
    const buf=crop.toBitmap(),i=4*(60*651+65);
    assertTest.deepEqual([...buf.subarray(i,i+4)],[0,0,255,255]);
   }
   const label=content[0].text.includes('简体中文')?'中文':content[0].text.includes('英文')?'English':'OCR';
   requests++;
   const mock='data: '+JSON.stringify({choices:[{delta:{content:label},finish_reason:"stop"}]})+'\n\ndata: [DONE]\n\n';
   return await globalThis.fetch('data:text/event-stream,'+encodeURIComponent(mock));
   }catch(e){fail(e);throw e;}
 }};
 const testElectron={BrowserWindow:electron.BrowserWindow,ipcMain:electron.ipcMain,clipboard:{writeText:t=>{textCopy=t;}}};
 require('./snip-vision.cjs').install(testElectron,()=>clipWindow,{show:false,api});
}
mainOn('clip_close',()=>setTimeout(async()=>{
 if(step===0){
  assertTest.equal(hiding,false);assertTest.equal(copied.length,1);assertTest.equal(requests,0);
  const size=electron.nativeImage.createFromBuffer(copied[0]).getSize();
  assertTest.equal(size.width,651);assertTest.ok(size.height>=550 && size.height<=570);
  report('PASS long control, scroll, stop, edit and copy '+JSON.stringify(size));copied=[];
 }else if(step===1||step===2){
   const v=electron.BrowserWindow.getAllWindows().find(x=>x!==instance&&!x.isDestroyed());
   assertTest.ok(v,"result window missing");
   const read=js=>v.webContents.executeJavaScript(js);
   const check=async word=>{
    for(let i=0;i<65;i++){
      await pause(35);
      if(await read('document.querySelector("textarea")?.value')===word)return;
    }
    fail(Error(await read('[typeof window.vision,document.querySelector("#info")?.textContent,document.querySelector("#progress")?.textContent].join(",")')));
   };
   await check(step===1?'OCR':'中文');
   await read('document.querySelector("#copy").click()');
   for(let i=0;i<12&&textCopy==="";i++)await pause(25);
   assertTest.equal(textCopy,step===1?'OCR':'中文');textCopy="";
   if(step===1){
    await read("document.querySelector('[data-mode=en]').click()");await check('English');
    await read("document.querySelector('[data-mode=ocr]').click()");await check('OCR');
    assertTest.equal(requests,2);
   }
   report('PASS isolated crop + result window '+step);v.destroy();
 }else if(step===3){
   assertTest.equal(recorded,true);assertTest.equal(requests,3);
   report("PASS recording selection, no extra API requests");
 }else if(step===4){
   assertTest.equal(hiding,false);assertTest.equal(requests,3);
   report('PASS static frame, keyboard stop and repeated stop');
 }else{
   assertTest.equal(hiding,false);assertTest.equal(requests,3);
   report('PASS interrupted capture, retained first frame and released control');report('DONE');electron.app.exit(0);return;
 }
 step++;clipWindowLoaded=false;instance.reload();runInput();
},65));
mainOn('clip_show',()=>setTimeout(()=>mainSend(instance.webContents,'test_run',[step]),80));
