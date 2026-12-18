module.exports=({replace,before,after})=>{
 before("function closeLongControl() {",'const snipScroll=require("./snap-long.cjs").create(electron,()=>clipWindow,mainSend,requestLongControlStop);');
 after("function closeLongControl() {","  snipScroll.clear();");
 after('  longControlPhase = "finishing";','  snipScroll.clear();');
 after('    mainSend(win.webContents, "long_control_init", [info]);\n    win.showInactive();',
 '    if(data.snap){try{snipScroll.open(display,data,win);}catch{snipScroll.clear();}}');
}
