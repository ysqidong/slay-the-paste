module.exports=function({replace,between,after,before}){
 between("const [codec, isDeAcc, isEnAcc] = (() => {","const decoderVideoConfig = {",[
 'const compatCodec=codecMap.get("vp8")||codecMap.get("vp9")||codecMap.values().next().value;',
 'const codec=compatCodec.codec, isEnAcc=false, isDeAcc=false;',
 'const stableCodec=codec==="vp8"||codec.startsWith("vp09");'
 ].join('\n')+'\n');
 after('const decoderVideoConfig = {','  colorSpace:{primaries:"bt709",transfer:"iec61966-2-1",matrix:"smpte170m",fullRange:false},');
 replace('new OffscreenCanvas(frame2.codedWidth, frame2.codedHeight)','new OffscreenCanvas(frame2.displayWidth, frame2.displayHeight)');
 replace('    }).sv(baseCodec);\n    el.add(codec2);\n    return el.bindGet(() => ({\n      codec: codec2.gv\n    })).bindSet((v2) => {\n      codec2.sv(v2.codec);\n    });\n  })(),\n  webm:', '    }).sv(codecMap.has("vp9")?"vp9":codecMap.has("avc")?"avc":"av1");\n    el.add(codec2);\n    return el.bindGet(() => ({\n      codec: codec2.gv\n    })).bindSet((v2) => {\n      codec2.sv(v2.codec);\n    });\n  })(),\n  webm:');
 replace('    frame2.codedWidth,\n    frame2.codedHeight,','    frame2.displayWidth,\n    frame2.displayHeight,');
 replace('hardwareAcceleration: isDeAcc ? "prefer-hardware" : "no-preference"','hardwareAcceleration: stableCodec ? "prefer-software" : "no-preference"');
 replace('hardwareAcceleration: isEnAcc ? "prefer-hardware" : "no-preference"','hardwareAcceleration: stableCodec ? "prefer-software" : "no-preference"');
 replace('hardwareAcceleration: c.isEnAcc ? "prefer-hardware" : "no-preference",','hardwareAcceleration: c.codec==="vp8"||c.codec.startsWith("vp09") ? "prefer-software" : "no-preference",');
 replace("  if (!stream) return;\n  audioCapture.setSourceId(sourceId);",[
 '  if(!stream || !stream.getVideoTracks().length){',
 '    stream?.getTracks().forEach(track=>track.stop());',
 '    renderSend("snap_record_failed",[]);return;',
 '  }',
 '  audioCapture.setSourceId(sourceId);'
 ].join('\n'));
 after('  const { sourceId, fixed } = await initPromise.promise;',[
 '  if(fixed?.windowSource && !/^window:[0-9]+:/.test(sourceId)){renderSend("snap_record_failed",[]);return;}'
 ].join('\n'));
 between('  const videoWidth = videoTrack.getSettings().width ?? screen.width;', '  encoder2.configure({\n    ...encoderVideoConfig,\n    width: videoWidth,',[
 '  const originalW=videoTrack.getSettings().width||screen.width, originalH=videoTrack.getSettings().height||screen.height;',
 '  const region=fixed&&!fixed.windowSource?fixed.rect:null;',
 '  const even=n=>Math.max(2,2*Math.floor(n/2));',
 '  const videoWidth=even(region?originalW*region[2]/fixed.w:originalW);',
 '  const videoHeight=even(region?originalH*region[3]/fixed.h:originalH);',
 '  const rgbSurface=new OffscreenCanvas(videoWidth,videoHeight);',
 '  const rgb=rgbSurface.getContext("2d",{alpha:false,willReadFrequently:true,colorSpace:"srgb"});',
 '  function screenFrame(input){',
 '    const w=input.displayWidth,h=input.displayHeight;',
 '    if(region){',
 '      const [x,y,rw,rh]=region;',
 '      rgb.drawImage(input,x*w/fixed.w,y*h/fixed.h,rw*w/fixed.w,rh*h/fixed.h,0,0,videoWidth,videoHeight);',
 '    }else{',
 '      const scale=Math.min(videoWidth/w,videoHeight/h);',
 '      const dw=Math.round(w*scale),dh=Math.round(h*scale);',
 '      if(dw!==videoWidth||dh!==videoHeight){rgb.fillStyle="#12151a";rgb.fillRect(0,0,videoWidth,videoHeight);}',
 '      rgb.drawImage(input,Math.floor((videoWidth-dw)/2),Math.floor((videoHeight-dh)/2),dw,dh);',
 '    }',
 '    return new VideoFrame(rgbSurface,{timestamp:input.timestamp,alpha:"discard"});',
 '  }',''
 ].join('\n'));
 replace('  const fixedRect = fixed ? toVideoRect(fixed.rect, fixed.w, fixed.h) : null;','  const fixedRect = fixed ? {x:0,y:0,w:videoWidth,h:videoHeight} : null;');
 replace('    reader.cancel();\n    if (fixed) renderSend("recordStop", []);',[
 '    reader.cancel().catch(()=>{});videoTrack.stop();',
 '    if (fixed) renderSend("recordStop", []);'
 ].join('\n'));
 after('    await encoder2.flush();\n    encoder2.close();\n    srcAudio = await audioStop2;', '    if(!encodedChunks.length){renderSend("snap_record_failed",[]);return;}');
 replace('    if (done) break;\n    audioCapture.noteVideoTs(videoFrame.timestamp);','    if (done){if(fixed)stopRecord();break;}\n    audioCapture.noteVideoTs(videoFrame.timestamp);');
 replace('      encoder2.encode(videoFrame, {\n        keyFrame: encodedI % frameLength === 0\n      });\n      encodedI++;\n      videoFrame.close();',[
 '      let prepared;',
 '      try{',
 '        prepared=screenFrame(videoFrame);',
 '        encoder2.encode(prepared,{keyFrame:encodedI%frameLength===0});',
 '        encodedI++;',
 '      }catch{renderSend("snap_record_failed",[]);break;}',
 '      finally{prepared?.close();videoFrame.close();}'
 ].join('\n'));
 before('  let lastTime = performance.now();\n  let encodedI = 0;', '  if(fixed)videoTrack.addEventListener("ended",()=>stopRecord(),{once:true});');
 replace('  const ctx = canvas2.getContext("2d");\n  const clip = frameX.rect;', '  const ctx = canvas2.getContext("2d",{willReadFrequently:true,alpha:false,colorSpace:"srgb"});\n  const clip = frameX.rect;');
 replace('  const t2 = renderFrameX(frame2, frameX);\n  const canvas2 = t2.canvas;\n  const nFrame = new VideoFrame(canvas2, {\n    timestamp: frame2.timestamp\n  });','  const timestamp=frame2.timestamp;\n  const t2=renderFrameX(frame2,frameX);\n  const nFrame=new VideoFrame(t2.canvas,{timestamp,alpha:"discard"});');
 replace('        ...decoderVideoConfig,\n        codedWidth: outputV.width,','        ...decoderVideoConfig,\n        codec:codecMap.get(op.codec)?.codec||decoderVideoConfig.codec,\n        codedWidth: outputV.width,');
}
