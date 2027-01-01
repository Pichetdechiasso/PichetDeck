using NAudio.CoreAudioApi;
using System.Diagnostics;

// Short-lived snapshots owned by one sampler, never shared with control commands.
sealed class MeterBank : IDisposable
{
    readonly List<IDisposable> handles = [];
    readonly List<(string Key, AudioMeterInformation Meter)> sources = [];
    T Keep<T>(T value) where T : IDisposable { handles.Add(value); return value; }
    public void Refresh(string? mic, bool apps)
    {
        Dispose();
        var e = Keep(new MMDeviceEnumerator());
        try { sources.Add(("main", Keep(e.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia)).AudioMeterInformation)); } catch { }
        try { sources.Add(("mic", Keep(string.IsNullOrEmpty(mic) ? e.GetDefaultAudioEndpoint(DataFlow.Capture, Role.Multimedia) : e.GetDevice(mic)).AudioMeterInformation)); } catch { }
        if (!apps) return;
        foreach (var device in e.EnumerateAudioEndPoints(DataFlow.Render, DeviceState.Active))
        {
            try
            {
                var sessions = Keep(device).AudioSessionManager.Sessions;
                for (int i = 0; i < sessions.Count; i++)
                {
                    try
                    {
                        var session = Keep(sessions[i]);
                        if ((int)session.State == 2) continue;
                        int pid = (int)session.GetProcessID;
                        using var process = pid > 0 ? Process.GetProcessById(pid) : null;
                        sources.Add((Pairing.Hash(process?.ProcessName ?? "Windows")[..16], session.AudioMeterInformation));
                    }
                    catch { }
                }
            }
            catch { }
        }
    }
    public static int Db(float value) => (int)Math.Round(20 * Math.Log10(Math.Clamp(value, .001f, 1f)));
    public void Sample(Dictionary<string, int> values)
    {
        foreach (var (key, meter) in sources)
            try { values[key] = Math.Max(values.GetValueOrDefault(key, -60), Db(meter.MasterPeakValue)); } catch { }
    }
    public void Dispose()
    {
        sources.Clear();
        for (int i = handles.Count - 1; i >= 0; i--) handles[i].Dispose();
        handles.Clear();
    }
}
