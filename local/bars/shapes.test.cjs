"use strict";
const assert=require("node:assert/strict");
const {createSurface,compose}=require("./panels.cjs");
let W,H,px,img;
function scene(w,h,c){W=w;H=h;px=new Uint32Array(W*H).fill(c);img={width:w,height:h,data:new Uint8ClampedArray(px.buffer)};}
function box([x,y,w,h],c,r=0){
 for(let j=0;j<h;j++){
  const d=Math.max(0,r-1-Math.min(j,h-j-1)),pad=r?Math.round(r-Math.sqrt(r*r-d*d)):0;
  px.fill(c,(y+j)*W+x+pad,(y+j)*W+x+w-pad);
 }
}
function text(x,y,n,c){for(let i=0;i<n;i++)box([x+10*i,y,7,13],c,1);}
function pick(surface,p,edges=[],controls=[],base=[0,0,W,H],scale=1){
 const results=compose({p,base,desktop:[0,0,W,H],plates:surface.find(p,base,scale),edges,controls,scale});
 for(const r of results)assert.ok(p.x>=r[0]&&p.y>=r[1]&&p.x<r[0]+r[2]&&p.y<r[1]+r[3]);
 return results;
}
for(const [bg,bubble,ink] of [[0xffefefef,0xfffcfcfc,0xff121212],[0xff262626,0xff2b2b2b,0xffcfcfcf],[0xfff9f9f9,0xfff6f6f6,0xff444444]]){
 scene(1280,900,bg);
 const col=[0,65,300,805],top=[0,0,1280,29],card=[342,132,608,319],chat=[404,188,265,66],right=[762,505,315,70];
 box(col,0xffbdc6dd);box(top,0xffbbbcbd);box(card,0xffcbdddd,16);box(chat,bubble,17);box(right,bubble,20);
 text(422,201,18,ink);text(422,222,12,ink);text(780,523,21,ink);
 const t=createSurface(img),p={x:434,y:205};
 assert.deepEqual(pick(t,p).slice(0,2),[chat,card]);
 assert.deepEqual(pick(t,{x:623,y:241})[0],chat);
 assert.deepEqual(pick(t,{x:785,y:530})[0],right);
 assert.deepEqual(pick(t,{x:234,y:205})[0],col);
 assert.deepEqual(pick(t,{x:760,y:15})[0],top);
 assert.deepEqual(pick(t,p,[[419,197,210,37],[341,132,610,321]],[[410,191,202,56,41],[339,127,650,337,20]])[0],chat);
 assert.deepEqual(pick(t,p,[],[],[420,160,110,160])[0],[420,160,110,160]);
}
scene(1000,600,0xfffafafa);
box([40,100,336,188],0xffdddddd,14);box([41,101,334,186],0xfffafafa,13);
text(82,122,9,0xff111111);
let t=createSurface(img);
assert.deepEqual(pick(t,{x:87,y:125})[0],[40,100,336,188]);
assert.deepEqual(pick(t,{x:900,y:530}),[[0,0,1000,600]]);
assert.deepEqual(pick(t,{x:900,y:530},[],[[780,500,148,64,43]])[0],[780,500,148,64]);
assert.deepEqual(pick(t,{x:900,y:530},[],[[780,500,148,64,41]])[0],[0,0,1000,600]);
scene(2560,1440,0xfffafafa);box([0,46,2560,34],0xffeeeeee);box([470,220,420,120],0xfff2f2f2,14);text(520,247,30,0xff242424);
t=createSurface(img);
let start=performance.now();assert.deepEqual(pick(t,{x:522,y:249},[],[],[0,0,2560,1380],1.25)[0],[470,220,420,120]);
const first=performance.now()-start;
start=performance.now();for(let n=0;n<420;n++)pick(t,{x:100+n*4,y:360+(n%21)*5});
console.log("PASS rounded cards, text, nested regions, separators, low contrast, no cross-window, 2K timing ms",first.toFixed(2),((performance.now()-start)/420).toFixed(3));
