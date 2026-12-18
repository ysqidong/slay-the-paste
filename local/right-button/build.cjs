const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [src,dest]=process.argv.slice(2),clip="clip-BQWEK11O.js";
let s=fs.readFileSync(path.join(src,clip),"utf8");
assert.equal(crypto.createHash("sha256").update(s).digest("hex").toUpperCase(),"53E18078B3DE31078D7F5A238E854D8A2D824AE7212E30B041D1587E90577976");
const begin=s.indexOf("  function right(e){",s.indexOf("const snipRecall ="));
const end=s.indexOf('  window.addEventListener("keydown",e=>{',begin);
assert(begin>0&&end>begin&&s.slice(begin,end).includes('leave();toolsX.close.f();'));
s=s.slice(0,begin)+fs.readFileSync(path.join(__dirname,"release.js"),"utf8")+"\n"+s.slice(end);
function change(before,after){
 assert.equal(s.split(before).length,2,before);
 s=s.replace(before,()=>after);
}
change("    get active(){return !!session;}","    get cancelling(){return holdingRight;},\n    get active(){return !!session;}");
change("get cancelled(){return cancelled;}","get cancelled(){return cancelled || snipRecall.cancelling;}");
fs.writeFileSync(path.join(dest,clip),s);
