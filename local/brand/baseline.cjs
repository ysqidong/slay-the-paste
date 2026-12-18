const path=require("node:path"),fs=require("node:fs"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const [before,after,aux]=process.argv.slice(2);
function files(root){
 const map={};
 for(const name of fs.readdirSync(root,{recursive:true})){
  const abs=path.join(root,name),stat=fs.lstatSync(abs);
  assert.ok(!stat.isSymbolicLink());
  if(stat.isFile())map[name]=crypto.createHash("sha256").update(fs.readFileSync(abs)).digest("hex");
 }
 return map;
}
const old=files(before),now=files(after),omitted=fs.readFileSync(path.join(aux,"omit.txt"),"utf8").trim().split(/\r?\n/).map(f=>path.join("resources/app",f));
const removed=Object.keys(old).filter(f=>!now[f]),added=Object.keys(now).filter(f=>!old[f]);
assert.deepEqual(removed.sort(),[...omitted,"e-search.exe"].sort());
assert.deepEqual(added,["slay the paste.exe"]);
const diff=Object.keys(old).filter(f=>old[f]!==now[f]);
for(const k of ["rec-kit/ffmpeg.exe","rec-kit/capture-host.exe","mono-tray/black.ico","mono-tray/white.ico"]){
 const name=path.join("resources/app/out/main",k);assert.ok(now[name]);assert.equal(now[name],old[name]);
}
fs.writeFileSync(path.join(aux,"before.json"),JSON.stringify(old,null,2));
fs.writeFileSync(path.join(aux,"after.json"),JSON.stringify(now,null,2));
fs.writeFileSync(path.join(aux,"changes.txt"),diff.join("\n")+"\n");
console.log("PASS",Object.keys(now).length,"production files,",diff.length,"archived files,",omitted.length,"removed");
