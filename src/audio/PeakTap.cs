using NAudio.Wave;

// The render thread only touches a scalar. No allocations or callbacks into the UI.
sealed class PeakTap(ISampleProvider source) : ISampleProvider
{
    public WaveFormat WaveFormat => source.WaveFormat;
    float peak;
    public float Take() => Interlocked.Exchange(ref peak, 0);
    public int Read(float[] buffer, int offset, int count)
    {
        int n = source.Read(buffer, offset, count);
        float max = 0;
        for (int i = offset; i < offset + n; i++) max = Math.Max(max, Math.Abs(buffer[i]));
        if (max > Volatile.Read(ref peak)) Volatile.Write(ref peak, max);
        return n;
    }
}
