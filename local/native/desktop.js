// Only expose this fast path for a single local desktop. Other callers
  // keep the existing native image and multi-monitor APIs.
  if (process.platform==="win32" && process.arch==="x64" &&
      screens.length===1 && displays?.length===1 && allScreens[0] &&
      displays[0].bounds.x===0 && displays[0].bounds.y===0) {
    const display=displays[0],monitor=screens[0];
    allScreens[0].captureDesktop=async()=>{
      try{
        const width=monitor.width(),height=monitor.height();
        if(monitor.x()!==0 || monitor.y()!==0 ||
           Math.abs(width-display.bounds.width*display.scaleFactor)>1 ||
           Math.abs(height-display.bounds.height*display.scaleFactor)>1)return null;
        const base=renderSendSync("runPath",[]);
        const backend=require(require("node:path").join(base,"out","renderer","assets","es-fast-grab-v1.node"));
        const result=await backend.capture(width,height);
        if(!(result instanceof ArrayBuffer) || result.byteLength!==width*height*4)return null;
        return new ImageData(new Uint8ClampedArray(result),width,height);
      }catch(fastFailure){return null;}
    };
  }
