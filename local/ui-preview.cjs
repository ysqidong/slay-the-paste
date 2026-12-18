// Visual regression harness. Run after ui-test.cjs generates the isolated app.
const fs=require("node:fs"),path=require("node:path"), assert=require("node:assert/strict");
const root=process.argv[2];
assert.ok(path.basename(root).startsWith("eSearch-offscreen-"));
const app=path.join(root,"resources/app/out");
const file=path.join(app,"main/main.js"),clip=path.join(app,"renderer/assets/clip-BQWEK11O.js");
let main=fs.readFileSync(file,"utf8");
main=main.replace("instance, step=0;","instance, step=12;")
.replace("mainOn('clip_close',()=>{",`mainOn('shot',([name])=>{
  if(!["before","selected","marked","full","target"].includes(name))return;
  let img=lastImage;
  const box=name==="full"?{x:1620,y:1250,width:940,height:190}:{x:370,y:200,width:1120,height:675};
  node_fs.writeFileSync(node_path.join(profile,name+".png"),img.crop(box).toPNG());
  report("saved "+name);
});
mainOn('clip_close',()=>{report("DONE");electron.app.exit(0);`);
fs.writeFileSync(file,main);
let source=fs.readFileSync(clip,"utf8");
const backdrop=`
  // A fictitious desktop folder. No files, actual screen or clipboard are read.
  const d=document.createElement("canvas");d.width=2560;d.height=1440;
  const g=d.getContext("2d");g.scale(1.25,1.25);
  function fill(x,y,w,h,c,r=0) {g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();}
  function line(x,y,w,h=1){fill(x,y,w,h,"#e6e9ef");}
  function label(str,x,y,size=14,c="#273448",weight=400){g.fillStyle=c;g.font=weight+" "+size+"px Segoe UI,Microsoft Yahei UI";g.fillText(str,x,y);}
  function folder(x,y){
    fill(x,y,11,8,"#e6a128",2);fill(x,y+3,24,15,"#ecac36",2);
    fill(x+1,y+5,22,10,"#fffbe0",1);fill(x,y+7,24,13,"#ffcd55",2);
    fill(x+3,y+8,18,1,"#ffdf95");
  }
  fill(0,0,2048,1152,"#e7eff8");
  fill(173,98,1250,778,"#fff",12);fill(173,98,1250,122,"#f7f9fc",12);
  fill(173,166,1250,54,"#f7f9fc");line(173,220,1250);
  folder(364,184);label("此电脑",402,199);label("›",460,200,19,"#8590a1");label("图片",489,199);
  label("›",538,200,19,"#8590a1");label("项目素材",566,199);
  label("排序  ⌄",966,199,13);label("查看  ⌄",1052,199,13);
  line(331,224,1,652);
  label("名称",391,283,13,"#607188");label("修改日期",697,283,13,"#607188");label("类型",905,283,13,"#607188");
  line(674,264,1,25);line(881,264,1,25);line(373,298,725);
  const names=["产品截图","图标与插画","界面设计","演示文稿","用户手册"];
  for(let i=0;i<names.length;i++){
    const y=310+i*44;
    if(i===1)fill(379,y-6,708,40,"#e5f2ff",4);
    folder(392,y+4);label(names[i],430,y+20);
    label("2026/12/"+(15-i)+"  "+(16-i)+":2"+(7-i),697,y+20,13,"#596777");
    label("文件夹",905,y+20,13,"#596777");
  }
  fill(0,1104,2048,48,"#d8e3f0");line(0,1104,2048);
  label("20:15",1988,1125,13);label("2026/12/15",1968,1142,12);
  pix.set(g.getImageData(0,0,d.width,d.height).data);
`;
source=source.replace('  const wx={type:"normal",window:[],screen:',()=>backdrop+'  const wx={type:"normal",window:[],screen:');
const test=`
    if(step===12){
      const snap=async name=>{
        await new Promise(r=>setTimeout(r,260));
        renderSend("shot",[name]);
        await new Promise(r=>setTimeout(r,55));
      };
      document.onmousemove(evt(401,364));
      await snap("before");
      snip.windows=[{z:1,r:[474,435,884,50]}];
      snip.shift=true; showSnipTarget();await snap("target");holdSnipShift(false);
      clipEl.onmousedown(evt(367,247));document.onmouseup(evt(1096,545));
      await snap("selected");
      press("rect");
      draw("rect","start",482,436,649,482);previewShape=null;hisPush();
      press("arrow");
      draw("arrow","start",829,541,661,471);previewShape=null;hisPush();
      fabricCanvas.renderAll();
      await snap("marked");
      press("arrow");
      fabricCanvas.clear();
      finalRect=quickPreview.workRect();drawClip();followBar();showBars(true);
      await snap("full");
      press("close");
      return;
    }
`;
source=source.replace("    if(step===9||step===10){",()=>test+"    if(step===9||step===10){");
fs.writeFileSync(clip,source);
