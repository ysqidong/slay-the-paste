// Run as main.js in a disposable copy of the built app with a fresh --user-data-dir.
"use strict";
const e=require("electron"),{app}=e,path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const dir=app.getPath("userData");
assert.ok(path.basename(dir).startsWith("offline-key-test-")&&!process.env.DEEPSEEK_API_KEY);
const log=s=>fs.appendFileSync(path.join(dir,"test.txt"),s+"\n");
const fail=err=>{log("FAIL "+err.stack);app.exit(1);};
process.on("uncaughtException",fail);process.on("unhandledRejection",fail);
setTimeout(()=>fail(new Error("timeout")),18000);
app.on("window-all-closed",()=>{});
app.whenReady().then(async()=>{
 let win;
 class Hidden extends e.BrowserWindow{
  constructor(opts){super({...opts,show:false,webPreferences:{...opts.webPreferences,offscreen:true,backgroundThrottling:false}});win=this;}
  show(){} focus(){}
 }
 const vault=require("./key/index.cjs").install({app,ipcMain:e.ipcMain,safeStorage:e.safeStorage,BrowserWindow:Hidden});
 const probe=script=>win.webContents.executeJavaScript(script);
 const wait=ms=>new Promise(done=>setTimeout(done,ms));
 async function until(script){
  for(let i=0;i<120;i++){if(await probe(script))return;await wait(40);}
  throw Error("UI assertion timeout "+script);
 }
 const {EventEmitter}=require("node:events"),wc=Object.assign(new EventEmitter(),{mainFrame:{},isDestroyed:()=>false});
 const ev={sender:wc,senderFrame:wc.mainFrame},fns={},states=[];
 wc.send=(_,s)=>states.push(s);
 const parent={webContents:wc,isDestroyed:()=>false,isVisible:()=>false,removeListener:()=>{}};
 let requests=0;
 require("./snip-vision.cjs").install({ipcMain:{handle:(k,f)=>fns[k]=f}},()=>parent,{
  getKey:vault.read,configure:vault.open,api:{request:async(_,o)=>{
   requests++;
   assert.equal(o.headers.authorization,"Bearer fixture-only-value-01");
   return new Response('data: {"choices":[{"delta":{"content":"OK"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
  }}
 });
 const png=Buffer.from('89504e470d0a1a0a0000000d49484452000000100000001008060000001ff3ff610000000049454e44ae426082','hex');
 assert.ok(fns["es-vision:open"](ev,"ocr",new Uint8Array(png).buffer,7));
 await wait(100);
 await until('document.querySelector("#state")?.textContent==="未设置"');
 assert.equal(requests,0);assert.equal(vault.read(),"");assert.equal(states.at(-1).phase,"error");
 assert.ok(await probe('document.querySelector("#key").type==="password" && typeof require==="undefined"'));
 const save=async n=>{
  await probe('document.querySelector("#key").value="fixture-only-value-0'+n+'";document.querySelector("#key").dispatchEvent(new Event("input"));document.querySelector("#save").click()');
  await until('document.querySelector("#key").value==="" && document.querySelector("#state").textContent==="本机已保存"');
  assert.equal(vault.read(),"fixture-only-value-0"+n);
  assert.ok(!fs.readFileSync(path.join(dir,"deepseek-key.bin")).includes("fixture-only-value"));
 };
 await save(1);
 assert.deepEqual(await probe("keySettings.status()"),{source:"saved"});
 assert.ok(await fns["es-vision:action"](ev,"retry",7));
 await wait(100);
 assert.equal(requests,1);assert.equal(states.at(-1).phase,"ready");assert.equal(states.at(-1).text,"OK");
 log("PASS missing key prompts, sandbox, real Windows encryption, mock retry in same selection");
 win.destroy();await wait(100);
 const commands=[];
 const tray=require("./mono-tray/index.cjs")({app,nativeImage:e.nativeImage,nativeTheme:e.nativeTheme,Menu:e.Menu,Tray:class extends EventEmitter{
  setToolTip(){} setContextMenu(m){commands.push(...m.items);}
 }},{get:()=>false},()=>{},()=>{},()=>vault.open());
 assert.ok(tray);commands.find(c=>c.id==="api-key").click();
 await wait(100);
 await until('document.querySelector("#state")?.textContent==="本机已保存"');
 assert.equal(await probe('document.querySelector("#key").value'),"");
 await save(2);
 await probe('document.querySelector("#clear").click();document.querySelector("#clear").click()');
 await until('document.querySelector("#state").textContent==="未设置"');
 assert.equal(vault.read(),"");assert.ok(!fs.existsSync(path.join(dir,"deepseek-key.bin")));
 assert.ok(await probe('document.querySelector("#note").getBoundingClientRect().bottom<document.querySelector("footer").getBoundingClientRect().top'));
 log("PASS tray menu, hidden saved value, replacement and clear with no network");
 app.exit(0);
});
