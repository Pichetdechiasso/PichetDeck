using System.Diagnostics;
using System.Runtime.InteropServices;
record Measures(int? Cpu, int? Ram, int? Gpu, int? Temp);
sealed class Performance
{
    [DllImport("kernel32")] static extern bool GetSystemTimes(out long idle, out long kernel, out long user);
    [DllImport("kernel32")] static extern bool GlobalMemoryStatusEx([In, Out] uint[] memory);
    long prevIdle, prevTotal;
    Task<(int?, int?)>? gpu;
    static (int?, int?) ReadGpu()
    {
        try
        {
            string path = Path.Combine(Environment.SystemDirectory, "nvidia-smi.exe");
            if (!File.Exists(path)) return default;
            using var proc = Process.Start(new ProcessStartInfo(path, "-i 0 --query-gpu=utilization.gpu,temperature.gpu --format=csv,noheader,nounits")
            { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true })!;
            if (!proc.WaitForExit(2000)) { proc.Kill(); return default; }
            if (proc.ExitCode != 0) return default;
            var parts = proc.StandardOutput.ReadToEnd().Split(',');
            return (int.TryParse(parts[0], out int load) ? load : null, double.TryParse(parts[1], System.Globalization.CultureInfo.InvariantCulture, out double heat) && heat >= -40 && heat < 200 ? (int)Math.Round(heat) : null);
        }
        catch { return default; }
    }
    public Measures Read(bool needGpu)
    {
        int? cpu = null;
        if (GetSystemTimes(out var idle, out var kernel, out var user))
        {
            long total = kernel + user, delta = total - prevTotal;
            if (prevTotal != 0 && delta > 0) cpu = Math.Clamp((int)(100 - 100 * (idle - prevIdle) / delta), 0, 100);
            prevIdle = idle; prevTotal = total;
        }
        uint[] mem = new uint[16]; mem[0] = 64;
        int? ram = GlobalMemoryStatusEx(mem) ? (int)mem[1] : null;
        var reading = gpu?.IsCompletedSuccessfully == true ? gpu.Result : default;
        if (needGpu && gpu?.IsCompleted != false) gpu = Task.Run(ReadGpu);
        return new(cpu, ram, reading.Item1, reading.Item2);
    }
}
