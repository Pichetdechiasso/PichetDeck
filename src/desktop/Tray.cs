using Forms = System.Windows.Forms;
static class Tray
{
    public static void Start(Action open, Action exit)
    {
        var thread = new Thread(() =>
        {
            using var menu = new Forms.ContextMenuStrip();
            menu.Items.Add("Ouvrir Pichet Deck", null, (_, _) => open());
            menu.Items.Add("Quitter", null, (_, _) => Forms.Application.ExitThread());
            using var icon = new Forms.NotifyIcon { Icon = System.Drawing.SystemIcons.Application, Text = "Pichet Deck", Visible = true, ContextMenuStrip = menu };
            icon.DoubleClick += (_, _) => open(); open(); Forms.Application.Run(); icon.Visible = false; exit();
        });
        thread.IsBackground = true; thread.SetApartmentState(ApartmentState.STA); thread.Start();
    }
}
