using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
class Host {
 [StructLayout(LayoutKind.Explicit,Size=40)] struct Input {
  [FieldOffset(0)] public int type;
  [FieldOffset(8)] public ushort key;
  [FieldOffset(12)] public int flags;
 }
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
 [DllImport("user32.dll")] static extern uint SendInput(uint n,Input[] input,int size);
 // Only three fixed NVIDIA actions. Called after a user click and shortcut verification.
 static int Nvidia(string action){
  if(Process.GetProcessesByName("NVIDIA Overlay").Length==0)return 8;
  if(action!="full"&&action!="enable"&&action!="replay")return 9;
  foreach(int mod in new int[]{16,17,18,91,92,120,121})if(GetAsyncKeyState(mod)<0)return 10;
  ushort fn=(ushort)(action=="full"?120:121);
  ushort[] keys=action=="enable"?new ushort[]{18,16,fn}:new ushort[]{18,fn};
  Input[] events=new Input[keys.Length*2];
  for(int i=0;i<keys.Length;i++){
   events[i]=new Input{type=1,key=keys[i]};
   events[events.Length-1-i]=new Input{type=1,key=keys[i],flags=2};
  }
  return SendInput((uint)events.Length,events,40)==events.Length?0:11;
 }
 static int Main(string[] args){
  return args.Length==2&&args[0]=="nvidia"?Nvidia(args[1]):9;
 }
}
