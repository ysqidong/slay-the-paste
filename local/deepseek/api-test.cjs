const assert=require("node:assert/strict");
const {ask,validate,describe,install}=require('./snip-vision.cjs');
const img=Buffer.from('89504e470d0a1a0a0000000d49484452000000100000001008060000001ff3ff610000000049454e44ae426082','hex');
const ok=async()=>{
  const stream=': keepalive\n\ndata: {"choices":[{"delta":{"content":"图"}}]}\n\ndata: {"choices":[{"delta":{"content":"书"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n';
  const bytes=Buffer.from(stream);
  return new Response(new ReadableStream({start(c){for(const n of bytes)c.enqueue(Uint8Array.of(n));c.close();}}),{headers:{'Content-Type':'text/event-stream'}});
};
(async()=>{
 assert.throws(()=>validate('ocr',Buffer.from('junk')));
 assert.throws(()=>validate('other',img));
 const opts={key:"fixture",timeout:2000};
 for(const mode of ['ocr','zh','en']){
  let calls=0,msgs=[];
  const result=await ask(mode,img,{...opts,change:v=>msgs.push(v),request:async(url,init)=>{
    calls++;assert.equal(url,'https://api.deepseek.com/chat/completions');assert.equal(init.redirect,'error');
    const obj=JSON.parse(init.body);
    assert.equal(obj.model,"deepseek-flash");assert.equal(obj.thinking.type,'disabled');
    const contents=obj.messages.at(-1).content;
    assert.equal(contents.find(i=>i.type==='image_url').image_url.url,'data:image/png;base64,'+img.toString("base64"));
    assert.match(contents.find(i=>i.type==="text").text,mode==='ocr'?/原文/:mode==='zh'?/简体中文/:/英文/);
    assert(!init.body.includes("fixture"));
    return ok();
  }});
  assert.equal(calls,1);assert.equal(result,"图书");assert.equal(msgs.at(-1),"图书");
 }
 for(const status of [401,402,413,429,503]){
  await assert.rejects(ask("ocr",img,{...opts,request:async()=>new Response('private server text',{status})}),e=>!describe(e).includes('private')&&describe(e).length>5);
 }
 const hang=async(_,o)=>new Promise((resolve,reject)=>o.signal.addEventListener("abort",()=>reject(o.signal.reason),{once:true}));
 await assert.rejects(ask('ocr',img,{...opts,timeout:55,request:hang}),e=>describe(e).includes('超时'));
 const controller=new AbortController();
 const op=ask('zh',img,{...opts,signal:controller.signal,request:hang});
 controller.abort();await assert.rejects(op);
 await assert.rejects(ask("ocr",img,{...opts,key:"",request:()=>{throw Error("no API call allowed")}}),e=>describe(e).includes("密钥"));
 assert.equal(typeof install,"function");
 console.log("PASS DeepSeek OCR + zh/en, streamed UTF-8, bad key, billing, limits, cancel, timeout, no key or response in errors");
})().catch(err=>{console.error(err);process.exitCode=1});
