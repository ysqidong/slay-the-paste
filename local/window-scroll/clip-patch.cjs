module.exports=({replace,before,after,load})=>{
 before("function initRecord() {",load("picker.js"));
 after("async function closeWin() {","  snapWindowPicker.clear();");
 before('    record:\'<rect x="2.5" y="5.5" width="13" height="13" rx="2.5"/><path d="M15.5 10 21 7v10l-5.5-3"/><circle cx="7" cy="10" r="1.5" fill="#ee5252" stroke="none"/>\',',
 '    recordWindow:\'<rect x="2.5" y="3.5" width="19" height="17" rx="2.5"/><path d="M3 8h18M6 5.8h.1M9 5.8h.1"/><circle cx="12" cy="14.2" r="3" stroke="none" fill="#ff696f"/>\',');
 after('  add("record","录制选区",()=>toolsX.record.f());','  add("recordWindow","录制应用窗口",()=>snapWindowPicker.open());');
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
