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
partial class Engine(Disk disk, Player player, IControls controls)
{
    public readonly Launchers Apps = new(disk.Folder);
    public readonly Banners Notices = new();
    readonly Dictionary<string, Chrono> timers = [];
    public Preferences Settings => Data.Settings ?? new Preferences();
    long retryAfter;
    public void Configure(Preferences next)
    {
        next.Validate();
        lock (Gate)
        {
            var old = Settings;
            Save(Data with { Settings = next });
            player.Volume(Data.Mix, next);
            if (old.VirtualMic != next.VirtualMic || next.Source != old.Source || next.LocalPads != old.LocalPads)
            {
                if (player.Bridge.Route != null) Route(new("", "", false));
                retryAfter = 0;
            }
        }
    }
    void AutoRoute(AudioState? audio)
    {
        if (!Settings.VirtualMic || Environment.TickCount64 < retryAfter || player.Bridge.Route != null || audio == null || !clients.Any(c => c.Admin)) return;
        var sink = audio.Devices.FirstOrDefault(d => d.Pichet && !d.Input);
        if (sink == null || !audio.Devices.Any(d => d.Pichet && d.Input)) return;
        if (Settings.Source != "" && !audio.Devices.Any(d => d.Input && !d.Pichet && d.Id == Settings.Source)) return;
        retryAfter = Environment.TickCount64 + 8000;
        try { Route(new(sink.Id, Settings.Source, Settings.LocalPads), audio.Devices); } catch { /* User can retry from settings. */ }
    }
    public readonly VideoRelay Video = new();
    public readonly ObsClient Obs = new();
    public readonly Bridge Listen = new();
    public readonly Sharing Share = new();
    public IEnumerable<Pad> Active => Data.Deck is { } d ? d.Profiles[d.Active].Pages.SelectMany(p => p.Pads) : [];
    public void Route(Routing r, Endpoint[]? endpoints = null)
    {
        lock (Gate)
        {
            if (r.Destination != "") PichetAudio.Resolve(endpoints ??= Mixer.Devices(), r);
            player.Stop();
            try { player.Bridge.Start(r, endpoints: endpoints, useDefault: Data.Output < 0); } finally { if (controls is Controls native) native.Source = player.Bridge.Route?.Mic; }
        }
    }
    public readonly object Gate = new();
    public Store Data = disk.Load();
    public Pairing Pair = new();
    readonly List<Client> clients = [];
    public int Online { get { lock (Gate) return clients.Count(c => !c.Admin && Allowed(c.Key)); } }
    int version;
    public void Save(Store data)
    {
        var lastDeck = Data.Deck; var lastClips = Data.Clips; int lastOutput = Data.Output;
        Data = disk.Save(data);
        if (!ReferenceEquals(data.Deck, lastDeck) || !ReferenceEquals(data.Clips, lastClips) || data.Output != lastOutput) version++;
        var pads = Data.Deck?.Profiles.SelectMany(p => p.Pages).SelectMany(p => p.Pads).ToArray() ?? [];
        foreach (var id in Apps.Labels().Keys) if (!pads.Any(p => p.Kind == "launcher" && p.Id == id)) Apps.Bind(id, null);
        foreach (var id in timers.Keys.ToArray()) if (!pads.Any(p => p.Kind == "chrono" && p.Id == id)) timers.Remove(id);
        if (!Active.Any(p => p.Kind == "notifications")) Notices.Set(false);
        if (Share.Id != null && !Active.Any(p => p.Kind == "window" && p.Id == Share.Id)) Share.Set(null);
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
        int? seek = null; bool obs = false, mixObs = false; string? media = null; string? discord = null;
        lock (Gate)
        {
            if (!admin && !Allowed(key)) throw new UnauthorizedAccessException();
            var b = Data.Deck!.Profiles[Data.Deck.Active].Pages.SelectMany(page => page.Pads).Single(x => x.Id == c.Id);
            var kind = b.Kind switch { "action" => b.Action, "player" or "transport" when c.Op is "prev" or "play" or "next" => c.Op, _ => b.Kind };
            if (kind != "sound" && b.Kind is not ("chrono" or "player" or "transport" or "apps" or "devices" or "discord" or "obs" or "obsMixer") && c.Op != "") throw new InvalidDataException();
            switch (kind)
            {
                case "player" when c.Op == "seek" && c.Target == "" && c.Value is >= 0 and <= 10000: seek = c.Value; break;
                case "launcher": Apps.Launch(c); break;
                case "chrono": if (c.Target != "" || c.Value != null) throw new InvalidDataException(); timers[b.Id] = timers.GetValueOrDefault(b.Id, new Chrono()).Apply(c.Op, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()); break;
                case "apps":
                    if (c.Op is not ("level" or "toggle") || c.Op == "level" && c.Value == null) throw new InvalidDataException();
                    if (c.Target == "@pads")
                    {
                        if (player.Bridge.Route?.Local != true) throw new InvalidDataException();
                        Configure(c.Op == "toggle" ? Settings with { PadMuted = !Settings.PadMuted } : Settings with { PadReturn = c.Value!.Value });
                        break;
                    }
                    if (c.Target == "@monitor") { Listen.Adjust(c.Op == "level" ? c.Value : null, c.Op == "toggle"); break; }
                    Mixer.Sessions(c.Target, c.Op == "level" ? c.Value : null, c.Op == "toggle"); break;
                case "devices":
                    if (c.Op is not ("input" or "output")) throw new InvalidDataException();
                    Mixer.Switch(c.Target, c.Op == "input"); break;
                case "obsMixer": mixObs = true; break;
                case "obs": obs = true; break;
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
                    if (kind == "mix") { Save(Data with { Mix = c.Value!.Value }); player.Volume(Data.Mix, Settings); }
                    else if (controls.Get(kind is "mic" or "micLevel", toggle ? null : c.Value, toggle) == null) throw new InvalidOperationException();
                    break;
                case "play": case "next": case "prev": media = kind; break;
                default: throw new InvalidDataException();
            }
        }
        if (seek.HasValue) await controls.Seek(seek.Value);
        if (mixObs) await Obs.Mix(c);
        if (obs) await Obs.Execute(c);
        if (discord != null) Discord.Run(discord); if (media != null) await controls.Media(media);
    }
    public async Task Tick(CancellationToken ct)
    {
        var history = new Queue<Measures>();
        var performance = new Performance(); Measures? stats = null;
        AudioState? audio = null; long sensorsAt = 0, audioAt = 0, mediaAt = 0, noticeAt = 0, levelsAt = 0;
        Task<Track?>? mediaRead = null;
        Task<AudioState>? audioRead = null;
        Task<(Level?, Level?)>? levelsRead = null;
        Level? main = null, mic = null; Track? track = null; string lastAdmin = "";
        var packets = new string[8];
        var changed = new bool[packets.Length];
        AudioState? lastAudio = null;
        ObsStatus? lastObs = null;
        Track? lastTrack = null;
        bool playing = false;
        int lastMix = -1;
        void Packet(int slot, object value)
        {
            var json = Encode(value);
            changed[slot] = packets[slot] != json;
            packets[slot] = json;
        }
        while (!ct.IsCancellationRequested)
        {
            await Task.Delay(100, ct);
            try
            {
                lock (Gate) { Obs.WantMixer = clients.Any(c => c.Admin || Allowed(c.Key)) && Active.Any(p => p.Kind == "obsMixer"); if (clients.Count == 0) continue; }
                var now = Environment.TickCount64;
                bool sensors = now >= sensorsAt;
                if (sensors)
                {
                    Pad[] widgets;
                    lock (Gate) widgets = Active.Where(p => p.Kind is "performance" or "chart").ToArray();
                    sensorsAt = now + (widgets.Length == 0 ? 500 : 2000);
                    stats = widgets.Length == 0 ? null : performance.Read(widgets.Any(p => p.Metrics == null || p.Metrics.Any(k => k is "gpu" or "temp")));
                    if (stats == null) history.Clear(); else { history.Enqueue(stats); if (history.Count > 30) history.Dequeue(); }
                }
                if (now >= noticeAt) { noticeAt = now + 1000; lock (Gate) Notices.Sample(); }
                // Slow COM calls must not hold up WebSocket updates. At most one read per source.
                if (audioRead is { IsCompleted: true })
                {
                    var job = audioRead; audioRead = null;
                    try { audio = await job; } catch { audio = null; }
                }
                if (mediaRead is { IsCompleted: true })
                {
                    var job = mediaRead; mediaRead = null;
                    try { track = await job; } catch { track = null; }
                }
                if (levelsRead is { IsCompleted: true })
                {
                    var job = levelsRead; levelsRead = null;
                    try { (main, mic) = await job; } catch { main = mic = null; }
                }
                if (now >= audioAt && audioRead == null) { audioAt = now + 800; audioRead = Task.Run(() => Mixer.Snapshot()); }
                if (now >= mediaAt && mediaRead == null) { mediaAt = now + 1000; mediaRead = Task.Run(() => controls.Read()); }
                if (now >= levelsAt && levelsRead == null) { levelsAt = now + 300; levelsRead = Task.Run(() => (controls.Get(false), controls.Get(true))); }
                lock (Gate)
                {
                    if (Pair.Pending?.Until <= DateTime.UtcNow) Pair.Pending = null;
                    if (player.Bridge.Lost) { Route(new Routing("", "", false)); retryAfter = now + 2000; }
                    if (Listen.Lost) Listen.Dispose();
                    AutoRoute(audio);
                    if (audio != null) player.Bridge.RefreshReturn(audio.Devices, Data.Output < 0);
                    Array.Clear(changed);
                    if (lastAudio != audio || packets[0] == null) { Packet(0, new { audio }); lastAudio = audio; }
                    var obs = Obs.State;
                    Packet(7, new { obsMix = Obs.Channels });
                    if (!ReferenceEquals(lastObs, obs)) { Packet(1, new { obs }); lastObs = obs; }
                    if (sensors || packets[2] == null) Packet(2, new { stats, history });
                    if (lastTrack != track || packets[3] == null) { Packet(3, new { track }); lastTrack = track; }
                    if (player.Playing || playing || lastMix != Data.Mix)
                    {
                        Packet(4, new { progress = player.Progress(), mix = Data.Mix });
                        playing = player.Playing; lastMix = Data.Mix;
                    }
                    Packet(5, new { main, mic, videoReady = Video.Ready });
                    Packet(6, new { Settings.Animations, Settings.Haptics, Settings.LargePortrait, timers, launchers = Apps.Labels(), banners = Notices.Items, listening = Notices.Enabled, sharing = Share.Id, padFeedback = player.Bridge.Route?.Local == true ? new ChannelInfo("@pads", "Retour sons", Settings.PadReturn, Settings.PadMuted) : null, monitor = Listen.Feedback, route = player.Bridge.Route });

                    var adm = !clients.Any(x => x.Admin) ? "" : Encode(new { settings = Settings, pending = Pair.Pending is { } t ? new { t.Id, t.Name } : null, devices = Data.Devices.Select(d => new { d.Id, d.Name, online = clients.Any(c => c.Key == d.Hash) }) });
                    string? adminDeck = null, remoteDeck = null;
                    foreach (var c in clients)
                    {
                        var role = c.Admin ? "editor" : Allowed(c.Key) ? "remote" : Pair.Pending?.Hash == c.Key ? "waiting" : "guest";
                        bool fresh = c.Role != role;
                        if (fresh) c.Push(Encode(new { role, serverTime = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() }));
                        c.Role = role;
                        if (role is "guest" or "waiting") continue;
                        if (fresh || c.Version != version) c.Push(c.Admin ? adminDeck ??= Encode(new { deck = Data.Deck, clips = Data.Clips, output = Data.Output }) : remoteDeck ??= Encode(new { deck = Data.Deck, output = Data.Output }));
                        for (int i = 0; i < packets.Length; i++) if (fresh || changed[i]) c.Push(packets[i]);
                        if (c.Admin && (fresh || adm != lastAdmin)) c.Push(adm);
                        c.Version = version;
                    }
                    lastAdmin = adm;
                }
            }
            catch (Exception e) { Console.Error.WriteLine(e.Message); }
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
                if (clients.Count == 0) player.Stop();
                if (c.Admin && !clients.Any(x => x.Admin))
                {
                    retryAfter = 0; Listen.Dispose();
                    Notices.Set(false); Share.Set(null);
                    if (player.Bridge.Route != null) Route(new Routing("", "", false));
                }
                player.Stop(null, key);
            }
        }
    }
}

