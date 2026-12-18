'use strict';
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [src,dest]=process.argv.slice(2);
const file="clip-BQWEK11O.js";
let s=fs.readFileSync(path.join(src,file),"utf8");
assert.equal(crypto.createHash("sha256").update(s).digest("hex").toUpperCase(),"35831738DB04362CBFD0AD604AB9AAE06B0536C5C40D29E11178C6C1A6D623D8");
function change(a,b){
 assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);
}
function after(a,b){change(a,a+"\n"+b);}
const css=[
 '#es-dock button[data-act="shapes"]{width:36px;padding-right:5px}',
 '#es-dock button[data-act="shapes"]::after{content:"";position:absolute;right:4px;bottom:5px;width:0;height:0;border-left:4px solid transparent;border-bottom:4px solid currentColor}',
 '#es-panel button[data-shape]{width:27px;height:25px}',
 '#es-panel button[data-shape] svg{width:17px;height:17px}',
 '#es-panel button[data-shape][aria-pressed=true]{color:white;background:#187aeb}'
].join("\n");
change('  add("rect","矩形");add("circle","圆形");add("arrow","箭头");add("pen","画笔");',[
 '  style.textContent+="\\n"+'+JSON.stringify(css)+';',
 '  const groupedShapes={rect:"矩形",circle:"圆形",arrow:"箭头"};',
 '  const isGrouped=id=>Object.hasOwn(groupedShapes,id);',
 '  let lastShape="rect";',
 '  try{const saved=localStorage.getItem("es.snip.lastShape");if(isGrouped(saved))lastShape=saved;}catch{}',
 '  function updateShapes(id){',
 '    const active=isGrouped(id);',
 '    if(active&&lastShape!==id){',
 '      lastShape=id;',
 '      try{localStorage.setItem("es.snip.lastShape",id);}catch{}',
 '    }',
 '    const b=buttons.shapes;',
 '    if(b.dataset.shape!==lastShape){',
 '      b.dataset.shape=lastShape;',
 '      b.setAttribute("aria-label","图形 · "+groupedShapes[lastShape]+"（矩形、圆形、箭头）");',
 '      b.innerHTML=\'<svg viewBox="0 0 24 24" aria-hidden="true">\'+glyphs[lastShape]+\'</svg>\';',
 '    }',
 '    b.setAttribute("aria-pressed",String(active));',
 '    b.setAttribute("aria-expanded",String(active));',
 '  }',
 '  const shapeButton=button(dock,"图形",()=>choose(lastShape));',
 '  shapeButton.dataset.act="shapes";shapeButton.setAttribute("aria-controls","es-panel");',
 '  buttons.shapes=shapeButton;updateShapes("");',
 '  add("pen","画笔");'
].join('\n'));
after('    const id=current();', '    updateShapes(id);');
after('    if(!kind||id==="move")return;',[
 '    if(isGrouped(id)){',
 '      for(const [key,label] of Object.entries(groupedShapes)){',
 '        const b=button(panel,label,()=>{if(current()!==key)choose(key);},key);',
 '        b.dataset.shape=key;b.setAttribute("aria-pressed",String(id===key));',
 '      }',
 '      split(panel);',
 '    }'
].join('\n'));
change('    const active=buttons[current()];','    const toolId=current();\n    const active=isGrouped(toolId)?buttons.shapes:buttons[toolId];');
fs.writeFileSync(path.join(dest,file),s);
console.log("PASS built grouped shapes");
