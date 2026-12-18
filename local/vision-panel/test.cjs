// Reuse the isolated Electron desktop fixture and the production long-shot controller.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
require('../deepseek/test.cjs');
const out=path.join(process.argv[3],"resources/app/out");
const main=path.join(out,"main/main.js"),clip=path.join(out,"renderer/assets/clip-BQWEK11O.js");
const load=file=>fs.readFileSync(path.join(__dirname,file),"utf8");
function swap(s,a,b,x){
 const start=s.indexOf(a),end=s.indexOf(b,start+1);
 assert.ok(start>=0 && end>start,a);
 return s.slice(0,start)+x+'\n'+s.slice(end);
}
let m=fs.readFileSync(main,"utf8"),s=fs.readFileSync(clip,"utf8");
m=swap(m,'   const v=electron.BrowserWindow.getAllWindows()', ' }else if(step===3){',load("main.spec.js"));
m=m.replace('const body=JSON.parse(init.body)', 'await pause(110);const body=JSON.parse(init.body)');
m=m.replace('let hiding=false','let inspected=false;mainOn("panel_inspected",()=>{assertTest.equal(hiding,false);inspected=true;});let hiding=false');
m=m.replace('let inspected=false;',[
  'let inspected=false;',
  'mainOn("panel_view",async([left,top,w,h])=>{',
  '  assertTest.ok(instance.webContents.isOffscreen()&&!instance.isVisible());',
  '  const img=await instance.webContents.capturePage();',
  '  const area={x:Math.round(left*1.25)-7,y:Math.round(top*1.25)-7,width:Math.round(w*1.25)+14,height:Math.round(h*1.25)+14};',
  '  node_fs.writeFileSync(node_path.join(profile,"panel-test.png"),img.crop(area).toPNG());',
  '});'
].join('\n'));
s=swap(s,'   if(step===1){\n     fabricCanvas.add','   if(step===3){press',load('panel.spec.js'));
fs.writeFileSync(main,m);fs.writeFileSync(clip,s);
