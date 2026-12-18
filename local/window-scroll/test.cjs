const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('../vision-panel/test.cjs');
const out=path.join(process.argv[3],"resources/app/out"),main=path.join(out,"main/main.js"),clip=path.join(out,'renderer/assets/clip-BQWEK11O.js');
let m=fs.readFileSync(main,'utf8'),s=fs.readFileSync(clip,'utf8');
const load=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function change(a,b){assert.equal(m.split(a).length,2,a);m=m.replace(a,()=>b);}
change('mainSend,requestLongControlStop);','mainSend,requestLongControlStop,{test:true,wheel:{begin:(x,y)=>{assertTest.ok(x>0&&y>0);return true;},step:()=>{wheelCount++;return true;}}});');
change('let lastImage;',load('fixture.js')+'\nlet lastImage;');
change("snipScroll.open(display,data,win);","snipScroll.open(display,data,win);inspectGuide(win).catch(fail);");
change("assertTest.equal(hiding,false);assertTest.equal(copied.length,1);","assertTest.ok(wheelCount>=3 && wheelCount<=6);report('PASS automatic end at stable bottom, steps '+wheelCount);assertTest.equal(hiding,false);assertTest.equal(copied.length,1);");
change("assertTest.equal(recorded,true);","assertTest.ok(checkedWindow);await checkWindowBar();");
s=s.replace("if(step===3){press('record');return;}",[
 'if(step===3){',
 ' press("recordWindow");',
 ' const root=()=>document.querySelector("#es-record-picker")?.shadowRoot;',
 ' for(let n=0;n<90&&!root()?.querySelector("main button");n++)await pause(22);',
 ' assert.equal(root()?.querySelectorAll("main button").length,1);',
 ' const b=root().querySelector("main button");',
 ' assert.equal(b.textContent,"Fixture <test>");b.click();',
 ' return;',
 '}'
].join('\n')).replace("if(step===5)return;","if(step===5||step===0)return;");
assert.ok(m.includes("test:true,wheel")&&!m.includes('win.showInactive()')&&s.includes('Fixture <test>'));
fs.writeFileSync(main,m);fs.writeFileSync(clip,s);
