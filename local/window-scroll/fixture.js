let wheelCount=0,checkedWindow=false;
const wheelNative=require("./snap-scroll.node");
assertTest.equal(wheelNative.begin(100000,0),false);assertTest.equal(wheelNative.step(),false);
report("PASS native loader, rejected invalid anchor");
const winPicker=require("./snap-record.cjs");
const stubDesktop={ipcMain:electron.ipcMain,BrowserWindow:electron.BrowserWindow,desktopCapturer:{
 getSources:async()=>[{id:'window:42:0',name:'Fixture <test>'},{id:'screen:99:0',name:'not allowed'}]
}};
winPicker.install(stubDesktop,()=>({webContents:instance.webContents,isDestroyed:()=>false,isVisible:()=>true}),(fixed,id)=>{
 assertTest.equal(id,"window:42:0");assertTest.ok(fixed.windowSource);
 checkedWindow=true;
 report('PASS selected app window source without desktop fallback');
},()=>false);
async function checkWindowBar(){
 let finished=false;
 const bar=winPicker.control(electron,instance,(_,key,args)=>{if(key==="recordState"&&args[0]==="stop")finished=true;},false);
 await new Promise(r=>bar.webContents.once('did-finish-load',r));
 assertTest.equal(bar.isVisible(),false);
 mainSend(bar.webContents,"recordTime",["0:03"]);
 await pause(100);
 assertTest.equal(await bar.webContents.executeJavaScript('document.getElementById("timer").textContent'),'0:03');
 await bar.webContents.executeJavaScript('document.querySelector("button").click()');
 await pause(60);assertTest.ok(finished);
 bar.destroy();report("PASS recording indicator, timer and stop");
}
async function inspectGuide(control){
 const guide=electron.BrowserWindow.getAllWindows().find(x=>x!==control&&x!==instance&&!x.isDestroyed());
 assertTest.ok(guide && !guide.isVisible());
 for(let i=0;i<40&&!guide.isDestroyed()&&guide.webContents.isLoading();i++)await pause(15);
 await pause(35);
 if(guide.isDestroyed())return;
 const ready=await guide.webContents.executeJavaScript('document.body.style.boxShadow.includes("inset")');
 assertTest.ok(ready,"guide border not rendered");
 report("PASS guide border active, step "+step);
 if(step===0){
   await guide.webContents.executeJavaScript('window.dispatchEvent(new MouseEvent("mouseup",{button:0,clientX:120,clientY:90,bubbles:true}))');
 }
}
