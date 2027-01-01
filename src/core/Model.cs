using System.Text.Json;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
record StripConfig(string Id, string Label = "", bool Hidden = false, bool Pinned = false, string? Original = null);
record DeckStyle(int Radius = 14, int Shadow = 8, int Border = 1, int Gap = 9, int Glow = 55, int Wave = 45, int Diameter = 230, bool Titles = true);
record Pad(string Id, string Kind, string Name, string Color, string Icon, int Width, int Height, string Sound = "", int Gain = 80, string Mode = "once", string Action = "play", int Target = 0, int Version = 1, Box? Wide = null, Box? Tall = null, Paint? Paint = null, string[]? Metrics = null, string? Source = null, string? CustomIcon = null, int Cell = 0, bool Vertical = false, StripConfig[]? Strips = null, string Unit = "auto", bool? Titles = null, int? Glow = null, int? Inset = null);
record Sheet(string Name, Pad[] Pads, Paint? Paint = null);
record Profile(string Name, Sheet[] Pages, int Columns = 5, int Rows = 4);
record Deck(int Version, int Active, int Page, Profile[] Profiles, DeckStyle? Style = null)
{
    static bool ValidSource(string kind, string value) => value.Length <= 1024 && !value.Any(char.IsControl) && (kind switch
    {
        "weather" => value.Length <= 80,
        "youtube" => Regex.IsMatch(value, "^[a-zA-Z0-9_-]{11}$"),
        "twitch" => Regex.IsMatch(value, "^[a-zA-Z0-9_]{1,25}$"),
        "web" => Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme == "https" && uri.Host.Length > 0 && uri.UserInfo == "" && !uri.IsLoopback,
        _ => false
    });
    public Sheet Current() => Profiles[Active].Pages[Page];
    public void Validate()
    {
        if (Version is not (1 or 2 or 3 or 4 or 5 or 6) || Profiles.Length is < 1 or > 32) throw new InvalidDataException();
        if (Style is { } style && (style.Radius is < 0 or > 36 || style.Shadow is < 0 or > 32 || style.Border is < 0 or > 6 || style.Gap is < 2 or > 20 || style.Glow is < 0 or > 100 || style.Wave is < 0 or > 100 || style.Diameter is < 80 or > 480)) throw new InvalidDataException();
        _ = Current();
        HashSet<string> ids = [];
        foreach (var p in Profiles)
        {
            if (p.Columns is < 3 or > 8 || p.Rows is < 2 or > 6 || p.Name.Length is < 1 or > 60 || p.Pages.Length is < 1 or > 32) throw new InvalidDataException();
            foreach (var s in p.Pages)
            {
                if (s.Name.Length is < 1 or > 60 || s.Pads.Length > 80) throw new InvalidDataException();
                s.Paint?.Validate(page: true); foreach (var b in s.Pads)
                {
                    if (b.Glow is < 0 or > 100 || b.Inset is < 0 or > 12 || b.Unit is not ("auto" or "db" or "percent") ||
                        b.Strips is { } strips && (strips.Length > 128 || strips.Any(x => x == null || x.Id is not { Length: > 0 and <= 512 } || x.Original is { Length: > 512 } || x.Label is not { Length: <= 80 }) || strips.DistinctBy(x => x.Id).Count() != strips.Length)) throw new InvalidDataException();
                    b.Wide?.Validate(); b.Tall?.Validate(); b.Paint?.Validate(); if (!ids.Add(b.Id) || b.Version != 1 || !Regex.IsMatch(b.Id, @"\A[a-zA-Z0-9-]{1,60}\z") ||
                    b.Metrics is { } keys && (keys.Length is < 1 or > 4 || keys.Distinct().Count() != keys.Length || keys.Any(k => k is not ("cpu" or "ram" or "gpu" or "temp"))) ||
                    b.Source is { Length: > 0 } src && !ValidSource(b.Kind, src) ||
                    b.Kind is not ("chart" or "notifications" or "launcher" or "chrono" or "youtube" or "twitch" or "web" or "weather" or "calendar" or "ping" or "window" or "performance" or "dial" or "master" or "micLevel" or "mute" or "mic" or "player" or "transport" or "sound" or "stop" or "clock" or "text" or "nav" or "action" or "mix" or "apps" or "devices" or "discord" or "obs" or "obsPreview" or "obsMixer") ||
                    b.Action is not ("prev" or "play" or "next" or "mute" or "mic" or "stop") ||
                    b.Mode is not ("once" or "hold" or "loop" or "toggle") ||
                    b.CustomIcon != null && !Guid.TryParseExact(b.CustomIcon, "N", out _) || b.Cell < 0 || b.Cell > p.Columns * p.Rows || b.Cell > 0 && ((b.Cell - 1) % p.Columns + b.Width > p.Columns || (b.Cell - 1) / p.Columns + b.Height > p.Rows) || b.Width < 1 || b.Width > p.Columns || b.Height < 1 || b.Height > p.Rows || b.Gain is < 0 or > 100 ||
                    b.Target is < 0 or > 31 || b.Name.Length > 80 || b.Icon.Length > 40 ||
                    !Regex.IsMatch(b.Color, @"\A#[0-9a-fA-F]{6}\z") ||
                    (b.Sound != "" && !Guid.TryParseExact(b.Sound, "N", out _))) throw new InvalidDataException();
                }
            }
        }
    }
}
record Clip(string Id, string Name, string Ext);
record Device(string Id, string Name, string Hash);
record Store(Deck? Deck, Clip[] Clips, Device[] Devices, int Mix = 80, int Output = -1, Preferences? Settings = null);
class Disk(string root)
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    public string Folder => root;
    string FileName => Path.Combine(root, "deck.json");
    public Store Load() => File.Exists(FileName) ? JsonSerializer.Deserialize<Store>(File.ReadAllText(FileName), Json)! : new(null, [], []);
    public Store Save(Store data)
    {
        File.WriteAllText(FileName + ".tmp", JsonSerializer.Serialize(data, Json));
        File.Move(FileName + ".tmp", FileName, true); return data;
    }
}
record Ticket(string Id, string Name, string Hash, DateTime Until);
class Pairing
{
    public Ticket? Pending;
    public string Code = "";
    public DateTime Until;
    public static string Token() => Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
    public static string Hash(string s) => Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(s)));
    public void Issue() { Code = Token(); Until = DateTime.UtcNow.AddMinutes(3); }
    public string Claim(string code, string name)
    {
        if (Code == "" || code != Code || DateTime.UtcNow >= Until || name.Trim().Length is < 1 or > 48 || Pending != null) throw new InvalidDataException();
        Code = ""; var secret = Token(); Pending = new(Token()[..12], name.Trim(), Hash(secret), DateTime.UtcNow.AddMinutes(2)); return secret;
    }
}
