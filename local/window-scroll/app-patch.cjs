module.exports=({replace,before,after})=>{
 before("function closeLongControl() {",'const snipScroll=require("./snap-long.cjs").create(electron,()=>clipWindow,mainSend,requestLongControlStop);');
 after("function closeLongControl() {","  snipScroll.clear();");
 after('  longControlPhase = "finishing";','  snipScroll.clear();');
 after('    mainSend(win.webContents, "long_control_init", [info]);\n    win.showInactive();',
 '    if(data.snap){try{snipScroll.open(display,data,win);}catch{snipScroll.clear();}}');
 replace('function createSuperRecorderWindow(fixed) {',[
 'const snapRecord=require("./snap-record.cjs");',
 'snapRecord.install(electron,()=>clipWindow,createSuperRecorderWindow,()=>checkWin(_recorderTipWin)||longCompactActive);',
 'mainOn("snap_record_failed",(_args,ev)=>{',
 '  if(!checkWin(_recorder)||ev.sender!==_recorder.webContents)return;',
 '  const owner=_recorder;_recorder=null;',
 '  if(checkWin(_recorderTipWin))_recorderTipWin.close();',
 '  if(!owner.isDestroyed())owner.destroy();',
 '  if(electron.Notification.isSupported())new electron.Notification({title:"eSearch",body:"未能取得录制画面。请确认窗口仍处于打开状态，再重新选择。"}).show();',
 '});',
 'function createSuperRecorderWindow(fixed,windowId) {',
 '  if(fixed?.windowSource && !/^window:[0-9]+:/.test(windowId||""))return;',
 '  if(fixed && checkWin(_recorderTipWin))return;'
 ].join('\n'));
 replace('    const tip = createRecorderTipWindow(fixed.rect, fixed.r, fixed.id);',
 '    const tip = fixed.windowSource ? snapRecord.control(electron,recorder,mainSend) : createRecorderTipWindow(fixed.rect, fixed.r, fixed.id);\n    if(fixed.windowSource)_recorderTipWin=tip;');
 before('      mainSend(tip.webContents, "recordCamera", [','      if(fixed.windowSource)return;');
 before('    electron.desktopCapturer.getSources({ types: ["screen"] }).then((sources) => {',[
 '    if(fixed?.windowSource){',
 '      mainSend(recorder.webContents,"superRecorderInit",[windowId,fixed]);',
 '      return;',
 '    }'
 ].join('\n'));
}
