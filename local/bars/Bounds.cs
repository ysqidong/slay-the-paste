using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Accessibility;

class Bounds {
 [StructLayout(LayoutKind.Sequential)] struct Point {public int x,y;}
 [StructLayout(LayoutKind.Sequential)] struct Rect {public int l,t,r,b;}
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr mode);
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd,out Rect box);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
 [DllImport("user32.dll")] static extern bool ScreenToClient(IntPtr hwnd,ref Point pt);
 [DllImport("user32.dll")] static extern IntPtr ChildWindowFromPointEx(IntPtr hwnd,Point pt,uint flags);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
 [DllImport("oleacc.dll")] static extern int AccessibleObjectFromWindow(IntPtr hwnd,uint obj,ref Guid iid,[MarshalAs(UnmanagedType.Interface)]out IAccessible accessible);
 static int x,y;
 static readonly List<int[]> Hits=new List<int[]>();
 static bool Add(int a,int b,int w,int h,int role){
  if(w<10||h<8||w>65536||h>65536||x<a||y<b||x>=a+w||y>=b+h)return false;
  foreach(int[] v in Hits)if(v[0]==a&&v[1]==b&&v[2]==w&&v[3]==h&&v[4]==role)return true;
  if(Hits.Count<48)Hits.Add(new int[]{a,b,w,h,role});
  return true;
 }
 static void Inspect(IAccessible e,int child){
  try{
   int a,b,w,h;e.accLocation(out a,out b,out w,out h,child);
   if(w<10||h<8)return;
   object role=e.get_accRole(child);
   if(role is int)Add(a,b,w,h,(int)role);
  }catch{}
 }
 static void Hit(IntPtr hwnd){
  Guid id=typeof(IAccessible).GUID;IAccessible item;
  if(AccessibleObjectFromWindow(hwnd,0xfffffffc,ref id,out item)!=0||item==null)return;
  object result=item.accHitTest(x,y);
  if(result==null)return;
  if(result is int&&((int)result)>0)Inspect(item,(int)result);
  var active=result as IAccessible;
  if(active!=null){
   item=active;
   for(int i=0;i<8;i++){
    object h=item.accHitTest(x,y);
    if(h is int){if((int)h!=0)Inspect(item,(int)h);break;}
    var deeper=h as IAccessible;
    if(deeper==null||Object.ReferenceEquals(item,deeper))break;
    item=deeper;
   }
  }
  for(int i=0;i<16&&item!=null;i++){
   Inspect(item,0);
   var parent=item.accParent as IAccessible;
   if(parent==null||Object.ReferenceEquals(parent,item))break;
   item=parent;
  }
 }
 static void Query(string line){
  string[] f=line.Split(' ');if(f.Length!=5)return;
  uint n=uint.Parse(f[0]),pid=uint.Parse(f[2]),owner;
  var hwnd=new IntPtr(long.Parse(f[1]));x=int.Parse(f[3]);y=int.Parse(f[4]);
  Hits.Clear();
  try{
   Rect rect;
   if(hwnd!=IntPtr.Zero&&GetWindowThreadProcessId(hwnd,out owner)!=0&&owner==pid&&IsWindowVisible(hwnd)&&GetWindowRect(hwnd,out rect)&&
      x>=rect.l&&x<rect.r&&y>=rect.t&&y<rect.b){
    IntPtr cur=hwnd;
    for(int k=0;k<10;k++){
     var pt=new Point{x=x,y=y};
     if(!ScreenToClient(cur,ref pt))break;
     var child=ChildWindowFromPointEx(cur,pt,5);
     if(child==IntPtr.Zero||child==cur||!GetWindowRect(child,out rect))break;
     if(!Add(rect.l,rect.t,rect.r-rect.l,rect.b-rect.t,16))break;
     cur=child;
    }
    try{Hit(cur);}catch{}
    if(Hits.Count<3&&cur!=hwnd)try{Hit(hwnd);}catch{}
   }
  }finally{
   var entries=new List<string>();
   foreach(var entry in Hits)entries.Add("["+String.Join(",",entry)+"]");
   Console.WriteLine("["+n+",["+String.Join(",",entries)+"]]");
   Console.Out.Flush();
  }
 }
 [STAThread] static void Main(){
  SetProcessDpiAwarenessContext(new IntPtr(-4));
  for(string line;(line=Console.ReadLine())!=null;){try{Query(line);}catch{break;}}
 }
}
