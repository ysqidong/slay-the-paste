const fs=require("node:fs"),path=require("node:path"),assert=require('node:assert/strict');
require('../ui-test.cjs');
const [stage,dir]=process.argv.slice(2);
const out=path.join(dir,'resources/app/out'),main=path.join(out,'main/main.js');
let m=fs.readFileSync(main,'utf8');
const name='videoEditor-DpB5Rcbm.js';
let v=fs.readFileSync(path.join(stage,name),'utf8');
function edit(a,b){assert.equal(v.split(a).length,2,a);v=v.replace(a,()=>b);}
m=m.slice(0,m.indexOf("mainOn('copy_image'"))+String.raw`
store.set("录屏.音频.设备列表",[]);
store.set("录屏.音频.启用系统内录",false);
store.set("录屏.超级录屏.缩放",1);
store.set("录屏.超级录屏.编码选择","性能优先");
const target=node_path.join(profile,"fixture.webm");
mainOn("save_file_path",([ext])=>node_path.join(profile,"fixture."+ext));
mainOn('test_report',([msg])=>report(msg));
mainOn('test_fail',([msg])=>fail(Error(msg)));
mainOn('test_done',()=>{
 assertTest.ok(node_fs.statSync(target).size>120);
 if(step===1){report('DONE');electron.app.exit(0);return;}
 step++;instance.reload();
});
electron.app.whenReady().then(()=>{
 instance=new electron.BrowserWindow({width:1100,height:720,frame:false,show:false,skipTaskbar:true,
   webPreferences:{offscreen:true,backgroundThrottling:false,nodeIntegration:true,contextIsolation:false}});
 const wc=instance.webContents;
 wc.on("console-message",d=>{if(d.level==="error"||d.message.startsWith("codec"))report("log "+d.message.slice(0,170));});
 wc.on("did-finish-load",()=>{
   const fixed=step===0?{rect:[40,20,640,360],w:720,h:400,r:1,id:'3'}:{rect:[0,0,2,2],w:2,h:2,r:1,id:'3',windowSource:true};
   mainSend(wc,"superRecorderInit",[step===0?"screen:3:0":"window:42:0",fixed]);
 });
 instance.loadFile(node_path.join(runPath,'out/renderer/videoEditor.html'));
});
`;
edit('  const { sourceId, fixed } = await initPromise.promise;', '  const { sourceId, fixed } = await initPromise.promise;\n'+fs.readFileSync(path.join(__dirname,'source.spec.js'),'utf8'));
edit('    await p;\n  };\n  const recordTime = nowTimeEl();','    await p;\n'+fs.readFileSync(path.join(__dirname,'color.spec.js'),'utf8')+'\n  };\n  const recordTime = nowTimeEl();');
edit('  let encodedI = 0;\n  while (true) {','  let encodedI = 0;\n  while (true) {\n    if(encodedI>=13){await stopRecord();break;}');
assert.ok(v.includes("fixtureStream"));
fs.writeFileSync(main,m);fs.writeFileSync(path.join(out,"renderer/assets",name),v);
