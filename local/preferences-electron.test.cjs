// Test-only entry point for a disposable copy. No real login setting, global
// accelerators, NVIDIA actions, directory chooser or screenshot history.
"use strict";
const e=require("electron"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {app}=e,dir=app.getPath("userData");
assert.ok(path.basename(dir).startsWith("offline-prefs-test-")&&!process.env.DEEPSEEK_API_KEY);
const log=s=>fs.appendFileSync(path.join(dir,"test.txt"),s+"\n");
const fail=err=>{log("FAIL "+err.stack);app.exit(1);};
process.on("uncaughtException",fail);process.on("unhandledRejection",fail);
setTimeout(()=>fail(Error("test timeout")),20000);
app.on("window-all-closed",()=>{});
app.whenReady().then(async()=>{
 let win,login=false,saved=9,reload=0,answer=0,refresh=0;
 const file=path.join(dir,"fixture.json");
 fs.writeFileSync(file,JSON.stringify({"全局工具快捷键.copy":"Alt+S","全局工具快捷键.save":"Alt+C"}));
 const store={get:k=>JSON.parse(fs.readFileSync(file))[k],set(k,v){
  fs.writeFileSync(file,JSON.stringify({...JSON.parse(fs.readFileSync(file)),[k]:v}));
 }};
 class Hidden extends e.BrowserWindow{
  constructor(opts){super({...opts,show:false,webPreferences:{...opts.webPreferences,offscreen:true,backgroundThrottling:false}});win=this;}
  show(){}focus(){}
 }
 const keys=new Set(["Alt+S","Alt+C","Ctrl+Q"]);
 const api=require("./key/index.cjs").install({
  app:{getPath:p=>p==="userData"?dir:"Pictures",getLoginItemSettings:()=>({openAtLogin:login}),
   setLoginItemSettings:o=>{login=o.openAtLogin;}},
  ipcMain:e.ipcMain,safeStorage:e.safeStorage,BrowserWindow:Hidden,
  dialog:{showOpenDialog:async()=>({filePaths:[dir]}),showMessageBox:async()=>({response:answer})},
  globalShortcut:{isRegistered:k=>keys.has(k),unregister:k=>keys.delete(k),register:k=>{if(keys.has(k))return false;keys.add(k);return true;}}
 },{store,capture(){},reload(){reload++;},refresh(){refresh++;},video:()=>({ready:true,seconds:30,active:true}),
  history:()=>({count:async()=>saved,clear:async()=>{saved=0;}})});
 const test=s=>win.webContents.executeJavaScript(s);
 const wait=ms=>new Promise(done=>setTimeout(done,ms));
 async function until(s){
  for(let i=0;i<100;i++){if(await test(s))return;await wait(35);}
  throw Error("timeout "+s);
 }
 async function page(id){
  await test('document.querySelector("[data-page='+id+']").click()');
  await wait(100);
  assert.equal(await test('document.querySelector("section:not([hidden])").id'),id);
  assert.ok(await test("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth"));
  assert.ok(await test("document.querySelector('main').scrollHeight<=document.querySelector('main').clientHeight"));
 }
 const click=id=>test('document.querySelector("#'+id+'").click()');
 const key=async code=>{await click("copyKey");await test('window.dispatchEvent(new KeyboardEvent("keydown",{key:"'+code+'",code:"Key'+code+'",ctrlKey:true,bubbles:true,cancelable:true}))');await wait(100);};
 api.preferences();
 await wait(200);
 await until('document.querySelector("#copyKey")?.textContent==="Alt + S"');
 await page("general");await key("Q");assert.ok(keys.has("Alt+S"));
 assert.ok(await test('document.querySelector("#feedback").textContent.includes("占用")'));
 await key("D");assert.ok(!keys.has("Alt+S")&&keys.has("Ctrl+D"));assert.equal(refresh,1);
 await click("login");await wait(150);assert.ok(login);
 log("PASS conflict keeps old hotkey, new binding, startup switch and tray refresh");
 await page("storage");await click("folder");await wait(100);
 assert.equal(store.get("保存.保存路径.图片"),dir);
 await click("history");await wait(100);assert.equal(store.get("slay.history"),false);
 await click("clearHistory");await wait(100);assert.equal(saved,9);
 answer=1;await click("clearHistory");await wait(100);assert.equal(saved,0);
 await click("resetFolder");await wait(100);assert.equal(store.get("保存.保存路径.图片"),"Pictures");
 log("PASS folder picker, default folder, pause history, cancel/confirm deletion");
 await page("api");await page("video");await click("recording");await wait(100);
 assert.equal(store.get("slay.nvidia"),false);assert.equal(reload,1);
 await until('document.querySelector("#nvHelp").textContent.includes("30")');
 win.destroy();await wait(100);api.preferences();await wait(200);
 await until('document.querySelector("#copyKey")?.textContent==="Ctrl + D"');
 await page("storage");assert.equal(await test('document.querySelector("#history").checked'),false);
 log("PASS all four pages fit, NVIDIA status and toolbar switch, persistent settings after reopen");
 app.exit(0);
});
