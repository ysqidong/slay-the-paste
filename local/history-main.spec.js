assertTest.ok(profile.includes("eSearch-offscreen-")&&node_path.basename(profile)==="test-data",profile);
const archivePath=node_path.join(profile,"CaptureHistory");
let rejectWrite=false,closing=false;
async function fakeWrite(buffer){if(rejectWrite)throw Error("intentional write failure");copied.push(Buffer.from(buffer));}
const act=(...args)=>mainHandleData.get('snip_history')(args,{sender:instance.webContents});
async function storageChecks() {
  const api=mainHandleData.get('snip_history');
  await assertTest.rejects(async()=>api(['list'],{sender:{}}));
  await assertTest.rejects(async()=>act('remove','../otherfile'));
  const seed=electron.nativeImage.createFromBitmap(Buffer.from([77,62,83,255]),{width:1,height:1}).toPNG();
  const send=src=>mainOnData.get("copy_image")[0]([seed,"image/png",src],{sender:instance.webContents});
  if(process.argv.includes('--check-persistence')){
    const ids=await act("list");
    assertTest.equal(ids.length,1);
    assertTest.ok(Buffer.from(await act("read",ids[0])).equals(seed));
    await act('clear');
    report('PASS process restart, decrypt and clear');
    report('DONE');electron.app.exit(0);return;
  }
  await act('clear');
  rejectWrite=true;
  await assertTest.rejects(()=>send('snip'));
  rejectWrite=false;
  await send(undefined);
  assertTest.equal((await act("list")).length,0);
  report("PASS unrelated and failed writes excluded, invalid sender/id refused");
  await send('snip');
  const first=(await act('list'))[0];
  assertTest.ok(first);
  await Promise.all(Array.from({length:100},()=>send('snip')));
  const ids=await act("list");
  assertTest.equal(ids.length,100);
  assertTest.equal(ids.includes(first),false);
  const files=node_fs.readdirSync(archivePath);
  assertTest.equal(files.length,100);
  assertTest.equal(node_fs.readFileSync(node_path.join(archivePath,files[0])).includes(seed.subarray(0,8)),false);
  assertTest.ok(Buffer.from(await act("read",ids[99])).equals(seed));
  await act('clear');
  report("PASS 101 writes -> latest 100 encrypted, round trip lossless");
  copied.length=0;
  await send("snip");
  report("DONE");electron.app.exit(0);
}
const bytes=[];
mainOn("clip_close",()=>{
  assertTest.ok(!closing,"duplicate close");
  closing=true;
  setTimeout(async()=>{
    const ids=await act('list');
    assertTest.equal(ids.length,[0,0,1,2,2,2,0,0,0,1,1][step],"history count step "+step);
    assertTest.equal(saved.length,step===3||step===5?1:0);
    assertTest.equal(copied.length,(step>=2&&step<=5)||step===9?1:0);
    if(step===2||step===3){
      assertTest.ok(copied[0].equals(Buffer.from(await act("read",ids[0]))));
      bytes.push(copied[0]);
      if(step===3)assertTest.ok(!bytes[0].equals(bytes[1]));
    }
    if(step===4||step===5){
      const bitmap=img=>electron.nativeImage.createFromBuffer(img).toBitmap();
      assertTest.ok(bitmap(copied[0]).equals(bitmap(bytes[step-4])));
      if(step===5)assertTest.ok(copied[0].equals(node_fs.readFileSync(output)));
    }
    report("PASS "+["right click early","right click on toolbar","copy","annotated save+copy","browse, restore selection, re-copy older","rapid keys, save latest","delete+clear confirmations","empty and input guard","right click during drag","copy to repopulate","pointer right click in history"][step]);
    if(++step===11)return storageChecks();
    copied=[];saved=[];closing=false;
    clipWindowLoaded=false;instance.reload();runInput();
  },55);
});
mainOn("clip_show",()=>{
  if(step===0)fail(Error("early right click failed to cancel"));
  else setTimeout(()=>mainSend(instance.webContents,"test_run",[step]),80);
});
