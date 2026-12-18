window.addEventListener("unhandledrejection",e=>renderSend("test_fail",[String(e.reason?.stack||e.reason)]));
 const isWindow=sourceId.startsWith("window:");
 const fixture=document.createElement("canvas");
 fixture.width=isWindow?641:720;fixture.height=isWindow?361:400;
 const ctxTest=fixture.getContext('2d',{alpha:false,willReadFrequently:true});
 let frameNo=0;
 function drawTest(){
   for(let j=0;j<4;j++){
    ctxTest.fillStyle=["#ea2834","#2556dc","#d6d6d6","#262626"][j];
    ctxTest.fillRect(Math.floor(j*fixture.width/4),0,Math.ceil(fixture.width/4),fixture.height);
   }
   ctxTest.fillStyle="white";ctxTest.fillRect(frameNo++%450,7,15,4);
 }
 drawTest();
 const fixtureStream=fixture.captureStream(30);const timerTest=setInterval(drawTest,33);
 navigator.mediaDevices.getUserMedia=async opt=>{
   if(opt.audio||opt.video.mandatory.chromeMediaSourceId!==sourceId)throw Error("Wrong requested stream");
   return fixtureStream;
 };
 renderSend("test_report",["Codec "+JSON.stringify(encoderVideoConfig)+" "+sourceId]);
