const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('../ui-test.cjs');
const file=path.join(process.argv[3],'resources/app/out/renderer/assets/clip-BQWEK11O.js');
let s=fs.readFileSync(file,'utf8');
const old='      press("more");assert.notEqual(getComputedStyle(toolBar).display,"none");\n      document.querySelector("#es-back").click();assert.ok(!document.querySelector("#es-dock").hidden);';
assert.ok(s.includes(old));
s=s.replace(old,[
'      for(const id of ["ding","dingLive","more"])assert.ok(!document.querySelector("#es-dock [data-act="+id+"]"));',
'      for(const id of ["long","ocr","translate","record","text","pixelate","save","ok"])assert.ok(document.querySelector("#es-dock [data-act="+id+"]"));',
'      assert.ok(!document.querySelector("#es-dock").hidden);'
].join('\n'));
fs.writeFileSync(file,s.replace('switch to full editor','compact-only toolbar'));
