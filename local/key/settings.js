"use strict";
const el=id=>document.getElementById(id);
const input=el("key"),save=el("save"),clear=el("clear"),state=el("state"),note=el("note");
const labels={saved:"本机已保存",environment:"使用环境变量",empty:"未设置",locked:"无法读取"};
let busy=false,confirmClear=false;
function reset(){
 confirmClear=false;clear.textContent="清除密钥";
 save.disabled=busy||!input.value.trim();clear.disabled=busy;
}
function message(value,error=false){
 note.dataset.error=String(error);note.textContent=value;
}
async function update(action){
 if(busy)return;
 const value=input.value.trim();
 if(action==="save"&&!value)return;
 busy=true;reset();
 try{
  const result=await (action==="save"?keySettings.save(value):keySettings[action]());
  if(result.error==="invalid")return message("密钥格式不正确，请复制完整密钥，不要包含空格。",true);
  if(result.error)throw Error();
  input.value="";
  const source=result.source;
  state.textContent=labels[source];
  state.dataset.ready=String(source==="saved"||source==="environment");
  clear.hidden=source!=="saved"&&source!=="locked";
  input.placeholder=source==="saved"?"如需更换，请粘贴新密钥":"粘贴 API 密钥";
  if(source==="locked")message("无法解密保存的密钥。请重新填写或清除。",true);
  else if(source==="environment")message("正在读取 DEEPSEEK_API_KEY。保存新密钥后会优先使用新值。");
  else if(action==="save")message("已加密保存。可关闭窗口并在识字或翻译面板点击「重试」。");
  else if(action==="clear")message("已清除本机保存的密钥。");
  else message("密钥由 Windows 加密保存在当前用户账户下。保存后立即生效。");
 }catch{message("操作失败，请检查本机加密服务与目录权限。",true);}
 finally{busy=false;reset();}
}
input.oninput=reset;
save.onclick=()=>update("save");
clear.onclick=()=>{
 if(confirmClear)return update("clear");
 confirmClear=true;clear.textContent="确认清除";
 message("再次点击确认清除。系统环境变量不会被删除。");
};
el("cancel").onclick=()=>window.close();
document.addEventListener("keydown",e=>{
 if(e.key==="Escape")window.close();
 if(e.key==="Enter"&&e.target===input&&!e.isComposing)update("save");
});
update("status");
