'use strict';
// Render the authored SVG set once in a hidden Chromium instance. The tray does no rendering at startup.
const {app,BrowserWindow}=require('electron'),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const dir=process.argv.find(s=>s.startsWith('--stage=')).slice(8);
const dest=path.join(dir,"mono-tray");
const log=m=>fs.appendFileSync(path.join(app.getPath("userData"),"mono-checks.txt"),m+'\n');
const fail=e=>{log("FAIL "+(e.stack||e));app.exit(1);};
process.on("unhandledRejection",fail);process.on("uncaughtException",fail);
setTimeout(()=>fail(Error("Timeout rendering SVGs")),10500);
function ico(images){
 const header=Buffer.alloc(6+images.length*16);
 header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4);
 let offset=header.length;
 images.forEach(({px,png},i)=>{
  const p=6+16*i;header[p]=header[p+1]=px%256;
  header.writeUInt16LE(1,p+4);header.writeUInt16LE(32,p+6);
  header.writeUInt32LE(png.length,p+8);header.writeUInt32LE(offset,p+12);
  offset+=png.length;
 });
 return Buffer.concat([header,...images.map(x=>x.png)]);
}
async function paint(sources){
 const proof=document.createElement("canvas");proof.width=680;proof.height=190;
 const p=proof.getContext("2d");
 const all={};
 for(const [theme,fg,bg,base] of [["white","#fff","#191919",0],["black","#000","#fafafa",95]]){
  p.fillStyle=bg;p.fillRect(0,base,680,95);
  const assets=all[theme]={};
  for(const [i,[name,svg]] of Object.entries(sources).entries()){
   const images=assets[name]={};
   for(const px of name==="tray"?[16,20,24,28,32,36,40,48,64,96,128,256]:[16,20,24,28,32,36,40,48,64]){
    const source=svg.replace('color="#000"','color="'+fg+'"').replace('width="16" height="16"','width="'+px+'" height="'+px+'"');
    const img=new Image();img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(source);
    await img.decode();
    const surface=document.createElement("canvas");surface.width=surface.height=px;
    const g=surface.getContext("2d",{alpha:true,willReadFrequently:true});
    g.drawImage(img,0,0);
    const pix=g.getImageData(0,0,px,px).data;
    let count=0;
    for(let j=0;j<pix.length;j+=4)if(pix[j+3]>200){
      if(pix[j]!==pix[j+1]||pix[j]!==pix[j+2])throw Error("not monochrome");
      count++;
    }
    if(count<px/2)throw Error("empty glyph "+name);
    images[px]=surface.toDataURL().split(",")[1];
    if(px===20)p.drawImage(surface,18+36*i,base+38);
    if(px===48)p.drawImage(surface,241+74*i,base+24);
   }
  }
 }
 return {all,preview:proof.toDataURL().split(",")[1]};
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:80,height:80,show:false,skipTaskbar:true,webPreferences:{offscreen:true,sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}});
 await win.loadURL('data:text/html;charset=utf-8,<meta charset=utf-8>');
 const keys=["tray","copy","save","settings","restart","quit"];
 const sources=Object.fromEntries(keys.map(k=>[k,fs.readFileSync(path.join(dest,"svg",k+".svg"),"utf8")]));
 const {all,preview}=await win.webContents.executeJavaScript("("+paint.toString()+")("+JSON.stringify(sources)+")");
 for(const [theme,svgs] of Object.entries(all)){
   const frames=Object.entries(svgs.tray).map(([px,b64])=>({px:Number(px),png:Buffer.from(b64,"base64")}));
   for(const f of frames){assert.equal(f.png.readUInt32BE(16),f.px);assert.equal(f.png.readUInt32BE(20),f.px);}
   fs.writeFileSync(path.join(dest,theme+'.ico'),ico(frames));delete svgs.tray;
 }
 fs.writeFileSync(path.join(dest,'menu.json'),JSON.stringify(all));
 fs.writeFileSync(path.join(dir,'..','tray-preview.png'),Buffer.from(preview,'base64'));
 log("PASS SVG to 12-size ICO and native menu artwork at nine DPI scales");
 app.exit(0);
});
