"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [src,dest]=process.argv.slice(2);
const brand="slay the paste",name="slay-the-paste",aid="SlayThePaste.Desktop";
const read=f=>fs.readFileSync(path.join(src,f),"utf8");
const write=(f,text)=>fs.writeFileSync(path.join(dest,f),text);
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b);};
const main="out/main/main.js",renderer="out/renderer/assets/",notify="out/main/rec-kit/install.cjs";
const pkg=JSON.parse(read("package.json"));
assert.equal(pkg.version,"15.8.0");
write("package.json",JSON.stringify({...pkg,name,productName:brand,description:"截图、标注与录屏"},null,2)+"\n");
let m=read(main);
const ident=[
 'const electron = require("electron");',
 'electron.app.setName("slay the paste");',
 'if(process.platform==="win32"){',
 '  electron.app.setAppUserModelId("SlayThePaste.Desktop");',
 '  const data=node_path.join(electron.app.getPath("appData"),"eSearch");',
 '  if(!process.argv.some(s=>/^--user(?:Data|-data-dir)(=|$)/.test(s)) && node_fs.existsSync(node_path.join(data,"config.json"))){',
 '    electron.app.setPath("userData",data);',
 '    electron.app.setPath("sessionData",data);',
 '  }',
 '}'
].join("\n");
m=once(m,'const electron = require("electron");',ident);
m=once(m,'const notifyIcon = loadIcon(node_path.join(runPath, "assets/logo/64x64.png"));',
 'const notifyIcon = loadIcon(node_path.join(runPath, "assets/logo/128x128.png"));');
m=m.replace(/new electron\.Notification\(\{([\s\S]*?)\}\)/g,(_match,content)=>{
 if(!content.includes("icon: notifyIcon"))content='icon: notifyIcon, '+content;
 return "new electron.Notification({"+content+"})";
});
m=m.replaceAll('title:"eSearch','title:"'+brand)
 .replace('`eSearch $','`slay the paste $')
 .replace('项目地址：https://github.com/xushengfeng/eSearch','上游项目：https://github.com/xushengfeng/eSearch')
 .replace('前缀: "eSearch-"','前缀: "slay the paste-"')
 .replace('`eSearch-$','`slay the paste-$');
m=once(m,"electron.app.setLoginItemSettings({ openAtLogin: arg1 });",'electron.app.setLoginItemSettings({openAtLogin:arg1,name:"SlayThePaste.Desktop"});');
write(main,m);
const n=once(read(notify),'new e.Notification({title:"eSearch 录屏",body,silent:true})',
 'new e.Notification({title:"slay the paste 录屏",body,silent:true,icon:path.join(__dirname,"../../../assets/logo/128x128.png")})');
write(notify,n);
for(const [file,from,to] of [
 ["out/main/snip-vision.cjs","重启 eSearch","重启 "+brand],
 ["out/main/snip-viewer.html","eSearch · DeepSeek",brand+" · DeepSeek"],
 ["out/main/mono-tray/index.cjs","Cannot load eSearch tray icon","Cannot load slay the paste tray icon"],
 [renderer+"root-DeweTNC-.js","document.title = `eSearch ","document.title = `slay the paste "],
 [renderer+"clip-BQWEK11O.js","Created with eSearch","Created with "+brand]
]){
 const s=read(file);assert.ok(s.includes(from),from);write(file,s.replaceAll(from,to));
}
const editor=renderer+"editor-CimyB9Xa.js";
write(editor,read(editor).replace('"eSearch.csv"','"slay the paste.csv"').replace('"eSearch.png"','"slay the paste.png"'));
const settings=renderer+"setting-BuMR4zYv.js";
write(settings,once(read(settings),"const nameEl = M(packageJson.name, true)",'const nameEl = M("slay the paste", true)'));
const matches=[...m.matchAll(/new electron\.Notification\(\{([\s\S]*?)\}\)/g)];
assert.ok(matches.length>=9&&matches.every(match=>match[1].includes("icon: notifyIcon")));
assert.ok(!n.includes("eSearch 录屏"));
assert.ok(n.includes("../../../assets/logo/128x128.png")&&fs.existsSync(path.resolve(path.dirname(path.join(dest,notify)),"../../../assets/logo/128x128.png")));
assert.ok(m.includes(aid)&&m.includes("rec-kit/install.cjs"));
console.log("PASS",matches.length+1,"notifications, shared icon, title, profile and recorder");

