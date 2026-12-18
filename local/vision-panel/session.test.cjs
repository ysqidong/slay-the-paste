const assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {install}=require(require("node:path").join(process.argv[2],"snip-vision.cjs"));
(async()=>{
const handlers={},states=[],wc=new EventEmitter(),clip={webContents:wc,isDestroyed:()=>false};
wc.mainFrame={};wc.isDestroyed=()=>false;wc.send=(key,data)=>{assert.equal(key,'es-vision:state');states.push(data);};
const ev={sender:wc,senderFrame:wc.mainFrame};
const png=Buffer.from("89504e470d0a1a0a0000000d49484452000000100000001008060000001ff3ff610000000049454e44ae426082","hex");
let calls=0,stops=0,fetchOK=false,copy="";
install({ipcMain:{handle:(name,fn)=>{handlers[name]=fn;}},clipboard:{writeText:v=>{copy=v;}}},()=>clip,{api:{
 key:"fake",request:async(url,opts)=>{
  calls++;
  if(!fetchOK)return new Promise((resolve,reject)=>opts.signal.addEventListener("abort",()=>{stops++;reject(Error('cancelled'));}));
  return new Response('data: {"choices":[{"delta":{"content":"ABC"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
 }}});
const open=(id,pic=png,e=ev)=>handlers["es-vision:open"](e,"ocr",new Uint8Array(pic).buffer,id);
const act=(a,id)=>handlers["es-vision:action"](ev,a,id);
const settle=()=>new Promise(r=>setTimeout(r,35));
assert.equal(open(1,png,{...ev,senderFrame:{}}),false);assert.equal(calls,0);
assert.equal(open(1),true);assert.equal(open(2),true);assert.equal(calls,1);
assert.equal(await act('dismiss',1),false);assert.equal(stops,0);
await act('cancel',2);assert.equal(stops,1);assert.equal(states.at(-1).phase,'cancelled');
fetchOK=true;await act('retry',2);await settle();
assert.equal(states.at(-1).text,'ABC');assert.equal(states.at(-1).phase,'ready');
await act('copy',2);assert.equal(copy,'ABC');
assert.equal(open(3),true);assert.equal(calls,2);
const changed=Buffer.from(png);changed[changed.length-1]=4;fetchOK=false;
assert.equal(open(4,changed),true);assert.equal(calls,3);assert.equal(states.at(-1).text,'');
await act('dismiss',4);assert.equal(stops,2);
assert.equal(open(5),true);wc.emit('did-start-navigation');await settle();
assert.equal(stops,3);assert.equal(await act('copy',5),false);
assert.equal(wc.listenerCount('did-start-navigation'),0);
console.log('PASS panel isolation, deduplication, crop changes, cached text, cancel, retry, dismissal, reload');
})().catch(e=>{console.error(e);process.exitCode=1;});
