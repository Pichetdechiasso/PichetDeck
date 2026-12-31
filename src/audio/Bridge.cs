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
    public static ISampleProvider Stereo(ISampleProvider source)
    {
        if (source.WaveFormat.Channels == 1) source = new MonoToStereoSampleProvider(source);
        if (source.WaveFormat.Channels != 2) throw new InvalidDataException();
        return source.WaveFormat.SampleRate == 48000 ? source : new WdlResamplingSampleProvider(source, 48000);
    }
    VolumeSampleProvider? volume;
    public ChannelInfo? Feedback { get; private set; }
    internal ISampleProvider MonitorVoice(ISampleProvider voice)
    {
        volume = new VolumeSampleProvider(voice) { Volume = .15f };
        Feedback = new("@monitor", "Retour micro", 15, false);
        return volume;
    }
    public void Adjust(int? value, bool toggle)
    {
        if (Feedback == null || volume == null || value is < 0 or > 100) throw new InvalidDataException();
        Feedback = Feedback with { Volume = value ?? Feedback.Volume, Muted = Feedback.Muted ^ toggle };
        volume.Volume = Feedback.Muted ? 0 : Feedback.Volume / 100f;
    }
    public void Start(Routing request, bool listen = false, Endpoint[]? endpoints = null)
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
            try { sinkPlayer = Open(20); }
            catch (Exception ex) when (ex is System.Runtime.InteropServices.COMException or ArgumentException) { sinkPlayer = Open(55); }
            monitor = sinkPlayer;
            sinkPlayer.PlaybackStopped += (_, _) => { if (monitor == sinkPlayer) Lost = true; };
            monitor.Play(); capture?.StartRecording(); Route = request;
        }
        catch { Dispose(); throw; }
    }
    public void Dispose()
    {
        var old = capture; capture = null;
        var player = monitor; monitor = null;
        old?.Dispose(); player?.Dispose(); Mix = null;
        input?.Dispose(); output?.Dispose(); input = output = null;
        Feedback = null; volume = null; Route = null; Lost = false;
    }
}
class SendTrack : IDisposable, ISampleProvider
{
    readonly MixingSampleProvider mix;
    readonly WaveStream reader;
    ISampleProvider? stream;
    public readonly VolumeSampleProvider Samples;
    public SendTrack(MixingSampleProvider mix, WaveStream reader)
    {
        this.mix = mix; this.reader = reader;
        Samples = new(reader.ToSampleProvider());
    }
    public volatile bool Finished;
    public WaveFormat WaveFormat => stream!.WaveFormat;
    public int Read(float[] buffer, int offset, int count)
    {
        var n = stream!.Read(buffer, offset, count);
        if (n < count) Finished = true;
        return n;
    }
    public void Start()
    {
        if (stream != null) mix.RemoveMixerInput(this);
        reader.Position = 0;
        Finished = false; stream = Bridge.Stereo(Samples); mix.AddMixerInput(this);
    }
    public void Dispose() { if (stream != null) mix.RemoveMixerInput(this); reader.Dispose(); }
}
