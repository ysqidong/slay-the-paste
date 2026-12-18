"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.argv[3],dir=path.join(root,"resources/app/out"),main=path.join(dir,"main/main.js"),clip=path.join(dir,"renderer/assets/clip-BQWEK11O.js");
assert.ok(path.basename(root).startsWith("eSearch-offscreen-"));
require("../mono/shapes-test.cjs");
let m=fs.readFileSync(main,"utf8"),c=fs.readFileSync(clip,"utf8");
function check(s,old,a){assert.equal(s.split(old).length,2,old);return s.replace(old,()=>a);}
m=check(m,'let lastImage;',String.raw`
electron.ipcMain.handle("rec:nv",()=>({ready:true,seconds:30,active:false}));
electron.ipcMain.handle("rec:windows",()=>[{name:"虚拟窗口",token:"fixture-token"}]);
electron.ipcMain.handle("rec:start",(ev,d)=>{
 report("mock action "+JSON.stringify(d));return {error:"mock "+d.action};
});
mainOn("record_preview",([box])=>{
 assertTest.ok(instance.webContents.isOffscreen()&&!instance.isVisible());
 const [l,t,w,h]=box.map(x=>Math.round(x*1.25));
 const img=lastImage.crop({x:l-9,y:t-9,width:w+18,height:h+18});
 node_fs.writeFileSync(node_path.join(profile,"record-preview.png"),img.toPNG());
});
let lastImage;`);
m=m.replace('Timeout")),19000','Timeout")),39000');
c=check(c,'      const group=document.querySelector("#es-dock [data-act=shapes]");',String.raw`
      press("record");
      const waitRec=()=>new Promise(r=>setTimeout(r,95));
      await waitRec();
      const pop=document.querySelector("#es-record-picker");
      assert.ok(pop);
      const rr=s=>pop.shadowRoot.querySelector(s);
      const bb=pop.getBoundingClientRect();
      assert.ok(bb.x>=0&&bb.y>=0&&bb.right<=innerWidth&&bb.bottom<=innerHeight);
      assert.equal(rr("#replay").textContent,"开启回录");
      assert.equal(rr("#mic").getAttribute("aria-pressed"),"false");
      assert.equal(rr("#system").getAttribute("aria-pressed"),"true");
      assert.equal(rr("[data-mode=area]").getAttribute("aria-pressed"),"true");
      renderSend("record_preview",[[bb.x,bb.y,bb.width,bb.height]]);await waitRec();
      rr("#mic").click();rr("#system").click();
      rr("#start").click();await waitRec();assert.equal(rr("#msg").textContent,"mock area");
      rr("[data-mode=window]").click();await waitRec();
      rr("main button").click();await waitRec();assert.equal(rr("#msg").textContent,"mock window");
      rr("[data-mode=full]").click();rr("#start").click();await waitRec();assert.equal(rr("#msg").textContent,"mock full");
      rr("#replay").click();await waitRec();assert.equal(rr("#msg").textContent,"mock enable");
      rr("#close").click();assert.ok(!document.querySelector("#es-record-picker"));
      renderSend("test_report",["PASS record menu, size, audio, simulated four-mode dispatch"]);
      const group=document.querySelector("#es-dock [data-act=shapes]");`);
fs.writeFileSync(main,m);fs.writeFileSync(clip,c);
