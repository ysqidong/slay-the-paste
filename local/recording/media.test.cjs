"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),cp=require("node:child_process"),fs=require("node:fs");
const folder=process.argv[2],bin=path.join(folder,"rec-kit","ffmpeg.exe");
const engine=require(path.join(folder,"rec-kit","engine.cjs"));
const out=fs.mkdtempSync(path.join(folder,"synthetic-"));
let count=0,events=[];
const timer=setTimeout(()=>{console.error("timeout");rec.command('stop');process.exitCode=1;},22000);
const rec=engine.recording({fixture:true},out,e=>{
 console.log(e.phase,e.mask,e.hw,e.warning||"");
 events.push(e.phase);
 if(e.phase==="recording"&&!count){
  count++;setTimeout(()=>rec.command("system"),300);
  setTimeout(()=>rec.command("mic"),600);
  setTimeout(()=>rec.command("pause"),1350);
 }else if(e.phase==="paused"){
  count++;setTimeout(()=>rec.command("pause"),450);
 }else if(e.phase==="recording"&&count===2){
  count++;setTimeout(()=>rec.command("stop"),1200);
 }
});
rec.start();
rec.finished.then(({file,reason})=>{
 clearTimeout(timer);
 console.log("saved",file,reason);assert.ok(file);assert.equal(reason,"");assert.ok(events.includes("paused"));assert.equal(count,3);
 // Preserve MP4 timestamps while decoding. The null muxer otherwise rounds to average fps.
 const log=cp.spawnSync(bin,["-hide_banner","-i",file,"-af","volumedetect","-fps_mode","passthrough","-enc_time_base:v","demux","-f","null","-"],{windowsHide:true,encoding:"utf8"});
 console.log(log.stderr.split(/\r?\n/).filter(l=>/Duration|Video:|Audio:|max_volume|frame=/.test(l)).slice(0,9).join("\n"));
 assert.equal(log.status,0);assert.match(log.stderr,/Video: h264.*640x360/);assert.match(log.stderr,/Audio: aac/);
 assert.match(log.stderr,/Duration: 00:00:0[234]/);assert.doesNotMatch(log.stderr,/non.monoton|corrupt/i);
 assert.match(log.stderr,/max_volume: -1[0-9]\.\d+ dB/);
 const probe=path.join(path.dirname(folder),"tools","ffmpeg-2026-12-14-git-60a52807d7-essentials_build","bin","ffprobe.exe");
 const report=JSON.parse(cp.execFileSync(probe,["-v","error","-show_entries","stream=duration,time_base:packet=stream_index,dts","-of","json",file],{windowsHide:true,encoding:"utf8"}));
 assert.ok(Math.abs(report.streams[0].duration-report.streams[1].duration)<0.22);
 for(const i of [0,1]){
  const pts=report.packets.filter(p=>p.stream_index===i).map(p=>p.dts);
  assert.ok(pts.length>75&&pts.every((v,k)=>k===0||v>pts[k-1]));
 }
 const rgb=cp.execFileSync(bin,["-v","error","-i",file,"-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"],{windowsHide:true});
 let red=0,blue=0;for(let i=0;i<rgb.length;i+=3){if(rgb[i]>180&&rgb[i+1]<50&&rgb[i+2]<50)red++;if(rgb[i]<50&&rgb[i+1]<50&&rgb[i+2]>180)blue++;}
 assert.ok(red>1000&&blue>1000);
 console.log("PASS H.264, audio, pause, resume, stop, playable merged MP4, red and blue pixels",red,blue);
}).catch(e=>{console.error(e.message);process.exitCode=1;});
