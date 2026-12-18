renderOn("test_run",async([step])=>{
 const assert=require("node:assert/strict");
 const evt=(x,y)=>({clientX:x,clientY:y,offsetX:x,offsetY:y,button:0,shiftKey:false,detail:1,target:clipEl});
 const press=id=>{const btn=document.querySelector('#es-dock [data-act="'+id+'"]');assert.ok(btn,id);btn.click();};
 const pause=n=>new Promise(r=>setTimeout(r,n));
 try{
   clipEl.onmousedown(evt(120,120));document.onmouseup(evt(640,440));
   assert.deepEqual(finalRect,[150,150,651,401]);
   assert.ok(!document.querySelector('#es-dock [data-act=more]'),"unused toolbar still enabled");
   assert.ok(!document.querySelector('#es-dock [data-act=ding]'));
   if(step===1){
     fabricCanvas.add(new (M.getClass("Rect"))({left:210,top:200,width:75,height:40,fill:"#ff0000"}));
     fabricCanvas.renderAll();press('ocr');press('ocr');return;
   }
   if(step===2){press('translate');return;}
   if(step===3){press('record');return;}
   const pixels=new Uint32Array(2560*1650);
   let seed=231;
   for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels[i]=0xff000000|(seed>>>8);
   }
   const image=dy=>new ImageData(new Uint8ClampedArray(pixels.buffer,dy*2560*4,2560*1440*4),2560,1440);
   const capture=getNowScreen();let count=0;
   screenShotCache.set(nowScreenId,image(0));capture.captureDesktop=async()=>image(step===0?Math.min(160,80*++count):0);
   capture.capture=()=>{throw Error('Unexpected fallback');};
   if(step===5)capture.captureDesktop=async()=>null;
   renderOn('test_finished',async()=>{
     try{
       assert.ok(!longRunning&&!longCompact&&!longClipTime&&snip.picked);
       assert.ok(!document.querySelector('#es-dock').hidden);
       if(step===5)assert.ok(snipLongWarning.includes("中断"));
       const out=getClipPhoto();
       assert.equal(out.width,651);assert.ok(step===0?out.height>=550:out.height===401,"Height "+out.height);
       const sample=new Uint32Array(out.getContext("2d").getImageData(0,0,651,out.height).data.buffer);
       for(let y=0;y<out.height;y++)assert.equal(sample[y*651+67],pixels[(y+150)*2560+217],"wrong row "+y);
       press(step===0?'ok':'close');
     }catch(e){renderSend('test_fail',[e.stack]);}
   });
   press("long");
   for(let i=0;i<85&&!longCompactStarted;i++)await pause(40);
   assert.ok(longCompactStarted && longRunning && !uIOhook,"longshot didn't start");
   if(step===5)return;
   await pause(step===0?1210:70);
   renderSend('test_finish',[]);
 }catch(e){renderSend('test_fail',[e.stack]);}
});
