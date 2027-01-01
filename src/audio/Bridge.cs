using NAudio.CoreAudioApi;
using NAudio.Wave;
using NAudio.Wave.SampleProviders;
record Routing(string Destination, string Mic, bool Local);
class Bridge : IDisposable
{
    public Routing? Route { get; private set; }
    MMDevice? input, output;
    WasapiCapture? capture;
    WasapiOut? monitor;
    public MixingSampleProvider? Mix { get; private set; }
    public volatile bool Lost;
    MMDevice? speakers;
    WasapiOut? local;
    string? selected;
    public MixingSampleProvider? Returns { get; private set; }

    public void RefreshReturn(Endpoint[] devices, bool useDefault)
    {
        if (Route?.Local != true) return;
        var endpoint = useDefault ? devices.FirstOrDefault(d => !d.Input && d.Selected && !d.Pichet) : null;
        if (selected == endpoint?.Id && local?.PlaybackState != PlaybackState.Stopped) return;
        CloseReturn();
        if (endpoint == null || endpoint.Id == Route.Destination) return;
        selected = endpoint.Id;
        try
        {
            using var e = new MMDeviceEnumerator();
            speakers = e.GetDevice(endpoint.Id);
            Returns = new MixingSampleProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 2)) { ReadFully = true };
            local = new WasapiOut(speakers, AudioClientShareMode.Shared, true, 20);
            local.Init(Returns);
            local.Play();
        }
        catch (Exception ex)
        {
            // Keep the cable usable and fall back to individual waveOut streams.
            CloseReturn();
            selected = endpoint.Id;
            Console.Error.WriteLine(ex.Message);
        }
    }
    void CloseReturn()
    {
        local?.Dispose();
        speakers?.Dispose();
        selected = null; speakers = null; local = null; Returns = null;
    }
    public static ISampleProvider Stereo(ISampleProvider source)
    {
        if (source.WaveFormat.Channels == 1) source = new MonoToStereoSampleProvider(source);
        if (source.WaveFormat.Channels != 2) throw new InvalidDataException();
        return source.WaveFormat.SampleRate == 48000 ? source : new WdlResamplingSampleProvider(source, 48000);
    }
    VolumeSampleProvider? volume;
    PeakTap? monitorTap;
    public float MonitorPeak => monitorTap?.Take() ?? 0;
    public ChannelInfo? Feedback { get; private set; }
    internal ISampleProvider MonitorVoice(ISampleProvider voice)
    {
        volume = new VolumeSampleProvider(voice) { Volume = .15f };
        Feedback = new("@monitor", "Retour micro", 15, false);
        return monitorTap = new PeakTap(volume);
    }
    public void Adjust(int? value, bool toggle)
    {
        if (Feedback == null || volume == null || value is < 0 or > 100) throw new InvalidDataException();
        Feedback = Feedback with { Volume = value ?? Feedback.Volume, Muted = Feedback.Muted ^ toggle };
        volume.Volume = Feedback.Muted ? 0 : Feedback.Volume / 100f;
    }
    public void Start(Routing request, bool listen = false, Endpoint[]? endpoints = null, bool useDefault = true)
    {
        Dispose();
        if (request.Destination == "") return;
        var devices = endpoints ?? Mixer.Devices();
        if (listen && request.Mic == "") throw new InvalidDataException();
        var sink = listen ? devices.Single(d => !d.Input && !d.Pichet && d.Id == request.Destination) : PichetAudio.Resolve(devices, request);
        using var enumerator = new MMDeviceEnumerator();
        try
        {
            output = enumerator.GetDevice(sink.Id);
            Mix = new MixingSampleProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 2)) { ReadFully = true };
            if (request.Mic != "")
            {
                var source = devices.Single(d => d.Input && d.Id == request.Mic && !d.Pichet);
                input = enumerator.GetDevice(source.Id);
                var cap = capture = new WasapiCapture(input, false, 40);
                var buffer = new BufferedWaveProvider(cap.WaveFormat) { BufferDuration = TimeSpan.FromMilliseconds(300), DiscardOnBufferOverflow = true };
                cap.DataAvailable += (_, a) => buffer.AddSamples(a.Buffer, 0, a.BytesRecorded);
                cap.RecordingStopped += (_, _) => { if (capture == cap) Lost = true; };
                var voice = Stereo(buffer.ToSampleProvider());
                if (listen) voice = MonitorVoice(voice);
                Mix.AddMixerInput(voice);
            }
            // Prefer a short event-driven buffer. Keep the compatible period for drivers that reject it.
            WasapiOut Open(int ms)
            {
                var sinkPlayer = new WasapiOut(output, AudioClientShareMode.Shared, true, ms);
                try { sinkPlayer.Init(Mix); return sinkPlayer; }
                catch { sinkPlayer.Dispose(); throw; }
            }
            WasapiOut sinkPlayer;
            try { sinkPlayer = Open(listen ? 20 : 10); }
            catch (Exception ex) when (ex is System.Runtime.InteropServices.COMException or ArgumentException)
            {
                try { sinkPlayer = Open(20); }
                catch (Exception retry) when (retry is System.Runtime.InteropServices.COMException or ArgumentException) { sinkPlayer = Open(55); }
            }
            monitor = sinkPlayer;
            sinkPlayer.PlaybackStopped += (_, _) => { if (monitor == sinkPlayer) Lost = true; };
            monitor.Play(); capture?.StartRecording(); Route = request;
            if (!listen) RefreshReturn(devices, useDefault);
        }
        catch { Dispose(); throw; }
    }
    public void Dispose()
    {
        CloseReturn();
        var old = capture; capture = null;
        var player = monitor; monitor = null;
        old?.Dispose(); player?.Dispose(); Mix = null;
        input?.Dispose(); output?.Dispose(); input = output = null;
        Feedback = null; volume = null; Route = null; Lost = false;
    }
}
class SendTrack : IDisposable, ISampleProvider
{
    MixingSampleProvider mix;
    readonly WaveStream reader;
    ISampleProvider? stream;
    public readonly VolumeSampleProvider Samples;
    public readonly PeakTap Tap;
    public SendTrack(MixingSampleProvider mix, WaveStream reader)
    {
        this.mix = mix; this.reader = reader;
        Samples = new(reader.ToSampleProvider()); Tap = new(Samples);
    }
    public bool Uses(MixingSampleProvider? bus) => bus == mix;
    public volatile bool Finished;
    public long FirstRead { get; private set; }
    public WaveFormat WaveFormat => stream!.WaveFormat;
    public int Read(float[] buffer, int offset, int count)
    {
        var n = stream!.Read(buffer, offset, count);
        if (n > 0 && FirstRead == 0) FirstRead = System.Diagnostics.Stopwatch.GetTimestamp();
        if (n < count) Finished = true;
        return n;
    }
    public void Start(MixingSampleProvider? next = null)
    {
        if (stream != null) mix.RemoveMixerInput(this);
        if (next != null) mix = next;
        reader.Position = 0;
        FirstRead = 0; Finished = false; stream = Bridge.Stereo(Tap); mix.AddMixerInput(this);
    }
    public void Dispose() { if (stream != null) mix.RemoveMixerInput(this); reader.Dispose(); }
}
