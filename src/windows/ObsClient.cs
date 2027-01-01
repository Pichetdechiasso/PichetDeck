using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

record ObsLogin(int Port, string Password);
record ObsStatus(string Status, string[] Scenes, string Scene, bool Live, bool Recording, bool Paused, bool? Camera, bool Replay);
sealed partial class ObsClient : IDisposable
{
    readonly SemaphoreSlim gate = new(1);
    ClientWebSocket? ws;
    ObsLogin? login;
    long retry;
    public volatile ObsStatus State = Offline("Déconnecté");
    static ObsStatus Offline(string status) => new(status, [], "", false, false, false, null, false);
    static string Hash(string s) => Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(s)));

    async Task<JsonElement> Receive(int op, CancellationToken ct, ClientWebSocket? socket = null)
    {
        using var buffer = new MemoryStream();
        var chunk = new byte[8192];
        while (true)
        {
            var r = await (socket ?? ws!).ReceiveAsync(chunk.AsMemory(), ct);
            if (r.MessageType != WebSocketMessageType.Text || buffer.Length + r.Count > 1048576) throw new InvalidDataException();
            buffer.Write(chunk, 0, r.Count);
            if (r.EndOfMessage) break;
        }
        var packet = JsonSerializer.Deserialize<JsonElement>(buffer.ToArray());
        if (packet.GetProperty("op").GetInt32() != op) throw new InvalidDataException();
        return packet.GetProperty("d");
    }

    Task Send(object packet, CancellationToken ct, ClientWebSocket? socket = null) =>
        (socket ?? ws!).SendAsync(new ArraySegment<byte>(JsonSerializer.SerializeToUtf8Bytes(packet)), WebSocketMessageType.Text, true, ct);

    async Task Connect(ObsLogin cfg, CancellationToken ct)
    {
        ws = new ClientWebSocket();
        await Identify(ws, cfg, 0, ct);
    }

    async Task Identify(ClientWebSocket socket, ObsLogin cfg, int events, CancellationToken ct)
    {
        socket.Options.Proxy = null;
        socket.Options.AddSubProtocol("obswebsocket.json");
        await socket.ConnectAsync(new Uri($"ws://127.0.0.1:{cfg.Port}/"), ct);
        var hello = await Receive(0, ct, socket);
        var identify = new Dictionary<string, object> { ["rpcVersion"] = 1, ["eventSubscriptions"] = events };
        if (hello.TryGetProperty("authentication", out var auth))
        {
            var secret = Hash(cfg.Password + auth.GetProperty("salt").GetString());
            identify["authentication"] = Hash(secret + auth.GetProperty("challenge").GetString());
        }
        await Send(new { op = 1, d = identify }, ct, socket);
        await Receive(2, ct, socket);
    }

    async Task<JsonElement> Request(string requestType, CancellationToken ct, object? data = null, bool optional = false)
    {
        var requestId = Guid.NewGuid().ToString("N");
        await Send(new { op = 6, d = new { requestType, requestId, requestData = data ?? new { } } }, ct);
        var response = await Receive(7, ct);
        if (response.GetProperty("requestId").GetString() != requestId) throw new InvalidDataException();
        if (!response.GetProperty("requestStatus").GetProperty("result").GetBoolean())
        {
            if (optional) return default;
            throw new InvalidOperationException();
        }
        return response.TryGetProperty("responseData", out var result) ? result : default;
    }

    static bool Active(JsonElement x) => x.ValueKind == JsonValueKind.Object && x.GetProperty("outputActive").GetBoolean();
    async Task Refresh(CancellationToken ct)
    {
        var list = await Request("GetSceneList", ct);
        var live = await Request("GetStreamStatus", ct);
        var rec = await Request("GetRecordStatus", ct);
        var cam = await Request("GetVirtualCamStatus", ct, optional: true);
        var replay = await Request("GetReplayBufferStatus", ct, optional: true);
        State = new("Connecté", list.GetProperty("scenes").EnumerateArray().Reverse().Select(x => x.GetProperty("sceneName").GetString()!).ToArray(),
            list.GetProperty("currentProgramSceneName").GetString()!, Active(live), Active(rec),
            rec.TryGetProperty("outputPaused", out var paused) && paused.GetBoolean(), cam.ValueKind == JsonValueKind.Object ? Active(cam) : null, Active(replay));
    }

    byte[]? frame;
    string? frameScene;
    long captured;

    public async Task<byte[]?> Preview()
    {
        if (!await gate.WaitAsync(350)) return null;
        try
        {
            if (ws == null || State.Scene.Length == 0) return null;
            var started = Environment.TickCount64;
            if (frameScene == State.Scene && started - captured < 75) return frame;
            using var timeout = new CancellationTokenSource(2500);
            JsonElement reply;
            try
            {
                reply = await Request("GetSourceScreenshot", timeout.Token, new
                {
                    sourceName = State.Scene,
                    imageFormat = "jpg",
                    imageWidth = 640,
                    imageHeight = 360,
                    imageCompressionQuality = 68
                }, optional: true);
            }
            catch { Lost(); return null; }
            if (reply.ValueKind != JsonValueKind.Object || !reply.TryGetProperty("imageData", out var image)) return null;
            var data = image.GetString();
            if (data == null || data.Length > 900000) return null;
            var bytes = Convert.FromBase64String(data[(data.IndexOf(',') + 1)..]);
            if (bytes is not [0xff, 0xd8, ..]) return null;
            frameScene = State.Scene;
            captured = started;
            return frame = bytes;
        }
        finally { gate.Release(); }
    }

    public async Task Configure(ObsLogin cfg, string? root = null)
    {
        if (cfg.Port is < 0 or > 65535 || cfg.Password is null or { Length: > 512 }) throw new InvalidDataException();
        await gate.WaitAsync();
        try
        {
            if (root != null) ObsCredentials.Save(root, cfg);
            Dispose();
            login = cfg.Port == 0 ? null : cfg;
            State = Offline(login == null ? "Déconnecté" : "Connexion…");
            retry = 0;
        }
        finally { gate.Release(); }
    }

    public async Task Poll(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            await Task.Delay(1500, ct);
            await gate.WaitAsync(ct);
            try
            {
                if (login == null || Environment.TickCount64 < retry) continue;
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
                timeout.CancelAfter(3000);
                if (ws == null) await Connect(login, timeout.Token);
                await Refresh(timeout.Token);
                await RefreshMixer(timeout.Token, ct);
            }
            catch { Lost(); }
            finally { gate.Release(); }
        }
    }

    void Lost()
    {
        Dispose();
        State = Offline("Vérifiez OBS, le port et le mot de passe");
        retry = Environment.TickCount64 + 5000;
    }

    public async Task Execute(Command cmd)
    {
        if (!await gate.WaitAsync(500)) throw new InvalidOperationException();
        try
        {
            if (ws == null || cmd.Value != null || (cmd.Op != "scene" && cmd.Target != "")) throw new InvalidDataException();
            var action = cmd.Op switch
            {
                "scene" when State.Scenes.Contains(cmd.Target) => "SetCurrentProgramScene",
                "live" => "StartStream",
                "end" => "StopStream",
                "record" => "StartRecord",
                "stop" => "StopRecord",
                "pause" => "PauseRecord",
                "resume" => "ResumeRecord",
                "camera" => "StartVirtualCam",
                "off" => "StopVirtualCam",
                "replay" when State.Replay => "SaveReplayBuffer",
                _ => throw new InvalidDataException()
            };
            using var timeout = new CancellationTokenSource(4000);
            try
            {
                await Request(action, timeout.Token, cmd.Op == "scene" ? new { sceneName = cmd.Target } : null);
                await Refresh(timeout.Token);
            }
            catch (InvalidOperationException) when (ws?.State == WebSocketState.Open) { throw; }
            catch { Lost(); throw; }
        }
        finally { gate.Release(); }
    }
    public void Dispose() { StopMixer(); frame = null; frameScene = null; ws?.Dispose(); ws = null; }
}
