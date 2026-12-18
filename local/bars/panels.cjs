"use strict";
// A capture never changes while it is being inspected. Index only connected
// colour runs hit by the pointer. The label map is discarded with this frame.
const area=r=>r[2]*r[3];
const within=(r,p)=>p.x>=r[0]&&p.y>=r[1]&&p.x<r[0]+r[2]&&p.y<r[1]+r[3];
const contains=(a,b,d=0)=>a[0]<=b[0]+d&&a[1]<=b[1]+d&&a[0]+a[2]+d>=b[0]+b[2]&&a[1]+a[3]+d>=b[1]+b[3];
const same=(a,b,d=3)=>contains(a,b,d)&&contains(b,a,d);
function createSurface(frame){
 const W=frame?.width,H=frame?.height,data=frame?.data;
 if(!data||data.byteLength!==W*H*4||W*H>20000000||data.byteOffset%4)return {find:()=>[]};
 const px=new Uint32Array(data.buffer,data.byteOffset,W*H);
 const ids=new Uint16Array(px.length),found=[null],stack=[];
 function component(x,y){
  const root=y*W+x,color=px[root];
  if(ids[root])return found[ids[root]];
  if(found.length>=65535)return null;
  // Single pixels (texture, type antialiasing) do not define controls.
  if(px[root-1]!==color&&px[root+1]!==color&&px[root-W]!==color&&px[root+W]!==color)return null;
  const id=found.length;found.push(null);
  let x1=x,y1=y,x2=x,y2=y,count=0;
  stack.length=0;stack.push(root);
  while(stack.length){
   const offset=stack.pop();
   if(ids[offset])continue;
   const row=(offset/W)|0,base=row*W;
   let a=offset,z=offset+1;
   while(a>base&&!ids[a-1]&&px[a-1]===color)a--;
   while(z<base+W&&!ids[z]&&px[z]===color)z++;
   ids.fill(id,a,z);count+=z-a;
   x1=Math.min(x1,a-base);x2=Math.max(x2,z-1-base);
   y1=Math.min(y1,row);y2=Math.max(y2,row);
   for(let stride=-W;stride<=W;stride+=2*W){
    if(a+stride<0||z+stride>px.length)continue;
    let run=false;
    for(let j=a+stride,end=z+stride;j<end;j++){
     if(!ids[j]&&px[j]===color){
      if(!run)stack.push(j);
      run=true;
     }else run=false;
    }
   }
  }
  const w=x2+1-x1,h=y2+1-y1;
  if(w<12||h<10||count<.27*w*h)return null;
  // Keep the surrounding one-pixel outline of a bordered card.
  let pad=0;
  if(x1>0&&y1>0&&x2<W-1&&y2<H-1){
   const line=px[(y1-1)*W+((x1+x2)>>1)];
   if(line!==color){
    let strong=0,outside=0;
    for(let k=1;k<=7;k++){
     const x=x1+Math.floor(w*k/8),y=y1+Math.floor(h*k/8);
     for(const i of [(y1-1)*W+x,(y2+1)*W+x,y*W+x1-1,y*W+x2+1])strong+=+(px[i]===line);
     for(const i of [(y1-2)*W+x,(y2+2)*W+x,y*W+x1-2,y*W+x2+2])outside+=+(px[i]!==line);
    }
    if(strong>=24&&outside>=18)pad=1;
   }
  }
  return found[id]=[x1-pad,y1-pad,w+2*pad,h+2*pad];
 }
 function find(p,base,scale=1){
  const x=Math.floor(p.x),y=Math.floor(p.y),hit=[],seen=new Set();
  const probe=(u,v)=>{
   if(u<0||v<0||u>=W||v>=H)return;
   const i=v*W+u;
   if(ids[i]&&seen.has(ids[i]))return;
   const r=component(u,v);
   if(ids[i])seen.add(ids[i]);
   if(!r||r[2]<18*scale||r[3]<13*scale||!within(r,p)||!contains(base,r,1)||same(r,base,2))return;
   hit.push(r);
  };
  // Look on either side of strokes so the text itself is not the target.
  probe(x,y);
  for(const d of [Math.ceil(3*scale),Math.ceil(9*scale),Math.ceil(15*scale)]){
   for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]])probe(x+d*a,y+d*b);
  }
  // Sample the parent surface on both axes. This works with rounded cards
  // on a differently shaded column, even if the card does not have a border.
  for(let i=0;i<hit.length&&i<6;i++){
   const [l,t,w,h]=hit[i],cx=l+(w>>1),cy=t+(h>>1);
   for(const d of [1,Math.ceil(5*scale)]){
    probe(l-d,cy);probe(l+w+d-1,cy);probe(cx,t-d);probe(cx,t+h+d-1);
   }
  }
  return hit;
 }
 return {find};
}
const ignored=new Set([5,6,7,8,9,10,13,15,19,21,39,41,42,51,61]);
function compose({p,base,desktop,plates=[],edges=[],controls=[],scale=1}){
 const pool=[],threshold=Math.max(3,Math.round(scale*2));
 function offer(r,priority){
  if(!r.every(Number.isFinite)||r[2]<15*scale||r[3]<11*scale||!within(r,p)||!contains(base,r,1)||same(r,base,threshold))return;
  if(pool.some(c=>same(c.r,r,threshold)))return;
  pool.push({r,priority});
 }
 for(const r of plates)offer(r,1);
 for(const box of controls){
  const role=box[4],r=box.slice(0,4);
  if(ignored.has(role))continue;
  if(plates.some(a=>contains(a,r,2)&&area(a)<area(r)*1.6))continue;
  offer(r,2);
 }
 for(const r of edges){
  if(r[2]<22*scale||r[3]<16*scale)continue;
  // A contour surrounding a few glyphs inside a bubble is not a sub-card.
  if(plates.some(a=>contains(a,r,2)&&!same(a,r,threshold)&&
     (r[3]<32*scale||area(a)<area(r)*2.6)))continue;
  offer(r,3);
 }
 pool.sort((a,b)=>area(a.r)-area(b.r)||a.priority-b.priority);
 const out=[];
 for(const {r} of pool){
  const child=out.at(-1);
  if(!child||contains(r,child,2)&&!same(r,child,threshold))out.push(r);
 }
 out.push(base);
 if(!same(base,desktop)&&contains(desktop,base,3)&&area(desktop)>area(base))out.push(desktop);
 return out;
}
module.exports={createSurface,compose,contains,same,within};
