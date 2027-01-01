using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using System.Threading.Channels;

// Only session descriptions travel through Kestrel. Video uses a local WebRTC connection.
sealed class VideoRelay
{
    sealed class Link
    {
        public readonly Channel<string> Out = Channel.CreateBounded<string>(32);
        public void Send(string value) { if (!Out.Writer.TryWrite(value)) Out.Writer.TryComplete(); }
    }
    readonly object gate = new();
    readonly Dictionary<string, Link> viewers = [];
    Link? host;
    public bool Ready { get { lock (gate) return host != null; } }

    public async Task Serve(HttpContext c, bool admin, Func<bool> allowed)
    {
        if (!c.WebSockets.IsWebSocketRequest || !allowed()) { c.Response.StatusCode = 403; return; }
        using var ws = await c.WebSockets.AcceptWebSocketAsync();
        var id = Guid.NewGuid().ToString("N");
        var link = new Link();
        lock (gate)
        {
            if (admin)
            {
                if (host != null) return;
                host = link;
            }
            else
            {
                if (host == null || viewers.Count >= 6) return;
                viewers.Add(id, link);
            }
        }
        using var end = CancellationTokenSource.CreateLinkedTokenSource(c.RequestAborted);
        async Task Write()
        {
            await foreach (var msg in link.Out.Reader.ReadAllAsync(end.Token))
                await ws.SendAsync(Encoding.UTF8.GetBytes(msg), WebSocketMessageType.Text, true, end.Token);
        }
        async Task Read()
        {
            var bytes = new byte[65536];
            int count = 0;
            while (!end.IsCancellationRequested)
            {
                var part = await ws.ReceiveAsync(bytes.AsMemory(count), end.Token);
                if (part.MessageType != WebSocketMessageType.Text) return;
                count += part.Count;
                if (count >= bytes.Length) return;
                if (!part.EndOfMessage) continue;
                var packet = JsonSerializer.Deserialize<JsonElement>(bytes.AsSpan(0, count));
                count = 0;
                var sdp = packet.GetProperty("sdp").GetString();
                if (string.IsNullOrEmpty(sdp) || !sdp.Contains("m=video ") || sdp.Contains("m=audio ") || sdp.Contains("m=application ")) return;
                lock (gate)
                {
                    if (admin)
                    {
                        var key = packet.GetProperty("id").GetString()!;
                        if (viewers.TryGetValue(key, out var viewer)) viewer.Send(JsonSerializer.Serialize(new { sdp }));
                    }
                    else
                    {
                        var width = packet.TryGetProperty("width", out var size) ? Math.Clamp(size.GetInt32(), 160, 1280) : 1280;
                        host?.Send(JsonSerializer.Serialize(new { id, sdp, width }));
                        // One offer per socket. Keep the connection open for revocation.
                        break;
                    }
                }
            }
            if (!admin) await ws.ReceiveAsync(bytes.AsMemory(), end.Token);
        }
        async Task Watch()
        {
            while (allowed()) await Task.Delay(750, end.Token);
        }
        try
        {
            var tasks = new[] { Read(), Write(), Watch() };
            await Task.WhenAny(tasks);
            end.Cancel();
            try { await Task.WhenAll(tasks); } catch (Exception) when (end.IsCancellationRequested) { }
        }
        finally
        {
            lock (gate)
            {
                if (admin)
                {
                    host = null;
                    foreach (var peer in viewers.Values) peer.Out.Writer.TryComplete();
                    viewers.Clear();
                }
                else
                {
                    viewers.Remove(id);
                    host?.Send(JsonSerializer.Serialize(new { id, closed = true }));
                }
            }
        }
    }
}
