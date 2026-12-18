"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [src,dest]=process.argv.slice(2);
const files={
 "videoEditor-DpB5Rcbm.js":["CFFC24A27E3C5BA2A5F0FB29B488A29E492CCD534570D34195A14764DA7A8F63","video-patch"],
 "main.js":["7D76CF0E82057E290620E7534A7E85688404B59540EEE7EE71033D8D5153E09F","app-patch"],
 "clip-BQWEK11O.js":["3264439FE53E80C6827AB094949B0DC5C4BF93D62D6171A6B760CD320CE21D3B","clip-patch"],
 "longControl-Ce-4Y7qb.js":["132DF0071927F94AD4B3BE86264D89D6B9D95606D068B206BFAF3F584AA094B0","control-patch"]
};
const load=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,"\n");
const write=(file,s)=>fs.writeFileSync(path.join(dest,file),s);
for(const [file,[hash,patch]] of Object.entries(files)){
 let s=fs.readFileSync(path.join(src,file),'utf8');
 assert.equal(crypto.createHash("sha256").update(s).digest("hex").toUpperCase(),hash,file);
 function replace(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
 function between(a,b,x){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a+' ... '+b);s=s.slice(0,i)+x+s.slice(j);}
 const after=(a,b)=>replace(a,a+'\n'+b),before=(a,b)=>replace(a,b+'\n'+a);
 if(process.argv.includes("--video")&&patch!=="video-patch")continue;
 require('./'+patch+'.cjs')({replace,between,after,before,load});
 write(file,s);
}
if(!process.argv.includes("--video")){
 for(const name of ['snap-long.cjs','snap-guide.cjs','snap-record.cjs','snap-record-bar.cjs'])write(name,load(name));
}
