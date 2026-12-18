'use strict';
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {app,BrowserWindow,shell}=require("electron");
const dir=process.argv.find(s=>s.startsWith("--brand=")).slice(8);
const cfg=JSON.parse(fs.readFileSync(path.join(dir,"paths.json"),"utf8").replace(/^\uFEFF/,""));
const res=app.getAppPath(),logo=path.join(res,"assets/logo"),assets=path.join(res,"out/renderer/assets");
assert.ok(path.basename(path.dirname(process.execPath))===".slay-15.8.0-stage");
app.setPath("userData",cfg.profile);
const report=s=>fs.appendFileSync(path.join(dir,"render.log"),s+"\n");
function fail(err){report("FAIL "+err.stack);app.exit(1);}
process.on("uncaughtException",fail);process.on("unhandledRejection",fail);
function ico(frames){
 const header=Buffer.alloc(6+frames.length*16);
 header.writeUInt16LE(1,2);header.writeUInt16LE(frames.length,4);
 let pos=header.length;
 for(const [i,[size,bytes]] of frames.entries()){
  const j=6+i*16;header[j]=header[j+1]=size%256;
  header.writeUInt16LE(1,j+4);header.writeUInt16LE(32,j+6);
  header.writeUInt32LE(bytes.length,j+8);header.writeUInt32LE(pos,j+12);pos+=bytes.length;
 }
 return Buffer.concat([header,...frames.map(x=>x[1])]);
}
async function paint(imgs){
 const result=[];
 for(const [markup,px] of imgs){
  const img=new Image();
  img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(markup.replace(/width="16" height="16"/,'width="'+px+'" height="'+px+'"'));
  await img.decode();
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=px;
  const g=canvas.getContext("2d");g.drawImage(img,0,0,px,px);
  result.push(canvas.toDataURL().split(",")[1]);
 }
 return result;
}
app.whenReady().then(async()=>{
 const legacy=fs.readFileSync(path.join(cfg.tray,"tray.svg"),"utf8");
 const mark=legacy.replace('color="#000"','color="#fff"').replace('>\n','>\n').replace(/<path/,'<rect width="16" height="16" rx="3.7" fill="#18191b"/><g transform="translate(1.9 1.9) scale(.75)"><path').replace('</svg>','</g></svg>');
 const win=new BrowserWindow({show:false,skipTaskbar:true,webPreferences:{offscreen:true,contextIsolation:true,nodeIntegration:false,sandbox:true}});
 await win.loadURL("data:text/html;charset=utf-8,<meta charset=utf-8>");
 const sizes=[16,20,24,28,32,36,40,48,56,64,80,96,128,256,512,1024];
 const result=await win.webContents.executeJavaScript("("+paint.toString()+")("+JSON.stringify([...sizes.map(px=>[mark,px]),[legacy,32],[legacy.replace('color="#000"','color="#fff"'),32]])+")");
 const frames=sizes.map((px,i)=>[px,Buffer.from(result[i],"base64")]);
 for(const [px,data] of frames){
  assert.equal(data.readUInt32BE(16),px);assert.equal(data.readUInt32BE(20),px);
  if([16,32,48,64,128,256,512,1024].includes(px))fs.writeFileSync(path.join(px>256?dir:logo,px+'x'+px+'.png'),data);
 }
 fs.writeFileSync(path.join(logo,"icon.ico"),ico(frames.filter(f=>f[0]<=256)));
 for(const [index,color,suffix] of [[-2,"black","B3ALDPU5"],[-1,"white","DJ41fg_l"]]){
  const b=Buffer.from(result.at(index),"base64");
  fs.writeFileSync(path.join(logo,"bw","32x32_"+color+".png"),b);
  fs.writeFileSync(path.join(assets,"32x32_"+color+"-"+suffix+".png"),b);
 }
 fs.writeFileSync(path.join(assets,"icon-DpX15vvs.svg"),mark);
 fs.writeFileSync(path.join(res,"assets/icon.svg"),mark);
 report("PASS sizes "+sizes.join(","));
 const link=path.join(dir,"slay the paste.lnk");
 assert.ok(shell.writeShortcutLink(link,"create",{target:cfg.targetExe,cwd:cfg.target,icon:cfg.targetExe,iconIndex:0,description:"slay the paste",appUserModelId:cfg.aid,toastActivatorClsid:cfg.toast}));
 const meta=shell.readShortcutLink(link);report(JSON.stringify(meta));
 assert.equal(meta.appUserModelId,cfg.aid);assert.equal(meta.target,cfg.targetExe);
 app.exit(0);
});
setTimeout(()=>fail(Error("timeout")),14000);
