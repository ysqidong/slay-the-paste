// Per-recording Windows helper. No persistent hooks or hotkeys.
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Pipes;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Globalization;

[ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator {}
[ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDevices {
 void EnumAudioEndpoints(int flow, int mask, out IntPtr devices);
 void GetDefaultAudioEndpoint(int flow,int role,out IEndpoint endpoint);
}
[ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEndpoint {
 void Activate(ref Guid id,int context,IntPtr parameters,[MarshalAs(UnmanagedType.IUnknown)] out object result);
}
[ComImport,Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudio {
 void Initialize(int mode, uint flags, long duration,long period,IntPtr fmt,IntPtr session);
 void GetBufferSize(out uint frames);
 void GetStreamLatency(out long latency);
 void GetCurrentPadding(out int frames);
 void IsFormatSupported(int mode, IntPtr format,out IntPtr closest);
 void GetMixFormat(out IntPtr fmt);
 void GetDevicePeriod(out long def,out long min);
 void Start();
 void Stop();
 void Reset();
 void SetEventHandle(IntPtr handle);
 void GetService(ref Guid id,[MarshalAs(UnmanagedType.IUnknown)]out object obj);
}
[ComImport,Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ICapture {
 void GetBuffer(out IntPtr data,out uint frames,out uint flags,IntPtr dev,IntPtr qpc);
 void ReleaseBuffer(uint frames);
 void GetNextPacketSize(out uint frames);
}
sealed class Source:IDisposable {
 IAudio audio; ICapture stream;
 int stride,channels,bits,hz,acc; bool floats;
 readonly Queue<float> queued=new Queue<float>();
 static void Free(object c){if(c!=null)Marshal.ReleaseComObject(c);}
 public Source(bool mic){
  IDevices devices=null;IEndpoint device=null;
  try{
   devices=(IDevices)new Enumerator();devices.GetDefaultAudioEndpoint(mic?1:0,0,out device);
   object obj;Guid id=typeof(IAudio).GUID;device.Activate(ref id,23,IntPtr.Zero,out obj);audio=(IAudio)obj;
   IntPtr fmt;audio.GetMixFormat(out fmt);
   try {
    channels=Marshal.ReadInt16(fmt,2);hz=Marshal.ReadInt32(fmt,4);stride=Marshal.ReadInt16(fmt,12);bits=Marshal.ReadInt16(fmt,14);
    int tag=(ushort)Marshal.ReadInt16(fmt);
    if(tag==65534)tag=Marshal.ReadInt32(fmt,24);
    floats=tag==3;
    if((floats&&bits!=32)||(!floats&&(tag!=1||(bits!=16&&bits!=24&&bits!=32)))||hz<8000||hz>384000||stride<channels*bits/8||channels<1)throw new Exception("format");
    audio.Initialize(0,mic?0U:0x20000U,1000000,0,fmt,IntPtr.Zero);
   }finally{Marshal.FreeCoTaskMem(fmt);}
   id=typeof(ICapture).GUID;audio.GetService(ref id,out obj);stream=(ICapture)obj;audio.Start();
  }catch{Dispose();throw;}finally{Free(device);Free(devices);}
 }
 unsafe float Sample(byte* data){
  if(floats)return *(float*)data;
  if(bits==16)return *(short*)data/32768f;
  if(bits==24)return ((data[0]<<8)|(data[1]<<16)|(data[2]<<24))/2147483648f;
  return *(int*)data/2147483648f;
 }
 public unsafe void Pull(float[] output){
  for(int n=0;n<24;n++){
   uint count,flags;IntPtr bytes;stream.GetNextPacketSize(out count);if(count==0)break;
   stream.GetBuffer(out bytes,out count,out flags,IntPtr.Zero,IntPtr.Zero);
   try{
    for(int i=0;i<count;i++){
     float l=0,r=0;
     if((flags&2)==0&&bytes!=IntPtr.Zero){
      byte* p=(byte*)bytes+i*stride;l=Sample(p);r=channels>1?Sample(p+bits/8):l;
     }
     acc+=48000;while(acc>=hz){acc-=hz;queued.Enqueue(l);queued.Enqueue(r);}
    }
   }finally{stream.ReleaseBuffer(count);}
  }
  while(queued.Count>9600)queued.Dequeue();
  for(int i=0;i<output.Length&&queued.Count>0;i++)output[i]+=queued.Dequeue();
 }
 public void Dispose(){
  if(audio!=null){try{audio.Stop();}catch{}}
  Free(stream);stream=null;Free(audio);audio=null;queued.Clear();
 }
}
class Host {
 [StructLayout(LayoutKind.Sequential)] struct Point {public int x,y;}
 [StructLayout(LayoutKind.Sequential)] struct Rect {public int l,t,r,b;}
 [StructLayout(LayoutKind.Sequential)] struct Monitor {public int size; public Rect screen,work; public int flags;}
 [StructLayout(LayoutKind.Explicit,Size=40)] struct Input {
  [FieldOffset(0)] public int type;
  [FieldOffset(8)] public ushort key;
  [FieldOffset(12)] public int flags;
 }
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr c);
 [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(Point p,int flags);
 [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr monitor,ref Monitor info);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect r);
 [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,uint attr,out Rect r,uint len);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
 [DllImport("user32.dll")] static extern uint SendInput(uint n,Input[] input,int size);
 [DllImport("kernel32.dll")] static extern bool GetNamedPipeClientProcessId(Microsoft.Win32.SafeHandles.SafePipeHandle pipe,out uint id);
 static volatile Process linked;
 // In the event of a host crash, stop only the bundled FFmpeg on this instance's pipe.
 static void StopOrphan(){
  try{
   Process proc=linked;
   if(proc!=null&&!proc.HasExited&&String.Equals(proc.MainModule.FileName,Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"ffmpeg.exe"),StringComparison.OrdinalIgnoreCase))proc.Kill();
  }catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
 }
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
 static volatile int mask;
 static volatile bool quit;
 static int Number(string s){return Int32.Parse(s,CultureInfo.InvariantCulture);}
 static void Mix(ref Source s,int bit,float[] mix,ref int failed){
  if((mask&bit)==0){if(s!=null)s.Dispose();s=null;failed&=~bit;return;}
  if((failed&bit)!=0)return;
  try{if(s==null)s=new Source(bit==2);s.Pull(mix);}
  catch{if(s!=null)s.Dispose();s=null;failed|=bit;Console.WriteLine("unavailable "+bit);}
 }
 [MTAThread] static int Main(string[] args){
  try{
   if(args.Length==2&&args[0]=="nvidia")return Nvidia(args[1]);
   SetProcessDpiAwarenessContext(new IntPtr(-4));
   string kind=args[0],pipe=args[1];bool test=kind=="fixture";
   if(!System.Text.RegularExpressions.Regex.IsMatch(pipe,"^es-[0-9a-f]{32}$"))return 1;
   mask=Number(args[2]);IntPtr handle=IntPtr.Zero;Rect rect=new Rect();uint pid=0;
   if(kind=="monitor"){
    var mon=new Monitor{size=Marshal.SizeOf(typeof(Monitor))};
    handle=MonitorFromPoint(new Point{x=Number(args[3]),y=Number(args[4])},0);
    if(handle==IntPtr.Zero||!GetMonitorInfo(handle,ref mon))return 2;
    rect=mon.screen;
   }else if(kind=="window"){
    handle=new IntPtr(long.Parse(args[3],CultureInfo.InvariantCulture));
    if(!IsWindowVisible(handle)||IsIconic(handle)||!GetWindowRect(handle,out rect)||GetWindowThreadProcessId(handle,out pid)==0)return 3;
    Rect frame;
    if(DwmGetWindowAttribute(handle,9,out frame,16)==0&&frame.r>frame.l&&frame.b>frame.t)rect=frame;
   }else if(!test)return 4;
   var permissions=new PipeSecurity();
   permissions.AddAccessRule(new PipeAccessRule(WindowsIdentity.GetCurrent().User,PipeAccessRights.FullControl,AccessControlType.Allow));
   using(var server=new NamedPipeServerStream(pipe,PipeDirection.Out,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,4096,16384,permissions)){
    var reader=new Thread(new ThreadStart(delegate{
     try{for(;;){string value=Console.ReadLine();if(value==null){StopOrphan();break;}if(value=="quit")break;
      int m;if(int.TryParse(value,out m)&&m>=0&&m<=3)mask=m;
     }}finally{quit=true;try{server.Dispose();}catch{}}
    }));reader.IsBackground=true;reader.Start();
    Console.WriteLine("ready "+handle.ToInt64()+" "+(rect.r-rect.l)+" "+(rect.b-rect.t)+" "+pid);
    var connect=server.BeginWaitForConnection(null,null);
    if(!connect.AsyncWaitHandle.WaitOne(12000))return 6;
    server.EndWaitForConnection(connect);
    uint client;
    if(GetNamedPipeClientProcessId(server.SafePipeHandle,out client)){
     try{linked=Process.GetProcessById((int)client);}catch(ArgumentException){return 0;}
    }
    Source system=null,mic=null;
    try{
     var timer=Stopwatch.StartNew();int failed=0;
     float[] mix=new float[960];byte[] output=new byte[1920];
     for(long n=0;!quit;n++){
      while(timer.ElapsedMilliseconds<n*10&&!quit)Thread.Sleep(1);
      if(kind=="window"&&n%25==0){
       uint active;
       if(GetWindowThreadProcessId(handle,out active)==0||active!=pid||!IsWindowVisible(handle)){
        Console.WriteLine("closed");break;
       }
      }
      Array.Clear(mix,0,mix.Length);
      if(test){for(int j=0;j<960;j++)mix[j]=mask==0?0f:(float)(0.14*Math.Sin(Math.PI*2*440*(n*480+j/2)/48000));}
      else{Mix(ref system,1,mix,ref failed);Mix(ref mic,2,mix,ref failed);}
      for(int i=0;i<mix.Length;i++){
       int v=(int)(Math.Max(-1f,Math.Min(1f,mix[i]))*32767);
       output[i*2]=(byte)v;output[i*2+1]=(byte)(v>>8);
      }
      server.Write(output,0,output.Length);
     }
    }finally{if(system!=null)system.Dispose();if(mic!=null)mic.Dispose();}
   }
   return 0;
  }catch(IOException){return 0;}catch(ObjectDisposedException){return 0;}catch(OperationCanceledException){return 0;}
  catch(Exception e){Console.Error.WriteLine(e.GetType().Name);return 7;}
 }
}
