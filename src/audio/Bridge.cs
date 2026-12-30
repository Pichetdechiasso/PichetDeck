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
    public void Start(Routing request)
    {
        Dispose();
        if (request.Destination == "") return;
        var devices = Mixer.Devices();
        var sink = devices.Single(d => !d.Input && d.Id == request.Destination && d.Name.StartsWith("CABLE Input", StringComparison.OrdinalIgnoreCase));
        using var enumerator = new MMDeviceEnumerator();
        try
        {
            output = enumerator.GetDevice(sink.Id);
            Mix = new MixingSampleProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 2)) { ReadFully = true };
            if (request.Mic != "")
            {
                var source = devices.Single(d => d.Input && d.Id == request.Mic && !d.Name.Contains("CABLE", StringComparison.OrdinalIgnoreCase));
                input = enumerator.GetDevice(source.Id);
                var cap = capture = new WasapiCapture(input);
                var buffer = new BufferedWaveProvider(cap.WaveFormat) { BufferDuration = TimeSpan.FromMilliseconds(300), DiscardOnBufferOverflow = true };
                cap.DataAvailable += (_, a) => buffer.AddSamples(a.Buffer, 0, a.BytesRecorded);
                cap.RecordingStopped += (_, _) => { if (capture == cap) Lost = true; };
                Mix.AddMixerInput(Stereo(buffer.ToSampleProvider()));
            }
            var sinkPlayer = monitor = new WasapiOut(output, AudioClientShareMode.Shared, true, 55);
            sinkPlayer.PlaybackStopped += (_, _) => { if (monitor == sinkPlayer) Lost = true; };
            monitor.Init(Mix); monitor.Play(); capture?.StartRecording(); Route = request;
        }
        catch { Dispose(); throw; }
    }
    public void Dispose()
    {
        var old = capture; capture = null;
        var player = monitor; monitor = null;
        old?.Dispose(); player?.Dispose(); Mix = null;
        input?.Dispose(); output?.Dispose(); input = output = null;
        Route = null; Lost = false;
    }
}
class SendTrack : IDisposable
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
    public void Start()
    {
        if (stream != null) mix.RemoveMixerInput(stream);
        reader.Position = 0;
        stream = Bridge.Stereo(Samples); mix.AddMixerInput(stream);
    }
    public void Dispose() { if (stream != null) mix.RemoveMixerInput(stream); reader.Dispose(); }
}
