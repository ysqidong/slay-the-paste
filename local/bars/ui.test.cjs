"use strict";
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
require("../recording/ui.test.cjs");
const out=path.join(process.argv[3],"resources/app/out");
const main=path.join(out,"main/main.js"),clip=path.join(out,"renderer/assets/clip-BQWEK11O.js");
let m=fs.readFileSync(main,"utf8"),s=fs.readFileSync(clip,"utf8");
function swap(src,a,b){assert.equal(src.split(a).length,2,a);return src.replace(a,()=>b);}
// The fixed pixels in the fixture have no relation to the tester's actual windows.
s=swap(s,"  if (snip.windows) return snip.windows;","  return snip.windows || [];");
m=swap(m,"[506,251],[0,0]][step];","[506,251],[0,0],[260,70],[510,350],[260,70],[510,350],[520,100],[260,70],[2560,1380],[0,0]][step];");
m=swap(m,"if(step>18)","if(step>26)");
m=swap(m,"  clipWindow=instance;",[
 '  clipWindow=instance;',
 '  const shiftNative=require("./selection/local-shift.node");',
 '  const h=Number(instance.getNativeWindowHandle().readBigUInt64LE(0));',
 '  assertTest.equal(shiftNative.begin(h),0);',
 '  assertTest.equal(shiftNative.pressed(),0);',
 '  assertTest.equal(shiftNative.finish(),0);',
 '  assertTest.equal(shiftNative.stop(),1);',
 '  report("PASS native Shift guard refuses the hidden capture window");',
 '  const wire=require("./shift-wire-test.node");',
 '  const E=require("node:events").EventEmitter;',
 '  const observed=[];',
 '  const sample=Object.assign(new E(),{',
 '   isDestroyed:()=>false,isFocused:()=>true,isVisible:()=>true,',
 '   getNativeWindowHandle:()=>instance.getNativeWindowHandle(),',
 '   hookWindowMessage:(msg,f)=>instance.hookWindowMessage(msg,f),',
 '   webContents:Object.assign(new E(),{isDestroyed:()=>false,send:(...args)=>observed.push(args)})',
 '  });',
 '  const probe=require("./selection/guard.cjs").create({ipcMain:new E(),app:new E()},()=>sample,',
 '   {stop:wire.stop,begin:h=>{const id=wire.pair(h);assertTest.equal(id,437);return id;}});',
 '  probe.begin(sample);',
 '  setTimeout(()=>{',
 '   try{',
 '    assertTest.deepEqual(observed,[["stp:shift",true],["stp:shift",false]]);',
 '    probe.clear();instance.unhookWindowMessage(0x8263);',
 '    report("PASS Windows registration and private Shift down/up through the hidden Electron window");',
 '   }catch(err){fail(err);}',
 '  },750);',
].join("\n"));
s=swap(s,"  if(test>=4&&test<=8){",[
 '  if(test===24){',
 '   const root=document.getElementById("es-quick-preview");',
 '   stpIPC.emit("stp:shift",{},true);',
 '   for(const type of ["mousedown","mouseup"])root.dispatchEvent(new MouseEvent(type,{clientX:120,clientY:120,button:0,buttons:type==="mouseup"?0:1,bubbles:true,cancelable:true}));',
 '   stpIPC.emit("stp:shift",{},false);',
 '  }',
 '  if(test>=4&&test<=8){'
].join("\n"));
s=swap(s,"    if(step===4||step===5) {",[
 '    if(step===24){',
 '     assert.ok(snip.picked&&!stpHeld);assert.deepEqual(finalRect,[100,120,260,70]);',
 '     stpIPC.emit("stp:shift",{},true);assert.equal(stpHeld,false);',
 '     key("keydown","Enter");return;',
 '    }',
 '    if(step===4||step===5) {'
].join("\n"));
s=swap(s,"  const wx={type:\"normal\",window:[],screen:",[
 '  if(test===16){', // This case injects artificial contours at (90,100), not the control used in test 2.
 '   const word=new Uint32Array(pix.buffer);word.fill(0xffffffff);',
 '   for(let y=100;y<180;y++)word.fill(0xff111111,y*2560+90,y*2560+250);',
 '  }',
 '  if(test>=19){',
 '   const word=new Uint32Array(pix.buffer);word.fill(0xfff8f8f8);',
 '   function block(x,y,w,h,c,r=0){for(let j=0;j<h;j++){const d=Math.max(0,r-1-Math.min(j,h-j-1)),pad=r?Math.round(r-Math.sqrt(r*r-d*d)):0;word.fill(c,(y+j)*2560+x+pad,(y+j)*2560+x+w-pad);}}',
 '   block(52,64,510,350,0xffececec,15);block(100,120,260,70,0xffe7e7e7,16);',
 '   for(let i=0;i<15;i++)block(130+10*i,142,6,14,0xff141414,1);',
 '  }',
 '  const wx={type:"normal",window:[],screen:'
].join("\n"));
s=swap(s,"    if(step===16){",[
 '    if(step>=19){',
 '     snip.windows=[{z:3,r:[0,0,1050,940]}];',
 '     snip.pointer={x:120,y:120};',
 '     if(step>=25){',
 '      stpIPC.emit("stp:shift",{},true);assert.ok(stpHeld&&snip.shift);',
 '      if(step===26){await closeWin();assert.ok(!stpHeld&&!stpShiftReady);return;}',
 '      stpIPC.emit("stp:shift",{},false);assert.ok(!stpHeld&&!snip.shift&&!snip.target);',
 '      clipEl.onmousedown(evt(120,120));document.onmouseup(evt(120,120));',
 '      assert.deepEqual(finalRect,[0,0,2560,1380]);key("keydown","Enter");return;',
 '     }',
 '     if(step===21||step===22)stpIPC.emit("stp:shift",{},true);',
 '     else if(step!==19)key("keydown","Shift");',
 '     if(step!==19){',
 '      assert.deepEqual(snip.target,[100,120,260,70]);',
 '      assert.equal(clipEdge.el.childElementCount,1);',
 '      if(step===20)wheel(-100);',
 '      if(step===22)clipEl.dispatchEvent(new WheelEvent("wheel",{deltaY:-100,shiftKey:false,clientX:120,clientY:120,bubbles:true,cancelable:true}));',
 '      if(step===22||step===21){',
 '       for(let i=0;i<120&&edgeState!=="done";i++)await new Promise(r=>setTimeout(r,15));',
 '       assert.equal(edgeState,"done");',
 '       assert.deepEqual(snip.target,step===21?[100,120,260,70]:[52,64,510,350]);',
 '      }',
 '     }',
 '     const held=step!==21&&step!==22;',
 '     clipEl.onmousedown(evt(120,120,held));',
 '     document.onmouseup(step===23?evt(535,199,true):evt(120,120,held));',
 '     assert.ok(snip.picked);assert.ok(!stpHeld&&!stpShiftReady);',
 '     const exp=step===23?[150,150,520,100]:step===20||step===22?[52,64,510,350]:[100,120,260,70];',
 '     assert.deepEqual(finalRect,exp);',
 '     stpIPC.emit("stp:shift",{},false);',
 '     key("keydown","Enter");return;',
 '    }',
 '    if(step===16){',
].join("\n"));
fs.writeFileSync(main,m);fs.writeFileSync(clip,s);
