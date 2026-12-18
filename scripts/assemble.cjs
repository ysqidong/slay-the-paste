"use strict";
// Assemble the verified Windows release in a fresh output tree. No user profile input.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const root=path.resolve(__dirname,".."),local=path.join(root,"local");
const [res,work]=process.argv.slice(2);
const main=path.join(res,"out/main"),assets=path.join(res,"out/renderer/assets");
const clip="clip-BQWEK11O.js",screen="screenShot-DNkyzGJ5.js";
const copy=(from,to)=>fs.cpSync(from,to,{recursive:true});
function run(script,...args){
 console.log("Building",script);
 execFileSync(process.execPath,[path.join(local,script),...args],{stdio:"inherit"});
}
assert.equal(path.basename(work),"staging");
assert.equal(path.resolve(res),path.resolve(work,"../win-x64/resources/app"));
assert.equal(JSON.parse(fs.readFileSync(path.join(res,"package.json"))).version,"15.8.0");
const blank=path.join(work,"empty.json");
fs.writeFileSync(blank,"{}");
run("prepare.cjs",assets,blank,work);
copy(path.join(main,"main.js"),path.join(work,"main.js"));
const extras=["videoEditor-DpB5Rcbm.js","longControl-Ce-4Y7qb.js"];
for(const f of extras)copy(path.join(assets,f),path.join(work,f));
for(const name of ["selection","quick","wake","ui","levels","history"])run(name+"-build.cjs",work,work);
run("native/integrate.cjs",work,work,assets);
for(const name of ["right-button","deepseek","vision-panel","window-scroll"])run(name+"/build.cjs",work,work);
const tray=path.join(work,"mono-tray");
copy(path.join(local,"mono/generated"),tray);
copy(path.join(local,"mono/svg"),path.join(tray,"svg"));
run("mono/build.cjs",work,work);
run("mono/shapes.cjs",work,work);
copy(path.join(tray,"index.cjs"),path.join(work,"tray.cjs"));
run("recording/build.cjs",work,work);
copy(path.join(work,"tray.cjs"),path.join(tray,"index.cjs"));
for(const file of ["main.js","mono-tray","rec-kit","snip-bridge.cjs","snip-vision.cjs","snip-viewer.html",
                    "snap-long.cjs","snap-guide.cjs","snap-record.cjs","snap-record-bar.cjs"]){
 copy(path.join(work,file),path.join(main,file));
}
for(const file of [clip,screen,...extras])copy(path.join(work,file),path.join(assets,file));
for(const file of ["icon.svg","logo"])copy(path.join(root,"source/assets",file),path.join(res,"assets",file));
run("brand/brand.cjs",res,res);
const branded=path.join(work,"branded");
copy(path.join(main,"main.js"),path.join(branded,"main.js"));
for(const file of [clip,screen])copy(path.join(assets,file),path.join(branded,file));
run("bars/build.cjs",branded,work);
copy(path.join(work,"selection"),path.join(main,"selection"));
copy(path.join(work,clip),path.join(assets,clip));
// Use independent defaults for a fresh install. Preserve existing user preferences.
let code=fs.readFileSync(path.join(work,"main.js"),"utf8");
function replace(from,to){
 assert.equal(code.split(from).length,2,from);
 code=code.replace(from,()=>to);
}
const start=code.indexOf('  const data=node_path.join(electron.app.getPath("appData"),"eSearch");');
const end=code.indexOf("\n}",start);
assert.ok(start>0&&end>start&&code.slice(start,end).includes('setPath("userData"'));
replace(code.slice(start,end),'  if(!process.argv.some(s=>/^--user(?:Data|-data-dir)(=|$)/.test(s))){\n    const data=node_path.join(electron.app.getPath("appData"),"slay the paste");\n    electron.app.setPath("userData",data);\n    electron.app.setPath("sessionData",data);\n  }');
replace('key: "Alt+C"','key: ""');
replace('key: "Alt+V"','key: ""');
replace('    copy: "",\n    save: "",\n    screens: "",','    copy: "Alt+S",\n    save: "Alt+C",\n    screens: "",');
for(const key of ["图像识别","识别窗口","检查更新"])replace(key+": true",key+": false");
for(const key of ["快速保存","保存并复制"])replace(key+": false",key+": true");
copy(path.join(local,"key"),path.join(main,"key"));
replace('require("./snip-vision.cjs").install(electron,()=>clipWindow);',
 'const stpKey=require("./key/index.cjs").install(electron);\nrequire("./snip-vision.cjs").install(electron,()=>clipWindow,{getKey:stpKey.read,configure:stpKey.open});');
replace('require("./mono-tray/index.cjs")(electron,store,sendCaptureEvent,createSettingWindow)',
 'require("./mono-tray/index.cjs")(electron,store,sendCaptureEvent,createSettingWindow,()=>stpKey.open())');
fs.writeFileSync(path.join(main,"main.js"),code);
for(const file of [path.join(main,"main.js"),path.join(assets,clip),path.join(assets,screen)]){
 execFileSync(process.execPath,["--check",file],{stdio:"inherit"});
}
console.log("PASS assembled main, renderer and native modules");
