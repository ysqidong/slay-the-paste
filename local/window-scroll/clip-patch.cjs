module.exports=({replace,before,after,load})=>{
 replace('  add("long","长截图 · 缓慢滚动，按 Alt+S 结束",()=>toolsX.long.f());','  add("long","长截图 · 框内单击自动向下滚动，Alt+S 结束",()=>toolsX.long.f());');
 replace('    renderSend("long_compact_start",[{displayId:nowScreenId,rect:finalRect,ratio,','    renderSend("long_compact_start",[{snap:true,displayId:nowScreenId,rect:finalRect,ratio,');
 before('function startLongInput() {',[
 'let snapAutoScrolling=false;',
 'renderOn("snap_auto_start",()=>{if(longCompact&&longRunning)snapAutoScrolling=true;});',
 'renderOn("snap_auto_reason",([why])=>{snipLongWarning=why==="lost"?"滚动目标已变化，保留已截部分":"已达自动翻页上限";});',
 'renderOn("snap_auto_frame",async()=>{',
 ' if(!snapAutoScrolling||!longCompact||finishingSnipLong)return;',
 ' for(let i=0;longBusy&&i<35;i++)await new Promise(r=>setTimeout(r,35));',
 ' if(!snapAutoScrolling||!longCompact||finishingSnipLong)return;',
 ' await long_s();',
 ' if(snapAutoScrolling&&longCompact&&!finishingSnipLong)require("electron").ipcRenderer.send("snap:height",longX.img?.height||0);',
 '});'
 ].join('\n'));
 replace('    longClipTime=setInterval(()=>{if(longRunning && !finishingSnipLong)long_s();},350);',
 '    snapAutoScrolling=false;\n    longClipTime=setInterval(()=>{if(longRunning&&!snapAutoScrolling&&!finishingSnipLong)long_s();},350);');
 after('  finishingSnipLong=true;','  snapAutoScrolling=false;');
}
