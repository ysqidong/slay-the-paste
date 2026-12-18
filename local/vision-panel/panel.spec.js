if(step===1||step===2){
     const mark=(pos,fill)=>{fabricCanvas.add(new (M.getClass("Rect"))({left:pos,top:pos,width:75,height:40,fill}));fabricCanvas.renderAll();};
     if(step===1)mark(210,"#ff0000");
     const host=()=>document.getElementById("es-vision-panel");
     const query=sel=>host()?.shadowRoot?.querySelector(sel);
     const wait=async f=>{for(let i=0;i<95&&!f();i++)await pause(18);assert.ok(f(),"Missing "+String(f));};
     const check=async word=>wait(()=>query('textarea')?.value===word);
     press(step===1?'ocr':'translate');
     if(step===1)press('ocr');
     await wait(()=>host()&&!host().hidden);
     assert.deepEqual(finalRect,[150,150,651,401]);
     assert.ok(snip.picked&&!snip.busy&&!quickPreview.cancelled);
     const rect=()=>host().getBoundingClientRect();
     assert.ok(rect().left>640&&rect().right<=innerWidth&&rect().top>=0&&rect().bottom<=innerHeight);
     if(step===1)mark(270,"#0000ff");
     const result=step===1?'OCR':'中文';
     await check(result);
     if(step===1){
       await pause(70);
       assert.equal(document.elementFromPoint(rect().left+25,rect().top+22),host());
       clipEl.dispatchEvent(new PointerEvent("pointerdown",{button:0,pointerId:7,bubbles:true}));
       assert.equal(host().style.pointerEvents,"none");
       document.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}));
       assert.equal(host().style.pointerEvents,"auto");
       const box=rect();renderSend("panel_view",[box.left,box.top,box.width,box.height]);
       await pause(140);
     }
     assert.equal(document.querySelectorAll('#es-vision-panel').length,1);
     assert.equal(document.querySelector('#es-dock').hidden,false);
     query('textarea').focus();
     query('textarea').dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",code:"ArrowRight",composed:true,bubbles:true,cancelable:true}));
     assert.deepEqual(finalRect,[150,150,651,401]);
     query('#copy').click();await wait(()=>query('#copy')?.textContent.includes("已复制"));
     query('#fold').click();await pause(35);assert.ok(rect().height<60);
     query('#fold').click();await pause(35);assert.ok(rect().height>180);
     if(step===1){
       query('[data-mode=en]').click();await check("English");
       query('[data-mode=ocr]').click();await check("OCR");
       query('#dismiss').click();await pause(30);assert.ok(!host()||host().hidden);
       assert.ok(snip.picked&&!quickPreview.cancelled);
       assert.equal(fabricCanvas.size(),2);
     }else{
       const saved=finalRect;
       finalRect=[1600,190,600,480];quickPreview.sync();await pause(65);
       assert.ok(rect().right<1280,'left placement');
       finalRect=[0,0,2430,230];quickPreview.sync();await pause(80);
       assert.ok(rect().top>184,'below wide selection');
       finalRect=[0,1070,2530,320];quickPreview.sync();await pause(80);
       assert.ok(rect().bottom<856,'above wide selection');
       finalRect=[120,120,8,8];quickPreview.sync();await pause(80);
       assert.ok(rect().left>102&&rect().right<=innerWidth);
       const toolbar=document.querySelector('#es-dock').getBoundingClientRect();
       const box=rect();
       assert.ok(toolbar.bottom<box.top||toolbar.top>box.bottom||toolbar.right<box.left||toolbar.left>box.right,'toolbar overlap');
       finalRect=[0,0,2560,1380];quickPreview.sync();await pause(65);
       assert.ok(rect().right<=innerWidth&&rect().top>=0&&rect().bottom<innerHeight);
       finalRect=saved;quickPreview.sync();await pause(65);
       assert.deepEqual(finalRect,[150,150,651,401]);
     }
     renderSend("panel_inspected",[]);
     document.body.dispatchEvent(new KeyboardEvent('keydown',{key:"Enter",code:"Enter",bubbles:true,cancelable:true}));
     return;
   }
