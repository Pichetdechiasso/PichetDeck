using System.Diagnostics;
using System.Text.Json;

sealed class Launchers(string root)
{
    readonly string file = Path.Combine(root, "applications.json");
    readonly Dictionary<string, string> paths = Read(root);
    long nextLaunch;
    int choosing;
    static Dictionary<string, string> Read(string root)
    {
        var path = Path.Combine(root, "applications.json");
        try { return File.Exists(path) ? JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(path)) ?? [] : []; }
        catch (JsonException) { return []; }
    }
    public Dictionary<string, string> Labels() => paths.ToDictionary(x => x.Key, x => Path.GetFileName(x.Value));
    public void Bind(string id, string? path)
    {
        if (path == null) paths.Remove(id);
        else
        {
            if (!Path.IsPathFullyQualified(path) || path.StartsWith(@"\\") || !path.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) || !File.Exists(path)) throw new InvalidDataException();
            paths[id] = path;
        }
        File.WriteAllText(file + ".tmp", JsonSerializer.Serialize(paths)); File.Move(file + ".tmp", file, true);
    }
    public void Launch(Command cmd)
    {
        if (cmd.Op != "" || cmd.Value != null || cmd.Target != "" || Environment.TickCount64 < nextLaunch || !paths.TryGetValue(cmd.Id, out var path) || !File.Exists(path)) throw new InvalidDataException();
        nextLaunch = Environment.TickCount64 + 2000;
        using var process = Process.Start(new ProcessStartInfo(path) { WorkingDirectory = Path.GetDirectoryName(path)!, UseShellExecute = false });
    }
    public async Task<string?> Pick()
    {
        if (Interlocked.Exchange(ref choosing, 1) != 0) throw new InvalidOperationException();
        var result = new TaskCompletionSource<string?>(TaskCreationOptions.RunContinuationsAsynchronously);
        var thread = new Thread(() =>
        {
            try
            {
                using var dialog = new OpenFileDialog { Title = "PICHET DECK · Autoriser le lancement sur ce PC", Filter = "Application Windows|*.exe", RestoreDirectory = true };
                result.SetResult(dialog.ShowDialog() == DialogResult.OK ? dialog.FileName : null);
            }
            catch (Exception e) { result.SetException(e); }
        });
        thread.IsBackground = true; thread.SetApartmentState(ApartmentState.STA);
        try { thread.Start(); return await result.Task; } finally { Volatile.Write(ref choosing, 0); }
    }
}
