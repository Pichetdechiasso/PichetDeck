using System.Diagnostics;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Text;
record ShareRequest(string Id, long Handle);
record SourceWindow(long Handle, string Title, int Pid, long Started);
record Picture(string Data, bool Frozen);
sealed class Sharing
{
    delegate bool Visit(nint h, nint arg);
    [DllImport("user32")] static extern bool EnumWindows(Visit fn, nint arg);
    [DllImport("user32")] static extern bool IsIconic(nint h);
    [DllImport("user32")] static extern bool IsWindowVisible(nint h);
    [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetWindowText(nint h, StringBuilder text, int size);
    [DllImport("user32")] static extern uint GetWindowThreadProcessId(nint h, out int pid);
    [DllImport("user32")] static extern bool GetWindowRect(nint h, out Rectangle rect);
    [DllImport("user32")] static extern bool PrintWindow(nint h, nint dc, uint flags);
    static SourceWindow? Identify(nint h)
    {
        try
        {
            if (!IsWindowVisible(h)) return null;
            var title = new StringBuilder(256);
            if (GetWindowText(h, title, 256) == 0) return null;
            GetWindowThreadProcessId(h, out var pid);
            using var p = Process.GetProcessById(pid);
            return new(h, title.ToString(), pid, p.StartTime.Ticks);
        }
        catch { return null; }
    }
    public static List<SourceWindow> List()
    {
        List<SourceWindow> all = [];
        EnumWindows((h, _) => { if (Identify(h) is { } w) all.Add(w); return true; }, 0);
        return all;
    }
    // Access under Engine.Gate. Only one outstanding PrintWindow, even for an unresponsive app.
    SourceWindow? source;
    public string? Id { get; private set; }
    Task<Picture?>? worker;
    long next;
    Picture? last;
    public void Set(ShareRequest? request)
    {
        lock (this)
        {
            source = request == null || request.Handle == 0 ? null : Identify((nint)request.Handle) ?? throw new InvalidDataException();
            Id = source == null ? null : request!.Id;
            last = null; next = 0;
        }
    }
    public Picture? Get(string id)
    {
        if (id != Id || source is not { } w) return null;
        if (Identify((nint)w.Handle) is not { } now || now.Pid != w.Pid || now.Started != w.Started) { Set(null); return null; }
        if (worker?.IsCompleted != false && Environment.TickCount64 >= next)
        {
            next = Environment.TickCount64 + 700;
            worker = Task.Run(() => Capture(w));
            var job = worker;
            _ = job.ContinueWith(t => { lock (this) { if (ReferenceEquals(source, w) && job == worker) last = t.Result ?? (last == null ? null : last with { Frozen = true }); } });
        }
        lock (this) return last;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct Placement
    {
        public int Size, Flags, Show; public Point Min, Max; public Rectangle Normal;
    }
    [DllImport("user32")] static extern bool GetWindowPlacement(nint h, ref Placement placement);
    static Picture? Capture(SourceWindow source)
    {
        try
        {
            var h = (nint)source.Handle;
            var minimized = IsIconic(h);
            if (!GetWindowRect(h, out var r)) return null;
            if (minimized)
            {
                Placement pos = new() { Size = Marshal.SizeOf<Placement>() };
                if (!GetWindowPlacement(h, ref pos)) return null;
                r = pos.Normal;
            }
            int width = r.Width - r.X, height = r.Height - r.Y; // native RECT stores right and bottom
            if (width < 1 || height < 1 || (long)width * height > 12000000) return null;
            using var full = new Bitmap(width, height, PixelFormat.Format24bppRgb);
            using (var g = Graphics.FromImage(full))
            {
                var dc = g.GetHdc();
                try { if (!PrintWindow(h, dc, 2)) return null; } finally { g.ReleaseHdc(dc); }
            }
            if (Identify(h) is not { } check || check.Pid != source.Pid || check.Started != source.Started) return null;
            double scale = Math.Min(1, Math.Min(800d / width, 500d / height));
            using var thumb = new Bitmap(full, Math.Max(1, (int)(width * scale)), Math.Max(1, (int)(height * scale)));
            if (minimized)
            {
                bool content = false;
                for (int y = 0; y < thumb.Height && !content; y += 8) for (int x = 0; x < thumb.Width; x += 8)
                    if (thumb.GetPixel(x, y).GetBrightness() > .03f) { content = true; break; }
                if (!content) return null;
            }
            using var bytes = new MemoryStream(); thumb.Save(bytes, ImageFormat.Jpeg);
            return new(Convert.ToBase64String(bytes.ToArray()), minimized);
        }
        catch { return null; }
    }
}
