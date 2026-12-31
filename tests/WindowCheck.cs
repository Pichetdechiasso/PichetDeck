using System.Windows.Forms;
static class WindowCheck
{
    public static void Run()
    {
        if (Environment.GetEnvironmentVariable("PICHET_TEST_WINDOW") != "1") return;
        var thread = new Thread(() =>
        {
            using var form = new Form
            {
                Text = "Pichet test",
                ShowInTaskbar = false,
                BackColor = System.Drawing.Color.OrangeRed,
                StartPosition = FormStartPosition.Manual,
                Left = -8000,
                Width = 320,
                Height = 180
            };
            form.Controls.Add(new Label { Text = "Bannière de test", AutoSize = true });
            form.Show();
            var hwnd = form.Handle;
            var test = Task.Run(() => Banners.Text(System.Windows.Automation.AutomationElement.FromHandle(hwnd)));
            var wait = Environment.TickCount64 + 4000;
            while (!test.IsCompleted && Environment.TickCount64 < wait) { Application.DoEvents(); Thread.Sleep(10); }
            if (!test.IsCompleted || test.Result != "Bannière de test") throw new Exception("Lecture de la bannière de test");
            Console.WriteLine("PASS bannière synthétique UI Automation");
            var share = new Sharing();
            share.Set(new ShareRequest("own", form.Handle));
            foreach (bool minimized in new[] { false, true })
            {
                if (minimized) form.WindowState = FormWindowState.Minimized;
                var deadline = Environment.TickCount64 + 4000;
                while (share.Get("own") is not { Data.Length: > 500 } pic || pic.Frozen != minimized)
                {
                    Application.DoEvents(); Thread.Sleep(10);
                    if (Environment.TickCount64 > deadline) throw new Exception("Test fenêtre");
                }
            }
            share.Set(null);
            if (share.Get("own") != null) throw new Exception("Révocation fenêtre");
            form.Close(); Console.WriteLine("PASS fenêtre et réduction");
        });
        thread.SetApartmentState(ApartmentState.STA); thread.Start(); thread.Join();
    }
}
