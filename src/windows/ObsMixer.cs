using System.Net.WebSockets;
using System.Text.Json;

record ObsChannel(string Name, double Db, bool Muted);

sealed partial class ObsClient
{
    public volatile bool WantMixer;
    public volatile ObsChannel[] Channels = [];
    volatile MeterSession? meters;
    sealed class MeterSession(CancellationToken parent)
    {
        public readonly CancellationTokenSource Stop = CancellationTokenSource.CreateLinkedTokenSource(parent);
        public volatile Dictionary<string, int>? Values;
        public Task? Reader;
    }
    public Dictionary<string, int>? Peaks => meters?.Values;

    void StopMixer()
    {
        Channels = [];
        var session = meters;
        meters = null;
        session?.Stop.Cancel();
        session?.Stop.Dispose();
    }

    async Task RefreshMixer(CancellationToken ct, CancellationToken lifetime)
    {
        if (!WantMixer) { if (meters != null) StopMixer(); return; }
        if (meters?.Reader is not { IsCompleted: false })
        {
            StopMixer();
            var session = new MeterSession(lifetime);
            meters = session;
            session.Reader = ReadMeters(session, login!, session.Stop.Token);
        }
        var result = await Request("GetInputList", ct, optional: true);
        List<ObsChannel> channels = [];
        if (result.ValueKind == JsonValueKind.Object && result.TryGetProperty("inputs", out var inputs))
        {
            foreach (var item in inputs.EnumerateArray().Take(96))
            {
                var inputName = item.GetProperty("inputName").GetString()!;
                var volume = await Request("GetInputVolume", ct, new { inputName }, true);
                if (volume.ValueKind != JsonValueKind.Object || !volume.TryGetProperty("inputVolumeDb", out var db)) continue;
                var mute = await Request("GetInputMute", ct, new { inputName }, true);
                if (mute.ValueKind == JsonValueKind.Object)
                    channels.Add(new(inputName, Math.Round(db.GetDouble(), 1), mute.GetProperty("inputMuted").GetBoolean()));
            }
        }
        Channels = channels.ToArray();
    }

    // Keep high-frequency events off the request/response socket used by scene controls.
    async Task ReadMeters(MeterSession session, ObsLogin cfg, CancellationToken ct)
    {
        using var socket = new ClientWebSocket();
        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(3000);
            await Identify(socket, cfg, 1 << 16, timeout.Token);
            while (!ct.IsCancellationRequested)
            {
                timeout.CancelAfter(3000);
                var evt = await Receive(5, timeout.Token, socket);
                if (evt.GetProperty("eventType").GetString() != "InputVolumeMeters") continue;
                var peaks = new Dictionary<string, int>();
                foreach (var input in evt.GetProperty("eventData").GetProperty("inputs").EnumerateArray().Take(96))
                {
                    double peak = 0;
                    foreach (var channel in input.GetProperty("inputLevelsMul").EnumerateArray())
                        if (channel.GetArrayLength() >= 2) peak = Math.Max(peak, channel[1].GetDouble());
                    peaks[input.GetProperty("inputName").GetString()!] = (int)Math.Round(20 * Math.Log10(Math.Max(0.001, peak)));
                }
                session.Values = peaks;
            }
        }
        catch (Exception ex) when (!ct.IsCancellationRequested) { Console.Error.WriteLine("OBS meters: " + ex.Message); }
        catch (Exception) when (ct.IsCancellationRequested) { }
        finally { session.Values = null; }
    }

    public async Task Mix(Command cmd)
    {
        if (!await gate.WaitAsync(500)) throw new InvalidOperationException();
        try
        {
            var inputName = cmd.Target;
            var channel = Channels.FirstOrDefault(x => x.Name == inputName);
            if (ws == null || !WantMixer || channel == null) throw new InvalidDataException();
            if (!(cmd.Op == "level" && cmd.Value is >= -60 and <= 6 || cmd.Op == "mute" && cmd.Value is 0 or 1)) throw new InvalidDataException();
            using var timeout = new CancellationTokenSource(2000);
            var next = channel;
            try
            {
                switch (cmd.Op)
                {
                    case "level":
                        if (cmd.Value == -60) await Request("SetInputVolume", timeout.Token, new { inputName, inputVolumeMul = 0.0 });
                        else await Request("SetInputVolume", timeout.Token, new { inputName, inputVolumeDb = cmd.Value });
                        next = channel with { Db = cmd.Value!.Value };
                        break;
                    case "mute":
                        await Request("SetInputMute", timeout.Token, new { inputName, inputMuted = cmd.Value == 1 });
                        next = channel with { Muted = cmd.Value == 1 };
                        break;
                }
            }
            catch (InvalidOperationException) when (ws?.State == WebSocketState.Open) { throw; }
            catch { Lost(); throw; }
            Channels = Channels.Select(x => x == channel ? next : x).ToArray();
        }
        finally { gate.Release(); }
    }
}
