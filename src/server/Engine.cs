using System.Net.WebSockets;
using System.Text.Json;
using System.Threading.Channels;
record Command(string Id, string Op = "", int? Value = null, string Target = "");
record Decision(string Id, bool Allow);
record Claim(string Code, string Name);
class Client(string key, bool admin)
{
    public string Key = key;
    public bool Admin = admin;
    public Channel<string> Messages = Channel.CreateBounded<string>(64);
    public string Role = "";
    public int Version = -1;
    public void Push(string data) { if (!Messages.Writer.TryWrite(data)) Messages.Writer.TryComplete(); }
}
class Engine(Disk disk, Player player, IControls controls)
{
    public readonly Bridge Listen = new();
    public readonly Sharing Share = new();
    public IEnumerable<Pad> Active => Data.Deck is { } d ? d.Profiles[d.Active].Pages.SelectMany(p => p.Pads) : [];
    public void Route(Routing r)
    {
        lock (Gate)
        {
            player.Stop();
            try { player.Bridge.Start(r); } finally { if (controls is Controls native) native.Source = player.Bridge.Route?.Mic; }
        }
    }
    public readonly object Gate = new();
    public Store Data = disk.Load();
    public Pairing Pair = new();
    readonly List<Client> clients = [];
    int version;
    public void Save(Store data)
    {
        Data = disk.Save(data);
        version++;
        if (Share.Id != null && !Active.Any(p => p.Kind == "window" && p.Id == Share.Id)) Share.Set(null);
        if (Listen.Route != null && !Active.Any(p => p.Kind == "apps")) Listen.Dispose();
    }
    public void Decide(Decision d)
    {
        var t = Pair.Pending;
        if (t == null || t.Id != d.Id || t.Until <= DateTime.UtcNow) throw new InvalidDataException();
        if (d.Allow) Save(Data with { Devices = [.. Data.Devices, new(t.Id, t.Name, t.Hash)] });
        Pair.Pending = null;
    }
    public bool Allowed(string key) => Data.Devices.Any(d => d.Hash == key);
    public async Task Run(Command c, string key, bool admin)
    {
        string? media = null; string? discord = null;
        lock (Gate)
        {
            if (!admin && !Allowed(key)) throw new UnauthorizedAccessException();
            var b = Data.Deck!.Profiles[Data.Deck.Active].Pages.SelectMany(page => page.Pads).Single(x => x.Id == c.Id);
            var kind = b.Kind switch { "action" => b.Action, "player" or "transport" when c.Op is "prev" or "play" or "next" => c.Op, _ => b.Kind };
            if (kind != "sound" && b.Kind is not ("player" or "transport" or "apps" or "devices" or "discord") && c.Op != "") throw new InvalidDataException();
            switch (kind)
            {
                case "apps":
                    if (c.Op is not ("level" or "toggle") || c.Op == "level" && c.Value == null) throw new InvalidDataException();
                    if (c.Target == "@monitor") { Listen.Adjust(c.Op == "level" ? c.Value : null, c.Op == "toggle"); break; }
                    Mixer.Sessions(c.Target, c.Op == "level" ? c.Value : null, c.Op == "toggle"); break;
                case "devices":
                    if (c.Op is not ("input" or "output")) throw new InvalidDataException();
                    Mixer.Switch(c.Target, c.Op == "input"); break;
                case "discord": discord = c.Op; break;
                case "sound":
                    if (c.Op == "release") player.Stop(b.Id, key);
                    else if (c.Op == "stop") player.Stop(b.Id);
                    else if (c.Op == "") player.Play(b, Data, key);
                    else throw new InvalidDataException();
                    break;
                case "stop": player.Stop(); break;
                case "mic":
                case "mute":
                case "master":
                case "dial":
                case "micLevel":
                case "mix":
                    var toggle = kind is "mic" or "mute";
                    if (!toggle && c.Value is null or < 0 or > 100) throw new InvalidDataException();
                    if (kind == "mix") { Save(Data with { Mix = c.Value!.Value }); player.Volume(Data.Mix); }
                    else if (controls.Get(kind is "mic" or "micLevel", toggle ? null : c.Value, toggle) == null) throw new InvalidOperationException();
                    break;
                case "play": case "next": case "prev": media = kind; break;
                default: throw new InvalidDataException();
            }
        }
        if (discord != null) Discord.Run(discord); if (media != null) await controls.Media(media);
    }
    public async Task Tick(CancellationToken ct)
    {
        var performance = new Performance(); Measures? stats = null;
        AudioState? audio = null; string lastAudio = ""; int n = 0; Level? main = null, mic = null; Track? track = null; string lastAdmin = "", live = "";
        while (!ct.IsCancellationRequested)
        {
            await Task.Delay(100, ct);
            try
            {
                lock (Gate) { if (clients.Count == 0) { player.Stop(); continue; } }
                if (n % 20 == 0)
                {
                    Pad[] widgets;
                    lock (Gate) widgets = Active.Where(p => p.Kind == "performance").ToArray();
                    stats = widgets.Length == 0 ? null : performance.Read(widgets.Any(p => p.Metrics == null || p.Metrics.Any(k => k is "gpu" or "temp")));
                }
                if (n % 8 == 0) { try { audio = Mixer.Snapshot(); } catch { audio = null; } }
                if (n % 10 == 0) track = await controls.Read().WaitAsync(TimeSpan.FromSeconds(2));
                if (n++ % 3 == 0) { main = controls.Get(false); mic = controls.Get(true); }
                lock (Gate)
                {
                    if (Pair.Pending?.Until <= DateTime.UtcNow) Pair.Pending = null;
                    if (player.Bridge.Lost) { Route(new Routing("", "", false)); }
                    if (Listen.Lost) Listen.Dispose();
                    var channels = Encode(new { sharing = Share.Id, stats, monitor = Listen.Feedback, audio, route = player.Bridge.Route });
                    var next = Encode(new { main, mic, track, progress = player.Progress(), mix = Data.Mix });
                    var adm = Encode(new { pending = Pair.Pending is { } t ? new { t.Id, t.Name } : null, devices = Data.Devices.Select(d => new { d.Id, d.Name, online = clients.Any(c => c.Key == d.Hash) }) });
                    foreach (var c in clients)
                    {
                        var role = c.Admin ? "editor" : Allowed(c.Key) ? "remote" : Pair.Pending?.Hash == c.Key ? "waiting" : "guest";
                        bool fresh = c.Role != role;
                        if (fresh) c.Push(Encode(new { role }));
                        c.Role = role;
                        if (role is "guest" or "waiting") continue;
                        if (fresh || c.Version != version) c.Push(Encode(new { deck = Data.Deck, clips = c.Admin ? Data.Clips : null, output = Data.Output }));
                        if (fresh || channels != lastAudio) c.Push(channels); if (fresh || next != live) c.Push(next);
                        if (c.Admin && (fresh || adm != lastAdmin)) c.Push(adm);
                        c.Version = version;
                    }
                    lastAudio = channels; live = next; lastAdmin = adm;
                }
            }
            catch (Exception e) { n++; Console.Error.WriteLine(e.Message); }
        }
    }
    static string Encode(object value) => JsonSerializer.Serialize(value, Disk.Json);
    public async Task Connect(WebSocket ws, string key, bool admin, CancellationToken cancel)
    {
        Client c = new(key, admin);
        lock (Gate) clients.Add(c);
        using var end = CancellationTokenSource.CreateLinkedTokenSource(cancel);
        async Task Send()
        {
            await foreach (var msg in c.Messages.Reader.ReadAllAsync(end.Token))
                await ws.SendAsync(System.Text.Encoding.UTF8.GetBytes(msg), WebSocketMessageType.Text, true, end.Token);
        }
        try { await Task.WhenAny(Send(), ws.ReceiveAsync(new ArraySegment<byte>(new byte[128]), end.Token)); }
        finally
        {
            end.Cancel();
            lock (Gate)
            {
                clients.Remove(c);
                if (c.Admin && !clients.Any(x => x.Admin))
                {
                    Listen.Dispose();
                    Share.Set(null);
                    if (player.Bridge.Route != null) Route(new Routing("", "", false));
                }
                player.Stop(null, key);
            }
        }
    }
}

