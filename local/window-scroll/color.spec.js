clearInterval(timerTest);
    const testAssert=require("node:assert/strict");
    const pixels=(video,w0,h0)=>{
      const c=document.createElement("canvas");c.width=w0;c.height=h0;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(video,0,0,w0,h0);
      const colors=[1,3,5,7].map(p=>Array.from(ctx.getImageData(Math.floor(p*w0/8),Math.floor(h0/2),1,1).data).slice(0,3));
      renderSend("test_report",["Frame "+w0+"x"+h0+" "+JSON.stringify(colors)]);
      const answers=[[234,40,52],[37,86,220],[214,214,214],[38,38,38]];
      for(let i=0;i<4;i++)for(let j=0;j<3;j++)
       testAssert.ok(Math.abs(colors[i][j]-answers[i][j])<25,"Color mismatch "+JSON.stringify(colors[i]));
      testAssert.deepEqual([w0,h0],[640,360]);
    };
    testAssert.ok(transformCs.length>2);
    const preview=await fetchFrame(mainFrameGet,0);
    pixels(preview,preview.width,preview.height);
    await saveGif({dither:"none"});
    const gif=await createImageBitmap(new Blob([require("node:fs").readFileSync(getSavePath("gif"))],{type:"image/gif"}));
    pixels(gif,gif.width,gif.height);gif.close();
    renderSend("test_report",["PASS GIF "+sourceId]);
    await saveWebm({codec:"vp8"});
    for(const ext of ["webm","mp4"]){
    if(ext==="mp4"){
      testAssert.equal(exportConfigEls.mp4.gv.codec,"vp9");
      await saveMp4({codec:exportConfigEls.mp4.gv.codec});
    }
    const bytes=require("node:fs").readFileSync(getSavePath(ext));
    const media=document.createElement("video");media.muted=true;
    await new Promise((yes,no)=>{media.onloadeddata=yes;media.onerror=()=>no(Error("Cannot open "+ext));media.src=URL.createObjectURL(new Blob([bytes],{type:"video/"+ext}));});
    await new Promise((yes,no)=>{media.onseeked=yes;media.onerror=()=>no(Error("Cannot seek WebM"));media.currentTime=.1;});
    await new Promise(r=>setTimeout(r,120));
    pixels(media,media.videoWidth,media.videoHeight);
    renderSend("test_report",["PASS preview and exported "+ext+" "+sourceId]);
    }
    renderSend("test_done",[]);
