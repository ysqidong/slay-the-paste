"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const valid=v=>typeof v==="string"&&/^[\x21-\x7e]{8,512}$/.test(v);
function makeVault(dir,safe,env=process.env){
 const file=path.join(dir,"deepseek-key.bin");
 function state(){
  try{
   if(!fs.existsSync(file)){
    const value=env.DEEPSEEK_API_KEY?.trim()||"";
    return {source:value?"environment":"empty",value};
   }
   if(safe.isEncryptionAvailable()){
    const value=safe.decryptString(fs.readFileSync(file));
    if(valid(value))return {source:"saved",value};
   }
  }catch{}
  return {source:"locked",value:""};
 }
 function save(value){
  if(typeof value!=="string"||!valid(value.trim()))throw Error("invalid");
  if(!safe.isEncryptionAvailable())throw Error("unavailable");
  const data=safe.encryptString(value.trim());
  const tmp=file+"."+crypto.randomUUID()+".tmp";
  fs.mkdirSync(dir,{recursive:true});
  try{
   fs.writeFileSync(tmp,data,{flag:"wx",mode:0o600});
   fs.renameSync(tmp,file);
  }finally{fs.rmSync(tmp,{force:true});}
 }
 return {save,read:()=>state().value,status:()=>state().source,clear:()=>fs.rmSync(file,{force:true})};
}
module.exports={makeVault};
