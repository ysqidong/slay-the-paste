assertTest.ok(inspected,"the app closed the capture instead of keeping the selection");
   inspected=false;
   hiding=false;
   assertTest.equal(electron.BrowserWindow.getAllWindows().filter(x=>!x.isDestroyed()).length,1);
   assertTest.equal(textCopy,step===1?'OCR':'中文');textCopy="";
   assertTest.equal(requests,step===1?2:3);
   assertTest.equal(copied.length,1);
   assertTest.equal(saved.length,step===1?1:0);
   const img=electron.nativeImage.createFromBuffer(copied[0]);
   assertTest.deepEqual(img.getSize(),{width:651,height:401});
   const raw=img.toBitmap();
   if(step===1){
     assertTest.ok(copied[0].equals(node_fs.readFileSync(output)));
     const i=4*(125*651+125);assertTest.deepEqual([...raw.subarray(i,i+4)],[255,0,0,255]);
   }else{
     const i=4*(225*651+245);assertTest.deepEqual([...raw.subarray(i,i+4)],[255,255,255,255]);
   }
   report('PASS inline '+(step===1?'OCR, tabs, editing, save and copy':'translation, text copy, panel-free export'));
   copied=[];saved=[];
