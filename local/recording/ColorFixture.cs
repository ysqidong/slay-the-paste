using System;
using System.Drawing;
using System.Windows.Forms;
using System.Threading;
class PaintFixture:Form{
 int x;
 readonly System.Windows.Forms.Timer anim=new System.Windows.Forms.Timer();
 protected override bool ShowWithoutActivation{get{return true;}}
 protected override CreateParams CreateParams{
  get{var p=base.CreateParams;p.ExStyle|=0x08000080;return p;}
 }
 protected override void OnPaint(PaintEventArgs e){
  var g=e.Graphics;
  g.FillRectangle(Brushes.Red,0,0,200,360);g.FillRectangle(Brushes.Lime,200,0,240,360);g.FillRectangle(Brushes.Blue,440,0,200,360);
  g.FillRectangle(Brushes.White,x,310,34,26);x=(x+3)%600;
 }
 PaintFixture(){
  Text="Synthetic test for eSearch";FormBorderStyle=FormBorderStyle.None;
  ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;
  ClientSize=new Size(640,360);Location=new Point(-12000,-12000);DoubleBuffered=true;
  anim.Interval=18;anim.Tick+=delegate{Invalidate();};
  Shown+=delegate{
   if(SystemInformation.VirtualScreen.IntersectsWith(Bounds)){Close();return;}
   if(!SetWindowPos(Handle,new IntPtr(1),150,150,640,360,0x0010|0x0040)){Close();return;}
   if(Environment.GetEnvironmentVariable("ES_STILL")!="1")anim.Start();
   Invalidate();Console.WriteLine(Handle.ToInt64());
   var t=new Thread(new ThreadStart(delegate{
    Console.ReadLine();if(!IsDisposed)BeginInvoke(new Action(Close));
   }));t.IsBackground=true;t.Start();
  };
 }
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool SetProcessDpiAwarenessContext(IntPtr c);
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x,int y,int w,int h,int flags);
 [STAThread] static void Main(){SetProcessDpiAwarenessContext(new IntPtr(-4));Application.Run(new PaintFixture());}
}
