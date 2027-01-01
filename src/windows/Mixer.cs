using NAudio.CoreAudioApi;
using System.Diagnostics;
using System.Runtime.InteropServices;
record Endpoint(string Id, string Name, bool Input, bool Selected, bool Pichet = false);
record ChannelInfo(string Id, string Name, int Volume, bool Muted);
record AudioState(Endpoint[] Devices, ChannelInfo[] Apps, bool Discord);
static class Mixer
{
    public static bool IsDefaultOutput(string id)
    {
        using var e = new MMDeviceEnumerator();
        using var device = e.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
        return device.ID == id;
    }
    // Never cache COM objects. Refresh the active IDs and default roles on every read.
    static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (Endpoint Device, long Until)> Names = new();
    public static Endpoint[] Devices()
    {
        using var e = new MMDeviceEnumerator();
        var list = new List<Endpoint>();
        foreach (var flow in new[] { DataFlow.Render, DataFlow.Capture })
        {
            string? selected = null;
            try { using var device = e.GetDefaultAudioEndpoint(flow, Role.Multimedia); selected = device.ID; } catch { }
            foreach (var device in e.EnumerateAudioEndPoints(flow, DeviceState.Active))
            {
                using (device)
                {
                    var id = device.ID;
                    if (!Names.TryGetValue(id, out var entry) || Environment.TickCount64 >= entry.Until)
                    {
                        var name = device.FriendlyName;
                        bool input = flow == DataFlow.Capture;
                        var item = new Endpoint(id, name, input, false, PichetAudio.Identifies(device.DeviceFriendlyName, name, input));
                        Names[id] = entry = (item, Environment.TickCount64 + 60000);
                    }
                    list.Add(entry.Device with { Selected = id == selected });
                }
            }
        }
        foreach (var id in Names.Keys) if (!list.Any(d => d.Id == id)) Names.TryRemove(id, out _);
        return list.ToArray();
    }
    public static ChannelInfo[] Sessions(string? target = null, int? volume = null, bool mute = false)
    {
        if (volume is < 0 or > 100) throw new InvalidDataException();
        using var e = new MMDeviceEnumerator();
        Dictionary<string, ChannelInfo> apps = new();
        foreach (var device in e.EnumerateAudioEndPoints(DataFlow.Render, DeviceState.Active))
        {
            using (device) try
                {
                    var sessions = device.AudioSessionManager.Sessions;
                    for (int i = 0; i < sessions.Count; i++)
                    {
                        try
                        {
                            using var session = sessions[i];
                            if ((int)session.State == 2) continue;
                            var pid = (int)session.GetProcessID;
                            using var proc = pid > 0 ? Process.GetProcessById(pid) : null;
                            string name = proc?.ProcessName ?? "Windows";
                            var id = Pairing.Hash(name)[..16];
                            var ctrl = session.SimpleAudioVolume;
                            if (id == target)
                            {
                                if (volume != null) ctrl.Volume = volume.Value / 100f;
                                if (mute) ctrl.Mute = apps.TryGetValue(id, out var first) ? first.Muted : !ctrl.Mute;
                            }
                            apps.TryAdd(id, new(id, name, (int)Math.Round(ctrl.Volume * 100), ctrl.Mute));
                        }
                        catch { }
                    }
                }
                catch { }
        }
        if (target != null && !apps.ContainsKey(target)) throw new InvalidOperationException();
        return apps.Values.OrderBy(x => x.Name).ToArray();
    }
    public static AudioState Snapshot() => new(Devices(), Sessions(), Discord.Window() != 0);
    public static void Switch(string id, bool input)
    {
        var device = Devices().Single(d => d.Id == id && d.Input == input);
        var config = (IPolicyConfig)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("870af99c-171d-4f9e-af0d-e63df40c2bc9"), true)!)!;
        try
        {
            foreach (var role in new[] { Role.Console, Role.Multimedia, Role.Communications }) config.SetDefaultEndpoint(device.Id, role);
        }
        finally { Marshal.ReleaseComObject(config); }
    }
    // Preserve the ten preceding IPolicyConfig vtable slots.
    [ComImport, Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPolicyConfig
    {
        void GetMixFormat(); void GetDeviceFormat(); void ResetDeviceFormat(); void SetDeviceFormat(); void GetProcessingPeriod(); void SetProcessingPeriod(); void GetShareMode(); void SetShareMode(); void GetPropertyValue(); void SetPropertyValue();
        void SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string id, Role role);
    }
}
static class Discord
{
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(nint hwnd);
    [DllImport("user32.dll")] static extern nint GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool ShowWindowAsync(nint hwnd, int cmd);
    [DllImport("user32.dll")] static extern bool IsIconic(nint hwnd);
    public static nint Window()
    {
        nint result = 0;
        foreach (var p in Process.GetProcessesByName("Discord")) using (p) { try { if (p.MainWindowHandle != 0) result = p.MainWindowHandle; } catch { } }
        return result;
    }
    public static void Run(string op)
    {
        var h = Window();
        if (h == 0 || op is not ("open" or "mute" or "deafen")) throw new InvalidDataException();
        if (IsIconic(h)) ShowWindowAsync(h, 9);
        SetForegroundWindow(h);
        for (int i = 0; i < 12 && GetForegroundWindow() != h; i++) Thread.Sleep(25);
        if (GetForegroundWindow() != h) throw new InvalidOperationException();
        if (op != "open") System.Windows.Forms.SendKeys.SendWait(op == "mute" ? "^+m" : "^+d");
    }
}
