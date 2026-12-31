using System.Diagnostics;
using NAudio.CoreAudioApi;
using NAudio.Wave;
using NAudio.Wave.SampleProviders;

static class LatencyChecks
{
    // Dedicated, otherwise silent VB-CABLE. No voice capture or saved recordings.
    public static async Task Run()
    {
        var endpoints = Mixer.Devices().Where(x => x.Pichet && x.Name.StartsWith("CABLE ")).ToArray();
        using var e = new MMDeviceEnumerator();
        using var input = e.GetDevice(endpoints.Single(x => x.Input).Id);
        using var cap = new WasapiCapture(input, true, 20);
        if (cap.WaveFormat.BitsPerSample != 32 || cap.WaveFormat.SampleRate != 48000) throw new InvalidOperationException("Expected 48 kHz float");
        var root = Directory.CreateTempSubdirectory("deck-latency-");
        var path = Path.Combine(root.FullName, "pulse.wav");
        try
        {
            WaveFileWriter.CreateWaveFile16(path, new SignalGenerator(48000, 2) { Frequency = 973, Gain = .025, Type = SignalGeneratorType.Sin }.Take(TimeSpan.FromMilliseconds(85)));
            using var player = new Player(root.FullName);
            var clip = new Clip("pulse", "pulse", ".wav");
            bool local = Environment.GetEnvironmentVariable("PICHET_TEST_RETURN") == "1";
            var state = new Store(null, [clip], [], 100, Settings: new Preferences(PadReturn: 15));
            var pad = new Pad("p", "sound", "Pulse", "#ff6321", "Volume2", 1, 1, "pulse", 100);
            await player.Warm(clip);
            player.Bridge.Start(new(endpoints.Single(x => !x.Input).Id, "", local));
            long detected = 0;
            cap.DataAvailable += (_, a) =>
            {
                var now = Stopwatch.GetTimestamp();
                for (int i = 0; i + 4 <= a.BytesRecorded; i += cap.WaveFormat.BlockAlign)
                    if (Math.Abs(BitConverter.ToSingle(a.Buffer, i)) > .002f) { Interlocked.CompareExchange(ref detected, now, 0); break; }
            };
            var renders = new List<double>();
            var times = new List<double>();
            var calls = new List<double>();
            cap.StartRecording();
            await Task.Delay(350);
            for (int i = 0; i < 21; i++)
            {
                Interlocked.Exchange(ref detected, 0);
                await Task.Delay(45);
                if (Interlocked.Read(ref detected) != 0) throw new Exception("Cable busy");
                var start = Stopwatch.GetTimestamp();
                player.Play(pad, state, "test");
                double call = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
                var track = player.ReturnTrack(pad.Id);
                await Task.Delay(270);
                if (local && (track == null || !track.Finished || track.FirstRead <= start || track.Samples.Volume <= 0)) throw new Exception("No local return");
                if (local && i > 0) renders.Add(Stopwatch.GetElapsedTime(start, track!.FirstRead).TotalMilliseconds);
                if (player.Progress().Count != 0) throw new Exception("Stalled clip");
                player.Stop();
                long end = Interlocked.Read(ref detected);
                if (end <= start) throw new Exception("Missing pulse");
                if (i == 0) continue;
                times.Add(Stopwatch.GetElapsedTime(start, end).TotalMilliseconds);
                calls.Add(call);
            }
            cap.StopRecording();
            renders.Sort();
            if (local) Console.WriteLine($"First local render request ms p50 {renders[9]:F2} p95 {renders[18]:F2} max {renders[^1]:F2}");
            times.Sort(); calls.Sort();
            Console.WriteLine($"20 pads, return={local}, ms | Play p50 {calls[9]:F2} p95 {calls[18]:F2} | Cable p50 {times[9]:F2} p95 {times[18]:F2} max {times[^1]:F2}");
        }
        finally { File.Delete(path); root.Delete(); }
    }
}
