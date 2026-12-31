using NAudio.Wave;
using NAudio.Wave.SampleProviders;
static class SoundCheck
{
    static readonly SemaphoreSlim busy = new(1);
    public static async Task Play(int device)
    {
        if (!busy.Wait(0)) throw new InvalidOperationException();
        try
        {
            using var speaker = new WaveOutEvent { DeviceNumber = device, DesiredLatency = 80 };
            var tone = new SignalGenerator(44100, 2) { Frequency = 520, Gain = .04, Type = SignalGeneratorType.Sin };
            var done = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            speaker.PlaybackStopped += (_, e) => { if (e.Exception != null) done.TrySetException(e.Exception); else done.TrySetResult(); };
            speaker.Init(tone.Take(TimeSpan.FromMilliseconds(350)));
            speaker.Play();
            await done.Task.WaitAsync(TimeSpan.FromSeconds(4));
        }
        finally { busy.Release(); }
    }
}
