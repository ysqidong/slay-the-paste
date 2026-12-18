const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const [src,dst]=process.argv.slice(2);
const clip="clip-BQWEK11O.js";
function load(name,hash){
  const code=fs.readFileSync(path.join(src,name),"utf8");
  assert.equal(crypto.createHash("sha256").update(code).digest("hex").toUpperCase(),hash,name);
  return code;
}
let s=load(clip,"6C4FE3836DDD9597B62BB260A705ECF0900C0FD4B904D93B78F07905C7BBF748");
function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
const start=s.indexOf('function targetAt(p) {'),end=s.indexOf('function holdSnipShift(held) {',start);
assert.ok(start>0 && end>start);
const extra=fs.readFileSync(path.join(__dirname,"levels.js"),"utf8");
patch(s.slice(start,end),extra+"\n");
patch('  snip.shift = held;', '  resetSnipLevel();\n  snip.shift = held;');
patch('function resetImageEdge() {','function resetImageEdge() {\n  resetSnipLevel();\n  snip.windows=null;');
patch('  if (e25.key in o2) {\n    if (direction) {','  if (e25.key in o2) {\n    if(nudgeSnip(e25,v2))return;\n    if (direction) {');
fs.mkdirSync(dst,{recursive:true});
fs.writeFileSync(path.join(dst,clip),s);
for(const [name,hash] of [["main.js","E31E06AFA54708E9741F22E12355B19221E7C1F6D6D27D7FB404D002B10234BA"],["screenShot-DNkyzGJ5.js","2A498F738E7F9780673B3A2403AEC0B104C6FD932A7FEA9C2021E6194D64552D"]]){
  fs.writeFileSync(path.join(dst,name),load(name,hash));
}
