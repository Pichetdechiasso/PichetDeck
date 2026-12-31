using System.Drawing;
using System.Windows.Forms;

// Shown only if Windows does not already have VB-CABLE.
internal sealed class Options : Form
{
    internal readonly CheckBox Cable;
    public Options(string version)
    {
        AutoScaleDimensions = new SizeF(96, 96);
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(532, 345);
        FormBorderStyle = FormBorderStyle.FixedDialog;
        Text = "Installer PICHET DECK";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        MaximizeBox = MinimizeBox = false;
        BackColor = Color.FromArgb(23,26,31);
        ForeColor = Color.WhiteSmoke;
        Font = new Font("Segoe UI", 10f);
        var orange = Color.FromArgb(255,123,54);
        Controls.Add(new Panel { BackColor=orange, Dock=DockStyle.Top, Height=4 });
        Controls.Add(new PictureBox { Image=Icon.ToBitmap(), Left=26, Top=26, Width=36, Height=36 });
        Controls.Add(new Label {Text="PICHET DECK", Left=72, Top=24, Width=250, Height=34, Font=new Font("Segoe UI",17f,FontStyle.Bold)});
        Controls.Add(new Label {Text="Version "+version, Left=330, Top=30, Width=175, Height=24, TextAlign=ContentAlignment.TopRight, ForeColor=Color.LightGray});
        Controls.Add(new Label { Text="Choisir le routage audio", Left=26, Top=87, Width=460, Height=38, Font=new Font("Segoe UI",15f,FontStyle.Bold), ForeColor=orange });
        Cable = new CheckBox { Text="Télécharger et lancer VB-CABLE de VB-Audio", Checked=true, Left=26, Top=132, Width=475, Height=32, Cursor=Cursors.Hand };
        Controls.Add(Cable);
        Controls.Add(new Label {Text="VB-CABLE permet d’envoyer vos sons vers Discord. Son installation demande Internet, une autorisation Windows et un redémarrage. Décochez cette option pour installer uniquement PICHET DECK hors ligne.",Left=26,Top=174,Width=480, Height=98,ForeColor=Color.FromArgb(201,210,220)});
        var next = new Button { DialogResult=DialogResult.OK, Text="Continuer", BackColor=orange, ForeColor=Color.Black, FlatStyle=FlatStyle.Flat, Left=376,Top=282,Width=130,Height=39 };
        next.FlatAppearance.BorderSize=0;
        var close = new Button { DialogResult=DialogResult.Cancel, Text="Annuler", FlatStyle=FlatStyle.Flat,Left=240,Top=282,Width=124,Height=39 };
        close.FlatAppearance.BorderColor=Color.DimGray;
        Controls.Add(next);
        Controls.Add(close);
        AcceptButton=next;
        CancelButton=close;
    }
}
