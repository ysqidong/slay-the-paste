renderOn("test_run",async([step])=>{
 const assert=require("node:assert/strict");
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const root=()=>document.getElementById("es-recall");
 const displayed=async n=>{
   for(let t=0;t<120;t++){
     if(n===0?!root():Number(root()?.dataset.index)===n)return;
     await wait(10);
   }
   throw Error("expected history "+n+" step "+step+" visible "+root()?.dataset.index);
 };
 const key=(k,target=document.body)=>target.dispatchEvent(new KeyboardEvent("keydown",{key:k,code:k,bubbles:true,cancelable:true}));
 const right=target=>target.dispatchEvent(new MouseEvent("mousedown",{button:2,bubbles:true,cancelable:true}));
 const evt=(x,y)=>({clientX:x,clientY:y,offsetX:x,offsetY:y,button:0,shiftKey:false,detail:1,target:clipEl});
 try{
  if(step===5){
    await displayed(1);key(",");key(".");await wait(90);await displayed(1);key("Enter");return;
  }
  if(step===7){
    const text=document.createElement("textarea");document.body.append(text);key(",",text);
    assert.ok(!root());text.remove();key(",");await wait(120);await displayed(0);right(clipEl);return;
  }
  clipEl.onmousedown(evt(120,120));
  if(step===8){right(clipEl);return;}
  document.onmouseup(evt(step===2?400:520,320));
  if(step===10){
    key(".");await displayed(1);
    const canvas=root().querySelector("canvas");
    assert.ok(canvas.getBoundingClientRect().width>0 && root().getBoundingClientRect().width===innerWidth);
    canvas.dispatchEvent(new PointerEvent("pointerdown",{button:2,bubbles:true,cancelable:true}));
    right(document.body);
    assert.ok(quickPreview.cancelled);return;
  }
  if(step===1){right(toolBar);return;}
  if(step===3){
    fabricCanvas.add(new (M.getClass("Rect"))({left:210,top:200,width:75,height:40,fill:"#ff0000"}));
    fabricCanvas.renderAll();
  }
  if(step===4){
    const rect=[...finalRect];key(",");await displayed(1);key(",");await displayed(2);
    key(".");await displayed(1);key(".");await displayed(0);assert.deepEqual(finalRect,rect);
    key("，");key("，");await displayed(2);
  }
  if(step===6){
    key(",");await displayed(1);
    const click=id=>root().querySelector('[data-action="'+id+'"]').click();
    click("remove");click("cancel");await displayed(1);click("remove");click("yes");
    for(let n=0;n<100&&root().dataset.count!=="1";n++)await wait(10);
    assert.equal(root().dataset.count,"1");await displayed(1);
    click("clear");click("yes");await displayed(0);right(clipEl);return;
  }
  key("Enter");
 }catch(e){renderSend('test_fail',[e.stack]);}
});
