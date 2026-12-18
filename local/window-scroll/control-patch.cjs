module.exports=({replace,before,after})=>{
 after('let warnLevel = 0;',[
 'let snapMode="";',
 'renderOn("snap_long_status",([m])=>{',
 ' snapMode=m;update();',
 ' const host=document.getElementById("lc_root");',
 ' Object.assign(host.style,{background:"#24272c",color:"#fff",border:"1px solid #ffffff36",borderRadius:"8px"});',
 ' const header=document.getElementById("lc_head");',
 ' Object.assign(header.style,{background:"#24272c",gap:"5px",padding:"0 7px"});',
 ' Object.assign(status.el.style,{color:"#a2ceff",fontSize:"12px",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"});',
 ' primary.el.style.background="#ffffff15";',
 '});'
 ].join('\n'));
 replace('    status.el.textContent = showWarning ? t(warnLevel === 2 ? "可能漏内容" : "请放慢滚动") : t("抓帧中");',
 '    status.el.textContent=showWarning?t(warnLevel===2?"可能漏内容":"请放慢滚动"):({ready:"框内单击自动滚动",auto:"自动滚动中",manual:"手动滚动中"})[snapMode]||t("抓帧中");');
}
