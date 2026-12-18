// Keep the hit-testable overlay alive until the button comes up. Windows
  // can deliver the up event to the desktop if the overlay goes away on down.
  let holdingRight=false, captureLost=false;
  function finishRight(){
    if(!holdingRight)return;
    holdingRight=false;
    leave();
    toolsX.close.f();
  }
  function right(e){
    if(holdingRight){
      eat(e);
      if((e.type==="pointerup" || e.type==="mouseup") && e.button===2){
        finishRight();
      }else if(e.type==="pointercancel" || e.type==="lostpointercapture"){
        captureLost=true;
      }else if((e.type==="pointermove" || e.type==="mousemove" || e.type==="pointerenter") &&
               (e.button===2 || captureLost) &&
               !(e.buttons & 2) && (e.pointerType==null || e.pointerType==="mouse")){
        // Chorded buttons may end via a move. This also recovers a release
        // outside the window after the OS took pointer capture away.
        finishRight();
      }else if(captureLost && e.type==="keydown" && e.key==="Escape"){
        finishRight();
      }
      return;
    }
    if((e.button!==2 && e.type!=="contextmenu") || longRunning || (ready && !snip.mode))return;
    eat(e);
    if(quickPreview.cancelled || snip.busy ||
       !(e.type==="pointerdown" || e.type==="mousedown" ||
         (e.type==="pointermove" && (e.buttons & 2))))return;
    holdingRight=true;
    if(e.pointerId!=null){
      try{document.documentElement.setPointerCapture(e.pointerId);}
      catch{captureLost=true;}
    }
  }
  for(const type of ["pointerdown","pointerup","pointermove","pointerenter","pointercancel",
    "lostpointercapture","mousedown","mouseup","mousemove","contextmenu","auxclick",
    "click","dblclick","wheel","keydown","keyup"]){
    window.addEventListener(type,right,{capture:true,passive:false});
  }
  window.addEventListener("blur",()=>{if(holdingRight)captureLost=true;},true);
