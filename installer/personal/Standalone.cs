using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.Management;
using System.Net;
using System.Reflection;
class Standalone {
 static bool Installed(){
  using(var q=new ManagementObjectSearcher("SELECT Name FROM Win32_SoundDevice WHERE Name='VB-Audio Virtual Cable'"))
   using(var rows=q.Get()) return rows.Count>0;
 }
 static void Check(string file,string expected){
  using(var hash=SHA256.Create()) using(var f=File.OpenRead(file))
   if(BitConverter.ToString(hash.ComputeHash(f)).Replace("-","")!=expected)throw new InvalidDataException("Empreinte invalide : "+Path.GetFileName(file));
 }
 [STAThread] static int Main(string[] args){
  string root=Path.Combine(Path.GetTempPath(),"Pichet-"+Guid.NewGuid().ToString("N"));
  bool test=args.Length>0;
  try{
   Directory.CreateDirectory(root);
   string app=Path.Combine(root,"PichetDeck-APP_VERSION-Setup.exe");
   using(var file=File.Create(app))
   using(var payload=Assembly.GetExecutingAssembly().GetManifestResourceStream("setup"))payload.CopyTo(file);
   Check(app,"APP_DIGEST");
   Application.EnableVisualStyles();
   bool installed=Installed();
   bool cable = test && args[0]=="/check-download";
   if (!test && !installed) {
    using(var form = new Options("APP_VERSION")) {
     if(form.ShowDialog()!=DialogResult.OK)return 1;
     cable=form.Cable.Checked;
    }
   }
   if(cable){
    try{
    string cab=Path.Combine(root,"VB.zip");
    ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
    using(var web=new WebClient())web.DownloadFile("https://download.vb-audio.com/Download_CABLE/VBCABLE_Driver_Pack46.zip",cab);
    Check(cab,"BC44E8974191A5A2427D6C979E2DAB08DBB09925F3F435DFA2F0BA3E45B6EB90");
    string folder=Path.Combine(root,"VB");
    ZipFile.ExtractToDirectory(cab,folder);
    string vb=Path.Combine(folder,"VBCABLE_Setup_x64.exe");
    Check(vb,"734C35DFA6D98F48782A451633CEB471166EC70D60482FD89A1123D0EE3C4F41");
    if(!test)Process.Start(new ProcessStartInfo(vb){UseShellExecute=true,Verb="runas",WorkingDirectory=folder}).WaitForExit();
    } catch (Exception) {
     if(test)throw;
     if(MessageBox.Show("Le téléchargement ou le lancement de VB-CABLE a échoué. Installer PICHET DECK seul ?", "PICHET DECK",MessageBoxButtons.YesNo, MessageBoxIcon.Warning)!=DialogResult.Yes)return 1;
    }
   }
   if(test)return 0;
   using(var p=Process.Start(new ProcessStartInfo(app){UseShellExecute=false,WorkingDirectory=root})){p.WaitForExit();return p.ExitCode;}
  }catch(Exception e){if(!test)MessageBox.Show(e.Message);return 3;}
  finally{try{Directory.Delete(root,true);}catch{}}
 }
}
