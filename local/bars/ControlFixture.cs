using System;
using System.Windows.Forms;
using System.Drawing;
using System.Threading;
using System.Runtime.InteropServices;
class Fixture:Form{
 protected override bool ShowWithoutActivation{get{return true;}}
 protected override CreateParams CreateParams{
  get{var p=base.CreateParams;p.ExStyle|=0x08000080;return p;}
 }
 [DllImport("user32.dll")]static extern bool SetProcessDpiAwarenessContext(IntPtr c);
 Fixture(){
  ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;Location=new Point(-12000,-12000);
  FormBorderStyle=FormBorderStyle.None;ClientSize=new Size(800,550);
  var child=new Panel{Location=new Point(85,75),Size=new Size(550,300)};
  var button=new Button{Location=new Point(52,39),Size=new Size(173,48),Text="Fixture"};
  child.Controls.Add(button);Controls.Add(child);
  Shown+=delegate{
   if(Bounds.IntersectsWith(SystemInformation.VirtualScreen)){Close();return;}
   var pt=button.PointToScreen(new Point(30,14));
   Console.WriteLine(Handle.ToInt64()+" "+pt.X+" "+pt.Y);
   var t=new Thread(new ThreadStart(delegate{Console.ReadLine();if(!IsDisposed)BeginInvoke(new Action(Close));}));
   t.IsBackground=true;t.Start();
  };
 }
 [STAThread]static void Main(){SetProcessDpiAwarenessContext(new IntPtr(-4));Application.Run(new Fixture());}
}
