using System.Diagnostics;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Forms = System.Windows.Forms;

static class Tray
{
    [System.Runtime.InteropServices.DllImport("shell32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
    static extern int SetCurrentProcessExplicitAppUserModelID(string appId);
    internal static Action MinimizeToTray(Forms.Form form)
    {
        var restore = form.WindowState;
        form.Resize += (_, _) =>
        {
            if (form.WindowState == Forms.FormWindowState.Minimized) form.Hide();
            else restore = form.WindowState;
        };
        return () =>
        {
            var prior = restore;
            if (!form.Visible) form.Show();
            if (form.WindowState == Forms.FormWindowState.Minimized) form.WindowState = prior;
            form.Activate();
        };
    }

    public static void Start(string local, string root, EventWaitHandle reopen, Action exit)
    {
        var thread = new Thread(() =>
        {
            SetCurrentProcessExplicitAppUserModelID("PichetDeck.Desktop");
            Forms.Application.SetHighDpiMode(Forms.HighDpiMode.PerMonitorV2);
            using var logo = Icon.ExtractAssociatedIcon(Environment.ProcessPath!) ?? SystemIcons.Application;
            Forms.Form? window = null;
            Action? show = null;
            void Open()
            {
                if (window is { IsDisposed: false })
                {
                    show!(); return;
                }
                var form = window = new Forms.Form
                {
                    Text = "PICHET DECK",
                    Icon = logo,
                    ShowIcon = true,
                    ShowInTaskbar = true,
                    BackColor = Color.FromArgb(9, 10, 12),
                    Size = new Size(1350, 820),
                    StartPosition = Forms.FormStartPosition.CenterScreen,
                    WindowState = Forms.FormWindowState.Maximized
                };
                show = MinimizeToTray(form);
                var web = new WebView2 { Dock = Forms.DockStyle.Fill, DefaultBackgroundColor = form.BackColor };
                form.Controls.Add(web);
                form.Shown += async (_, _) =>
                {
                    try
                    {
                        var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(root, "WebView"));
                        if (form.IsDisposed) return;
                        await web.EnsureCoreWebView2Async(env);
                        if (form.IsDisposed) return;
                        web.CoreWebView2.ContainsFullScreenElementChanged += (_, _) =>
                        {
                            form.WindowState = Forms.FormWindowState.Normal;
                            form.FormBorderStyle = web.CoreWebView2.ContainsFullScreenElement ? Forms.FormBorderStyle.None : Forms.FormBorderStyle.Sizable;
                            form.WindowState = Forms.FormWindowState.Maximized;
                        };
                        web.CoreWebView2.NavigationStarting += (_, e) => { e.Cancel = !e.Uri.StartsWith(local + "/", StringComparison.Ordinal); };
                        web.CoreWebView2.NewWindowRequested += (_, e) =>
                        {
                            e.Handled = true;
                            if (e.IsUserInitiated && Uri.TryCreate(e.Uri, UriKind.Absolute, out var url) && url.Scheme == "https")
                                Process.Start(new ProcessStartInfo(url.AbsoluteUri) { UseShellExecute = true });
                        };
                        web.Source = new Uri(local);
                    }
                    catch (Exception e)
                    {
                        if (form.IsDisposed) return;
                        File.WriteAllText(Path.Combine(root, "webview-error.log"), e.Message);
                        form.Close(); Process.Start(new ProcessStartInfo(local) { UseShellExecute = true });
                    }
                };
                form.Show();
            }
            using var menu = new Forms.ContextMenuStrip();
            menu.Items.Add("Ouvrir PICHET DECK", null, (_, _) => Open());
            menu.Items.Add("Quitter", null, (_, _) => Forms.Application.ExitThread());
            using var icon = new Forms.NotifyIcon { Icon = logo, Text = "PICHET DECK", Visible = true, ContextMenuStrip = menu };
            icon.DoubleClick += (_, _) => Open();
            using var timer = new Forms.Timer { Interval = 350 };
            timer.Tick += (_, _) => { if (reopen.WaitOne(0)) Open(); };
            timer.Start(); Open(); Forms.Application.Run(); icon.Visible = false; exit();
        });
        thread.IsBackground = true; thread.SetApartmentState(ApartmentState.STA); thread.Start();
    }
}
