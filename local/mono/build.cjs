"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [src,dest]=process.argv.slice(2);
const original=fs.readFileSync(path.join(src,"main.js"),"utf8");
assert.equal(crypto.createHash("sha256").update(original).digest("hex").toUpperCase(),"754FBC094B2A107C1B10F0FA3A3579D27D1141D3B4A024C9CDBD9FEFDE923291");
let s=original;
function change(a,b){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
function span(a,b,value){
 const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
 assert.ok(i>0&&j>i&&s.lastIndexOf(a)===i,a);
 s=s.slice(0,i)+value+s.slice(j);
}
change("let contextMenu = null;\nlet tray = null;","let compactTray = null;");
span("const trayIcons = {","const notifyIcon = ","");
span('  if (store.get("托盘") !== "无") {','  if (store.get("启动提示"))',[
 '  if (store.get("托盘") !== "无") {',
 '    try {',
 '      compactTray = require("./mono-tray/index.cjs")(electron,store,sendCaptureEvent,createSettingWindow);',
 '    } catch (error) {',
 '      console.error("托盘创建失败",error);',
 '    }',
 '  }',''
].join('\n'));
span("function setTray() {","const isMac = ", "function setTray() {\n  compactTray?.refresh();\n}\n");
span("  if (contextMenu && tray) {",'});\nmainOn("getDefaultSetting",', "  setTray();\n");
assert.ok(!s.includes("trayIcons.")&&!s.includes('contextMenu.items.find('));
const folder=path.join(dest,"mono-tray");
for(const f of ['white.ico','black.ico','menu.json'])assert.ok(fs.statSync(path.join(folder,f)).size>0);
fs.copyFileSync(path.join(__dirname,"index.cjs"),path.join(folder,"index.cjs"));
fs.writeFileSync(path.join(dest,"main.js"),s);
console.log('PASS checked original, rebuilt tray handlers only');
