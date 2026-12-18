const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const [src,dst]=process.argv.slice(2);
const clip="clip-BQWEK11O.js";
function load(name,hash){
  const code=fs.readFileSync(path.join(src,name),"utf8");
  assert.equal(crypto.createHash("sha256").update(code).digest("hex").toUpperCase(),hash,name);
  return code;
}
const extra=name=>fs.readFileSync(path.join(__dirname,"history-"+name),"utf8").trim();
let s=load(clip,"165146EB9790CB9147A334D0D231292DD1DAE29CDF7165173ABF34F7860F5DDD");
function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
const js=extra("ui.js").replace("RECALL_CSS",()=>JSON.stringify(fs.readFileSync(path.join(__dirname,"history.css"),"utf8")));
patch("const quickPreview = (() => {",js+"\nconst quickPreview = (() => {");
patch("  quickPreview.ready();","  quickPreview.ready();\n  snipRecall.start();");
patch("  if (blob) await writeImage(blob);","  if (blob) await copySnipBlob(blob);");
patch("      await writeImage(\n        new Blob([copyBuffer]", "      await copySnipBlob(\n        new Blob([copyBuffer]");
patch("function getClipPhoto() {","function getClipPhoto() {\n  if(snipRecall.active)return snipRecall.canvas;");
patch('    if (store.get("鼠标快捷键.右键") === "取色器") pickColor(e25);','    if (!snip.mode && store.get("鼠标快捷键.右键") === "取色器") pickColor(e25);');
fs.writeFileSync(path.join(dst,clip),s);
s=load("main.js","E31E06AFA54708E9741F22E12355B19221E7C1F6D6D27D7FB404D002B10234BA");
const start=s.indexOf('mainOn("copy_image",'),end=s.indexOf('mainOn("clip_mac_app",',start);
assert.ok(start>0 && end>start);
patch(s.slice(start,end),extra("main.js")+"\n");
fs.writeFileSync(path.join(dst,"main.js"),s);
const screen="screenShot-DNkyzGJ5.js";
fs.writeFileSync(path.join(dst,screen),load(screen,"2A498F738E7F9780673B3A2403AEC0B104C6FD932A7FEA9C2021E6194D64552D"));
