const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('./compat.cjs');
const [stage,root]=process.argv.slice(2),out=path.join(root,"resources/app/out");
const main=path.join(out,"main/main.js"),clip=path.join(out,"renderer/assets/clip-BQWEK11O.js");
const load=f=>fs.readFileSync(path.join(__dirname,f),"utf8");
const base=fs.readFileSync(path.join(stage,'main.js'),'utf8');
let m=fs.readFileSync(main,'utf8'),c=fs.readFileSync(clip,'utf8');
let controls=base.slice(base.indexOf('const LONG_CONTROL_HEADER'),base.indexOf('mainOn("clip_show",'));
assert.ok(controls.includes('long_compact_end'));
controls=controls.replace('win.showInactive();','report("Hidden long control loaded");')
 .replace('rendererPath(win, "longControl.html");','win.loadFile(node_path.join(runPath,"out/renderer/longControl.html"));')
 .replace('const wayland = isWaylandSession();','const wayland = false;')
 .replaceAll('t$1(','String(').replaceAll('if (!dev)','if (false)').replaceAll('if (dev)','if (false)');
assert.ok(!controls.includes('win.showInactive()'));
const keyAction=base.slice(base.indexOf("async function sendCaptureEvent(data, type) {"),base.indexOf("function exitFullScreen()"));
assert.ok(keyAction.includes('requestLongControlStop()'));
controls+='\n'+keyAction+'\n';
m=m.slice(0,m.indexOf("mainOn('clip_hide'"))+controls+'\n'+load('main-test.js')+'\n'+m.slice(m.indexOf('let lastImage;'));
c=c.slice(0,c.indexOf('renderOn("test_run"'))+load('renderer-test.js');
c=c.replace('if(test>=4&&test<=8){','if(false){');
assert.ok(m.includes('let lastImage;')&&c.includes('const esStudio')||c.includes('esStudio ='));
fs.writeFileSync(main,m);fs.writeFileSync(clip,c);
