async function exerciseRight(target,stage){
 const assert=require('node:assert/strict');
 const delay=t=>new Promise(r=>setTimeout(r,t));
 const mouseOnly=stage===1 || stage===8, pointerOnly=stage===10;
 const emit=(type,el,buttons,button=2)=>{
   const Kind=type.startsWith("pointer")?PointerEvent:MouseEvent;
   const e=new Kind(type,{pointerId:5,pointerType:"mouse",button,buttons,bubbles:true,cancelable:true,clientX:9,clientY:10});
   el.dispatchEvent(e);
   assert.ok(e.defaultPrevented,type+" passed through at "+stage);
 };
 const visible=()=>{
   assert.notEqual(document.documentElement.style.display,"none","hidden before release");
   if(stage==="early")assert.ok(!document.getElementById("es-quick-preview").hidden,"early overlay gone");
   if(stage===10)assert.ok(document.getElementById("es-recall"),"history removed before release");
 };
 renderSend("button_state",[true]);
 if(!mouseOnly)emit("pointerdown",target,2);
 if(!pointerOnly)emit("mousedown",target,stage===8?3:2);
 visible();
 emit("contextmenu",target,2);
 if(stage===8)emit("mouseup",target,2,0);
 document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));
 await delay(stage===10?420:85);
 visible();
 renderSend("button_state",[false]);
 if(!mouseOnly)emit("pointerup",document.documentElement,0);
 if(!pointerOnly)emit("mouseup",document.body,stage===8?1:0);
 emit("contextmenu",document.body,0);
 emit("auxclick",document.body,0);
 renderSend("test_report",["PASS held/released "+stage]);
}
