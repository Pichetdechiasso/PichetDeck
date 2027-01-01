using NAudio.Wave;
class Voice : IDisposable
{
    public readonly WaveStream Reader;
    public readonly NAudio.Wave.SampleProviders.VolumeSampleProvider Samples;
    public readonly PeakTap Tap;
    WaveOutEvent? output;
    public WaveOutEvent Output => output ??= new WaveOutEvent() { DesiredLatency = 42, NumberOfBuffers = 3 };
    public readonly Pad Pad;
    public readonly string Owner;
    public Voice(Pad pad, WaveStream reader, string owner) { Reader = reader; Samples = new(reader.ToSampleProvider()); Tap = new(Samples); Pad = pad; Owner = owner; }
    public SendTrack? Send;
    public SendTrack? Monitor;
    public bool Silent;
    public void Gain(int mix, Preferences prefs)
    {
        var gain = Pad.Gain * mix / 10000f;
        Samples.Volume = Silent ? 0 : Send == null ? gain : prefs.PadMuted ? 0 : gain * prefs.PadReturn / 100f;
        if (Monitor != null) Monitor.Samples.Volume = Samples.Volume;
        if (Send != null) Send.Samples.Volume = gain;
    }
    public void Dispose() { Send?.Dispose(); output?.Dispose(); Monitor?.Dispose(); if (Monitor == null && (!Silent || Send == null)) Reader.Dispose(); }
}
class Player(string root) : IDisposable
{
    public readonly Bridge Bridge = new(); readonly Dictionary<string, Voice> voices = [];
    readonly Dictionary<string, (byte[] Data, WaveFormat Format)> cache = [];
    readonly int budget = Math.Clamp(int.TryParse(Environment.GetEnvironmentVariable("PICHET_CACHE_MB"), out var mb) ? mb : 32, 0, 256) * 1024 * 1024;
    readonly SemaphoreSlim decoding = new(1);
    public async Task Warm(Clip clip)
    {
        if (budget == 0) return;
        lock (cache) if (cache.ContainsKey(clip.Id)) return;
        await decoding.WaitAsync();
        try
        {
            lock (cache) if (cache.ContainsKey(clip.Id) || cache.Values.Sum(x => x.Data.Length) >= budget) return;
            using var reader = new AudioFileReader(Path.Combine(root, clip.Id + clip.Ext));
            if (reader.Length > Math.Min(budget, 4 * 1024 * 1024)) return;
            using var bytes = new MemoryStream();
            var block = new byte[32768];
            int count;
            while ((count = reader.Read(block, 0, block.Length)) > 0)
            {
                bytes.Write(block, 0, count);
                if (bytes.Length > Math.Min(budget, 4 * 1024 * 1024)) return;
            }
            lock (cache)
            {
                if (bytes.Length > 0 && cache.Values.Sum(v => v.Data.Length) + bytes.Length <= budget)
                    cache[clip.Id] = (bytes.ToArray(), reader.WaveFormat);
            }
        }
        catch (Exception e) { Console.Error.WriteLine(e.Message); }
        finally { decoding.Release(); }
    }
    WaveStream Open(Clip clip)
    {
        var path = Path.Combine(root, clip.Id + clip.Ext);
        if (!File.Exists(path)) throw new FileNotFoundException();
        lock (cache) if (cache.TryGetValue(clip.Id, out var v)) return new RawSourceWaveStream(new MemoryStream(v.Data, false), v.Format);
        return new AudioFileReader(path);
    }
    public static string[] Outputs() => Enumerable.Range(0, WaveOut.DeviceCount).Select(i => WaveOut.GetCapabilities(i).ProductName).ToArray();
    public void Stop(string? id = null, string? owner = null)
    {
        foreach (var (key, v) in voices.ToArray())
            if ((id == null || key == id) && (owner == null || v.Owner == owner && v.Pad.Mode == "hold"))
            {
                voices.Remove(key); v.Dispose();
            }
    }
    public (float Master, float Return) Levels()
    {
        float main = 0, local = 0;
        foreach (var voice in voices.Values)
        {
            var feedback = (voice.Monitor?.Tap ?? voice.Tap).Take();
            main = Math.Max(main, voice.Send?.Tap.Take() ?? feedback);
            local = Math.Max(local, feedback);
        }
        return (main, local);
    }
    public void Volume(int mix, Preferences prefs) { foreach (var v in voices.Values) v.Gain(mix, prefs); }
    public SendTrack? ReturnTrack(string id) => voices.GetValueOrDefault(id)?.Monitor;
    public void Play(Pad pad, Store state, string owner)
    {
        if (voices.ContainsKey(pad.Id)) { Stop(pad.Id); if (pad.Mode != "once") return; }
        if (voices.Count >= 16) throw new InvalidOperationException();
        var c = state.Clips.Single(x => x.Id == pad.Sound);
        var voice = new Voice(pad, Open(c), owner);
        try
        {
            if (Bridge.Mix is { } mix && Bridge.Route is { } route)
            {
                if (state.Output < 0 && route.Local && Bridge.Returns is { } bus)
                    voice.Monitor = new SendTrack(bus, voice.Reader);
                else voice.Silent = !route.Local || (state.Output < 0 ? Mixer.IsDefaultOutput(route.Destination) : WaveOut.GetCapabilities(state.Output).ProductName is var label && (label.Contains("PICHET DECK", StringComparison.OrdinalIgnoreCase) || label.StartsWith("CABLE Input (VB-Audio", StringComparison.OrdinalIgnoreCase)));
                voice.Send = new SendTrack(mix, voice.Silent ? voice.Reader : Open(c));
            }
            voice.Gain(state.Mix, state.Settings ?? new());
            voice.Send?.Start();
            if (voice.Monitor != null) voice.Monitor.Start();
            else if (!voice.Silent)
            {
                voice.Output.DeviceNumber = state.Output;
                voice.Output.Init(voice.Tap);
                voice.Output.Play();
            }
            voices.Add(pad.Id, voice);
        }
        catch { voice.Dispose(); throw; }
    }
    public bool Playing => voices.Count > 0;
    public Dictionary<string, double> Progress()
    {
        Dictionary<string, double> result = [];
        foreach (var (id, v) in voices.ToArray())
        {
            bool returned = v.Monitor is { } track
                ? track.Finished || !track.Uses(Bridge.Returns)
                : v.Silent || v.Output.PlaybackState == PlaybackState.Stopped;
            if (returned && v.Send?.Finished != false)
            {
                if (v.Pad.Mode != "loop") { Stop(id); continue; }
                try
                {
                    v.Send?.Start();
                    if (v.Monitor != null)
                    {
                        if (Bridge.Returns is { } bus) v.Monitor.Start(bus);
                    }
                    else if (!v.Silent) { v.Reader.Position = 0; v.Output.Play(); }
                }
                catch { Stop(id); continue; }
            }
            result[id] = Math.Round(v.Reader.Position / (double)Math.Max(1, v.Reader.Length), 3);
        }
        return result;
    }
    public void Dispose() { Stop(); Bridge.Dispose(); }
}
