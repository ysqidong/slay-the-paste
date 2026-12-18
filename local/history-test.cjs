// Use the isolated, offscreen display and synthetic pixels in the toolbar suite.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
require("./ui-test.cjs");
const [stage,root]=process.argv.slice(2);
const dir=path.join(root,"resources/app/out");
const mainFile=path.join(dir,"main/main.js"),clipFile=path.join(dir,"renderer/assets/clip-BQWEK11O.js");
const read=f=>fs.readFileSync(f,"utf8");
const live=read(path.join(stage,"main.js"));
let main=read(mainFile),clip=read(clipFile);
const start=live.indexOf("/* Capture history */");
const prod=live.slice(start<0?live.indexOf('mainOn("copy_image",'):start,live.indexOf('mainOn("clip_mac_app",'));
assert(prod.includes("await electron.clipboard.write(["));
const fake=prod.replace(/await electron\.clipboard\.write\(\[[\s\S]*?\]\);/,"await fakeWrite(buffer);");
main=main.replace("mainOn('copy_image',([buf])=>{copied.push(Buffer.from(buf))});",()=>fake);
main=main.slice(0,main.indexOf("mainOn('clip_close'"))+read(path.join(__dirname,'history-main.spec.js'))+"\n"+main.slice(main.indexOf("let lastImage;"));
main=main.replace("step===15?undefined:step===1||step===7||step===9?", "step===3||step===5?");
main=main.replace("    report('Loaded '+step);",[
  'const api=mainHandleData.get("snip_history");',
  "if(step===0 && process.argv.includes('--check-persistence'))return storageChecks();",
  'if(step===0 && api)await api(["clear"],{sender:wc});'
].join('\n'));
clip=clip.slice(0,clip.indexOf('  if(test>=4&&test<=8)'))+[
  'if(test===0)document.body.dispatchEvent(new MouseEvent("mousedown",{button:2,bubbles:true,cancelable:true}));',
  'if(test===5)window.dispatchEvent(new KeyboardEvent("keydown",{key:",",code:"Comma",bubbles:true,cancelable:true}));',
  ''
].join('\n')+clip.slice(clip.indexOf('  const pix=new Uint8ClampedArray(2560*1440*4);'));
clip=clip.slice(0,clip.indexOf('renderOn("test_run"'))+read(path.join(__dirname,'history-ui.spec.js'));
fs.writeFileSync(mainFile,main);
fs.writeFileSync(clipFile,clip);
