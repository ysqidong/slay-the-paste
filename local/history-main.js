/* Capture history */
const snipArchive = (() => {
  const fs = require("node:fs/promises");
  const crypto = require("node:crypto");
  const safe = electron.safeStorage;
  const dir = () => node_path.join(electron.app.getPath("userData"),"CaptureHistory");
  const owned = /^\d{13}-[a-f0-9]{16}\.snap$/;
  const limit = 100;
  let tail = Promise.resolve(), warned = false;
  function queue(job) {
    const result = tail.then(job);
    tail = result.catch(()=>{});
    return result;
  }
  function filename(id) {
    if(typeof id!=="string" || !owned.test(id))throw Error("Invalid history ID");
    return node_path.join(dir(),id);
  }
  async function list() {
    let contents;
    try { contents=await fs.readdir(dir(),{withFileTypes:true}); }
    catch(e) { if(e.code==="ENOENT")return []; throw e; }
    return contents.filter(v=>v.isFile() && owned.test(v.name)).map(v=>v.name).sort().reverse();
  }
  // Each image has an independent key. Only the small key goes through OS protection.
  async function seal(data) {
    const key=crypto.randomBytes(32), iv=crypto.randomBytes(12);
    try {
      const wrapped=safe.encryptStringAsync
        ? await safe.encryptStringAsync(key.toString("base64"))
        : safe.encryptString(key.toString("base64"));
      const header=Buffer.alloc(8);
      header.write("ESH1");header.writeUInt32BE(wrapped.length,4);
      const cipher=crypto.createCipheriv("aes-256-gcm",key,iv);
      return Buffer.concat([header,wrapped,iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
    } finally { key.fill(0); }
  }
  async function open(data) {
    const k=8+data.readUInt32BE(4);
    if(data.toString("ascii",0,4)!=="ESH1" || k+28>=data.length)throw Error("Invalid history");
    const wrapped=data.subarray(8,k);
    const raw=safe.decryptStringAsync
      ? (await safe.decryptStringAsync(wrapped)).result
      : safe.decryptString(wrapped);
    const key=Buffer.from(raw,"base64");
    try {
      const cipher=crypto.createDecipheriv("aes-256-gcm",key,data.subarray(k,k+12));
      cipher.setAuthTag(data.subarray(-16));
      return Buffer.concat([cipher.update(data.subarray(k+12,-16)),cipher.final()]);
    } finally { key.fill(0); }
  }
  function save(buffer) {
    return queue(async()=>{
      const contents=await seal(Buffer.from(buffer));
      await fs.mkdir(dir(),{recursive:true});
      const previous=await list();
      const stamp=Math.max(Date.now(),Number(previous[0]?.slice(0,13)||0)+1);
      const final=filename(stamp+"-"+crypto.randomBytes(8).toString("hex")+".snap");
      const temp=final+".tmp";
      try{
        await fs.writeFile(temp,contents,{flag:"wx",flush:true});
        await fs.rename(temp,final);
      }catch(e){
        if(e.code!=="EEXIST")await fs.unlink(temp).catch(()=>{});
        throw e;
      }
      for(const stale of previous.slice(limit-1))await fs.unlink(filename(stale));
    }).catch(()=>{
      if(warned)return;
      warned=true;
      new electron.Notification({title:"eSearch 截图已复制",body:"本机历史未能正常写入或整理，请检查磁盘空间和用户权限。"}).show();
    });
  }
  mainHandle("snip_history",([op,id],event)=>{
    if(!clipWindow || clipWindow.isDestroyed() || event.sender!==clipWindow.webContents)
      throw Error("Capture window required");
    return queue(async()=>{
      const all=await list();
      if(op==="list")return all.slice(0,limit);
      if(op==="clear"){
        for(const entry of all)await fs.unlink(filename(entry));
        return [];
      }
      if(!all.includes(id))throw Error("No such capture");
      if(op==="read")return open(await fs.readFile(filename(id)));
      if(op==="remove"){
        await fs.unlink(filename(id));
        return all.filter(name=>name!==id).slice(0,limit);
      }
      throw Error("Unknown action");
    });
  });
  return {save};
})();
mainOn("copy_image", async ([buffer, type, source],ev) => {
  const record=source==="snip" && ev.sender===clipWindow?.webContents;
  await electron.clipboard.write([
    new electron.ClipboardItem({ [type]: new Blob([buffer], { type }) })
  ]);
  if(record)await snipArchive.save(buffer);
});
mainOn("copy_image_file", async ([buffer, type, source],ev) => {
  const record=source==="snip" && ev.sender===clipWindow?.webContents;
  await writeImageFileToClipboard(node_buffer.Buffer.from(buffer), type);
  if(record)await snipArchive.save(buffer);
});
