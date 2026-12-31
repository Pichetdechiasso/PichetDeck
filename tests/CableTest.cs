using NAudio.CoreAudioApi;
using NAudio.Wave;
using NAudio.Wave.SampleProviders;

static class CableTest
{
    public static async Task Run()
    {
        var pair = Mixer.Devices().Where(d => d.Pichet && d.Name.StartsWith("CABLE ")).ToArray();
        using var e = new MMDeviceEnumerator();
        using var device = e.GetDevice(pair.Single(d => d.Input).Id);
        using var cap = new WasapiCapture(device);
        var buffer = new BufferedWaveProvider(cap.WaveFormat) { ReadFully = false };
        cap.DataAvailable += (_, a) => buffer.AddSamples(a.Buffer, 0, a.BytesRecorded);
        using var bridge = new Bridge();
        bridge.Start(new(pair.Single(d => !d.Input).Id, "", false));
        cap.StartRecording();
        await Task.Delay(150);
        bridge.Mix!.AddMixerInput(new SignalGenerator(48000, 2) { Frequency = 973, Gain = .025, Type = SignalGeneratorType.Sin }.Take(TimeSpan.FromMilliseconds(400)));
        await Task.Delay(850);
        cap.StopRecording();
        var samples = buffer.ToSampleProvider();
        int channels = samples.WaveFormat.Channels, rate = samples.WaveFormat.SampleRate;
        float[] data = new float[channels * rate * 2];
        int n = samples.Read(data, 0, data.Length);
        double Magnitude(int hz) {
            double x=0, y=0;
            for(int i=0;i<n;i+=channels) {
                double phase = Math.Tau * hz * (i/channels) / rate;
                x += data[i]*Math.Cos(phase); y += data[i]*Math.Sin(phase);
            }
            return Math.Sqrt(x*x+y*y)*channels/Math.Max(n,1);
        }
        if (Magnitude(973) < .0001 || Magnitude(973) < 5*Magnitude(917)) throw new Exception("Signal absent");
        Console.WriteLine($"PASS VB-CABLE 973 Hz, {rate} Hz, {channels} channels");
    }
}
