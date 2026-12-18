"use strict";
const path=require("node:path"),crypto=require("node:crypto"),fs=require("node:fs"),assert=require("node:assert/strict");
const [runtime,backup]=process.argv.slice(2);
const hash=data=>crypto.createHash("sha256").update(data).digest("hex");
const list=JSON.parse(fs.readFileSync(path.join(backup,"after.json"),"utf8"));
const files=fs.readdirSync(runtime,{recursive:true}).filter(f=>fs.statSync(path.join(runtime,f)).isFile());
assert.equal(files.length,Object.keys(list).length);
for(const f of files)assert.equal(hash(fs.readFileSync(path.join(runtime,f))),list[f],f);
const pkg=JSON.parse(fs.readFileSync(path.join(runtime,"resources/app/package.json"),"utf8"));
assert.equal(pkg.productName,"slay the paste");
for(const f of ["main/snap-scroll.node","renderer/assets/es-fast-grab-v1.node"]){
 const moduleBytes=fs.readFileSync(path.join(runtime,"resources/app/out",f));
 assert.ok(moduleBytes.includes("slay the paste.exe"));
 assert.ok(!moduleBytes.includes("e-search.exe"));
}
console.log("PASS",files.length,"file digests, display name and native bindings");
