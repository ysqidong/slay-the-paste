const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('../deepseek/compat.cjs');
const out=path.join(process.argv[3],"resources/app/out");
const main=path.join(out,"main/main.js"),clip=path.join(out,'renderer/assets/clip-BQWEK11O.js');
let m=fs.readFileSync(main,'utf8'),s=fs.readFileSync(clip,'utf8');
function swap(a,b){
 assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);
}
swap("  const test=pointer.test;",'  const test=pointer.test;\n  if(test===0)localStorage.removeItem("es.snip.lastShape");');
swap("      for(const [id,main,kind] of [['rect','shape','rect'],['arrow','shape','arrow'],['text','shape','text'],['pixelate','filter','pixelate'],['pen','draw','free']]){",[
'      const group=document.querySelector("#es-dock [data-act=shapes]");',
'      assert.ok(group,"one shape group required");',
'      for(const key of ["rect","circle","arrow"])assert.ok(!document.querySelector("#es-dock [data-act="+key+"]"));',
'      assert.equal(group.dataset.shape,"rect");',
'      const chooseSub=k=>document.querySelector("#es-panel [data-shape="+k+"]").click();',
'      press("shapes");',
'      assert.deepEqual([...document.querySelectorAll("#es-panel [data-shape]")].map(b=>b.dataset.shape),["rect","circle","arrow"]);',
'      for(const kind of ["rect","arrow","circle"]){',
'        chooseSub(kind);assert.equal(shape,kind);assert.equal(group.dataset.shape,kind);',
'        assert.equal(group.getAttribute("aria-pressed"),"true");',
'        assert.ok(document.querySelector("#es-panel [data-shape="+kind+"]").getAttribute("aria-pressed")==="true");',
'      }',
'      await new Promise(r=>setTimeout(r,100));',
'      const tb=group.parentElement.getBoundingClientRect(),sub=document.getElementById("es-panel").getBoundingClientRect();',
'      const box=[Math.min(tb.x,sub.x),Math.min(tb.y,sub.y),Math.max(tb.right,sub.right),Math.max(tb.bottom,sub.bottom)];',
'      renderSend("shape_view",[box]);await new Promise(r=>setTimeout(r,120));',
'      for(const [id,main,kind] of [["text","shape","text"],["pixelate","filter","pixelate"],["pen","draw","free"]]){'
].join("\n"));
swap('      press("rect");','      press("shapes");assert.equal(shape,"circle");chooseSub("rect");');
swap('      assert.equal(object.strokeWidth,5);',[
'      assert.equal(object.strokeWidth,5);',
'      for(const [key,x1,y1,x2,y2] of [["circle",800,465,885,555],["arrow",610,580,760,605]]){',
'         chooseSub(key);',
'         paint(upper,"mousedown",x1,y1);paint(document,"mousemove",x2,y2);paint(document,"mouseup",x2,y2);',
'         assert.equal(fabricCanvas.getActiveObject()?.形状,key,"drawing "+key);',
'      }',
'      renderSend("test_report",["PASS one shape group, drawing rectangle, circle, arrow, pen, style and color"]);'
].join("\n"));
swap("    if(step===13){","    if(step===13){\n      assert.equal(document.querySelector('#es-dock [data-act=shapes]').dataset.shape,'arrow');renderSend('test_report',['PASS remembered arrow after capture reload']);");
m=m.replace("let lastImage;",[
'mainOn("shape_view",([box])=>{',
' assertTest.ok(instance.webContents.isOffscreen()&&!instance.isVisible());',
' const [l,t,r,b]=box.map(x=>Math.round(x*1.25));',
' const img=lastImage.crop({x:l-12,y:t-12,width:r-l+24,height:b-t+24});',
' node_fs.writeFileSync(node_path.join(profile,"shape-preview.png"),img.toPNG());',
'});',
'let lastImage;'
].join("\n"));
fs.writeFileSync(main,m);fs.writeFileSync(clip,s);
