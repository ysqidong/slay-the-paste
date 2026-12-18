const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [old,stage,build]=process.argv.slice(2);
const main='main.js',clip='clip-BQWEK11O.js',screen='screenShot-DNkyzGJ5.js';
const addon='es-fast-grab-v1.node';
function read(name,hash){
 const code=fs.readFileSync(path.join(old,name),'utf8');
 assert.equal(crypto.createHash('sha256').update(code).digest('hex').toUpperCase(),hash,name);
 return code;
}
const save=(name,text)=>fs.writeFileSync(path.join(stage,name),text);
function patch(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}
let sc=read(screen,"2A498F738E7F9780673B3A2403AEC0B104C6FD932A7FEA9C2021E6194D64552D");
const where='  return {\n    screen: allScreens,\n    window: includeWindows';
sc=patch(sc,where,fs.readFileSync(path.join(__dirname,'desktop.js'),'utf8').trimEnd()+'\n'+where);
save(screen,sc);
let cl=read(clip,'6564E81E3869DAAFAEB77034BEA078EEA5D0642DEDB1678A1815E67187C8A8E2');
cl=patch(cl,'      const __img = (await i2.capture()).toImageData();',[
 '      const direct = snip.mode && snip.desktop && i2.captureDesktop ? await i2.captureDesktop() : null;',
 '      if (snip.mode && quickPreview.cancelled) return;',
 '      const __img = direct ?? (await i2.capture()).toImageData();',
 '      if (snip.mode && quickPreview.cancelled) return;'
].join('\n'));
save(clip,cl);
save(main,read(main,'7F12B517E4EE9CDF0271A6FDDAB8F25FFC36645EC76D05180A867925C7DC5626'));
fs.copyFileSync(path.join(build,addon),path.join(stage,addon));
