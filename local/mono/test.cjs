'use strict';
const {app,nativeImage,Menu}=require("electron");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {EventEmitter}=require('node:events');
const log=m=>fs.appendFileSync(path.join(app.getPath('userData'),'mono-checks.txt'),m+'\n');
const die=e=>{log('FAIL '+(e.stack||e));app.exit(1);};
process.on('uncaughtException',die);process.on('unhandledRejection',die);
setTimeout(()=>die(Error("timeout")),9600);
app.whenReady().then(()=>{
 const dir=process.argv.find(x=>x.startsWith('--stage=')).slice(8);
 const source=fs.readFileSync(path.join(dir,"main.js"),"utf8");
 const cut=(x,y)=>{const a=source.indexOf(x),b=source.indexOf(y,a+1);assert.ok(a>=0&&b>a,x);return source.slice(a,b);};
 const launch=cut('  if (store.get("托盘") !== "无") {','  if (store.get("启动提示"))');
 assert.ok(!/选中搜索|剪贴板搜索|以图搜图|贴图|浏览器打开|超级录屏|自动识别/.test(launch),'obsolete tray actions still installed');
 const refresh=cut("function setTray() {","const isMac = ");
 const decl=cut("let compactTray = null;","const fallbackIcon = ");
 const setting=cut('mainOn("reloadMainFromSetting",','mainOn("getDefaultSetting",');
 assert.ok(!setting.includes("浏览器打开")&&!setting.includes('popUpContextMenu'));
 const init=new Function("electron","store","require","createSettingWindow","sendCaptureEvent","stpKey",decl+refresh+'\n'+launch+'\nreturn setTray;');
 const mockRequire=require("node:module").createRequire(path.join(dir,'main.js'));
 let count=0,tray,opened=[],calls=[],menu;
 class Shell extends EventEmitter{
   constructor(image){super();this.image=image;count++;tray=this;}
   setImage(image){this.image=image;}
   setContextMenu(m){menu=m;}
   setToolTip(t){this.tip=t;}
   popUpContextMenu(m){menu=m;opened.push(m);}
 }
 const prefs={"点击托盘自动截图":true,"托盘":"彩色","全局工具快捷键.copy":"Alt+S","全局工具快捷键.save":"Alt+C"};
 const store={get:k=>prefs[k]};
 const nativeTheme={shouldUseDarkColorsForSystemIntegratedUI:true,shouldUseDarkColors:true};
 const e={nativeImage,Menu,Tray:Shell,nativeTheme,app:{getName:()=>"eSearch",relaunch:()=>calls.push("relaunch"),exit:()=>calls.push("exit"),quit:()=>calls.push("quit")}};
 const start=()=>init(e,store,mockRequire,()=>calls.push("settings"),(data,kind)=>{assert.equal(data,undefined);calls.push(kind);},{open:()=>calls.push("api-key")});
 const update=start();
 const monochrome=(img,expected)=>{
   assert.ok(img&&!img.isEmpty(),'native image unavailable');
   const p=img.toBitmap();let solid=0;
   for(let i=0;i<p.length;i+=4)if(p[i+3]>=245){
     assert.equal(p[i],p[i+1]);assert.equal(p[i+1],p[i+2]);assert.ok(Math.abs(p[i]-expected)<=11,'incorrect polarity');solid++;
   }
   assert.ok(solid>6);
 };
 const contents=()=>{
   const items=menu.items.filter(x=>x.type!=='separator');
   assert.deepEqual(items.map(x=>x.label),["截图并复制","截图并保存到图片","DeepSeek API 密钥…","设置","重启","退出"]);
   assert.equal(items[0].accelerator,"Alt+S");assert.equal(items[1].accelerator,"Alt+C");
   for(const item of items.slice(0,2))assert.equal(item.registerAccelerator,false);
   for(const item of items)monochrome(item.icon,nativeTheme.shouldUseDarkColors?255:0);
   return items;
 };
 assert.equal(count,1);monochrome(tray.image,255);tray.emit("click");assert.deepEqual(calls,["copy"]);
 tray.emit("right-click");assert.equal(opened.length,1);
 const items=contents();
 items.forEach(item=>item.click(item));
 assert.deepEqual(calls,["copy","copy","save","api-key","settings","relaunch","quit","quit"]);
 log('PASS left click, right click, six native menu actions, hotkey hints without registration');
 for(const dark of [false,true,false]){
   nativeTheme.shouldUseDarkColorsForSystemIntegratedUI=dark;
   nativeTheme.shouldUseDarkColors=!dark;
   update();tray.emit('right-click');monochrome(tray.image,dark?255:0);contents();
 }
 assert.equal(count,1);assert.equal(tray.listenerCount('click'),1);
 log('PASS light, dark and mixed system/app themes, only a single tray instance');
 prefs['点击托盘自动截图']=false;menu=null;start();contents();
 assert.equal(tray.listenerCount("click"),0);
 const n=count;prefs['托盘']="无";start();assert.equal(count,n);
 log("PASS tray disabled and alternate left-click settings preserved");
 log('DONE');app.exit(0);
});
