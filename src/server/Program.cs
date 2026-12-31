using System.Net;
using System.Net.NetworkInformation;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using NAudio.Wave;
using QRCoder;
using System.Diagnostics;
var root = Environment.GetEnvironmentVariable("PICHET_DATA") ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PichetDeck");
Directory.CreateDirectory(root);
int port = int.Parse(Environment.GetEnvironmentVariable("PICHET_PORT") ?? "8750");
string local = "http://127.0.0.1:" + port;
bool service = args.Contains("--headless");
using var reopen = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\PichetDeckOpen" + port);
if (args.Length == 2 && args[0] == "--after" && int.TryParse(args[1], out var pid))
{
    try { using var prior = Process.GetProcessById(pid); prior.WaitForExit(15000); } catch (ArgumentException) { }
}
using var single = new Mutex(false, "Local\\PichetDeck" + port, out var created);
if (!created) { if (!service) reopen.Set(); return; }
try
{
    var ips = NetworkInterface.GetAllNetworkInterfaces().Where(i => i.OperationalStatus == OperationalStatus.Up)
    .SelectMany(i => i.GetIPProperties().UnicastAddresses).Select(a => a.Address)
    .Where(a => a.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork && Private(a)).Distinct().ToList();
    var chosen = Environment.GetEnvironmentVariable("PICHET_IP");
    if (chosen != null) ips.RemoveAll(a => a.ToString() != chosen);
    using var cert = LanTls.Load(Environment.GetEnvironmentVariable("PICHET_PFX"), Environment.GetEnvironmentVariable("PICHET_CERT_THUMBPRINT"));
    if (cert != null) ips.RemoveAll(ip => !LanTls.Covers(cert, ip));
    string Url(IPAddress ip) => (cert == null ? "http" : "https") + "://" + ip + ":" + port;
    var urls = ips.Select(Url).ToArray();
    var builder = WebApplication.CreateBuilder(new WebApplicationOptions { ContentRootPath = AppContext.BaseDirectory, Args = [] });
    builder.WebHost.ConfigureKestrel(k =>
    {
        k.Limits.MaxRequestBodySize = 33 * 1024 * 1024;
        k.Listen(IPAddress.Loopback, port);
        foreach (var ip in ips) k.Listen(ip, port, l => { if (cert != null) l.UseHttps(cert); });
    });
    builder.Services.AddRateLimiter(o => { o.RejectionStatusCode = 429; o.AddPolicy("pair", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress!, _ => new FixedWindowRateLimiterOptions { PermitLimit = 8, Window = TimeSpan.FromMinutes(1) })); });
    var app = builder.Build();
    using var player = new Player(root);
    var previous = Path.Combine(root, "deck.json");
    if (File.Exists(previous) && !File.Exists(previous + ".pre-0.6") && new Disk(root).Load().Deck?.Version < 6) File.Copy(previous, previous + ".pre-0.6");
    var controls = new Controls(); var engine = new Engine(new Disk(root), player, controls);
    var library = engine.Data.Clips;
    _ = Task.Run(async () => { foreach (var clip in library) await player.Warm(clip); });
    bool Admin(HttpContext c) => IPAddress.IsLoopback(c.Connection.RemoteIpAddress!) && c.Request.Host.Value == "127.0.0.1:" + port;
    string Key(HttpContext c) => Pairing.Hash(c.Request.Cookies["pichet" + port] ?? "");
    app.UseWebSockets();
    app.Use(async (c, next) =>
    {
        var r = c.Request; string origin = r.Scheme + "://" + r.Host;
        if (!Admin(c) && (!urls.Contains(origin) || !Private(c.Connection.RemoteIpAddress!) || r.Host.Host != c.Connection.LocalIpAddress!.ToString()) ||
        (r.Method != "GET" || c.WebSockets.IsWebSocketRequest) && r.Headers.Origin.ToString() != origin ||
        r.Path.StartsWithSegments("/admin") && !Admin(c)) { c.Response.StatusCode = 403; return; }
        c.Response.Headers["Referrer-Policy"] = "no-referrer";
        c.Response.Headers["X-Content-Type-Options"] = "nosniff";
        c.Response.Headers["Cache-Control"] = "no-store";
        c.Response.Headers["Content-Security-Policy"] = "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; frame-src https:; connect-src 'self' https://geocoding-api.open-meteo.com https://api.open-meteo.com; frame-ancestors 'none'; base-uri 'none'";
        try { await next(c); }
        catch (Exception e) when (!c.Response.HasStarted)
        {
            c.Response.StatusCode = e is UnauthorizedAccessException ? 403 : 400;
            await c.Response.WriteAsync("Action refusée ou ressource indisponible");
        }
    });
    app.UseDefaultFiles(); app.UseStaticFiles(); app.UseRateLimiter();
    app.MapGet("/live", async (HttpContext c) =>
    {
        if (!c.WebSockets.IsWebSocketRequest) { c.Response.StatusCode = 400; return; }
        using var ws = await c.WebSockets.AcceptWebSocketAsync();
        await engine.Connect(ws, Key(c), Admin(c), c.RequestAborted);
    });

    app.MapGet("/art/{id}", (string id, HttpContext c) =>
    {
        lock (engine.Gate)
        {
            if (!Admin(c) && !engine.Allowed(Key(c))) return Results.StatusCode(403);
            if (controls.Cover is { } art && art.Id == id) return Results.Bytes(art.Bytes, "image/jpeg");
            if (!Guid.TryParseExact(id, "N", out _)) return Results.NotFound();
            var file = Path.Combine(root, id + ".jpg");
            return File.Exists(file) ? Results.File(file, "image/jpeg") : Results.NotFound();
        }
    });
    app.MapPost("/admin/preferences", (PreferenceChanges changes) => { lock (engine.Gate) engine.Configure(changes.Apply(engine.Settings)); });
    app.MapPost("/admin/devices", (string id, bool input) => { lock (engine.Gate) Mixer.Switch(id, input); });
    app.MapPost("/admin/test-sound", () => SoundCheck.Play(engine.Data.Output));
    app.MapPost("/admin/feedback", (int value) => { lock (engine.Gate) engine.Listen.Adjust(value, false); });
    app.MapPost("/admin/icon", async (HttpContext c) =>
    {
        var file = (await c.Request.ReadFormAsync()).Files.Single();
        if (file.Length > 4194304) return Results.BadRequest();
        using var buffer = new MemoryStream(); await file.CopyToAsync(buffer);
        buffer.Position = 0; var ext = KeyArt.Validate(buffer);
        var id = Guid.NewGuid().ToString("N"); await File.WriteAllBytesAsync(Path.Combine(root, id + "." + ext), buffer.ToArray());
        return Results.Ok(new { id });
    });
    app.MapGet("/key-icon/{id}", (string id, HttpContext c) =>
    {
        lock (engine.Gate) if (!Admin(c) && !engine.Allowed(Key(c))) return Results.StatusCode(403);
        if (!Guid.TryParseExact(id, "N", out _)) return Results.NotFound();
        foreach (var ext in new[] { "png", "gif" })
        {
            var path = Path.Combine(root, id + "." + ext);
            if (File.Exists(path)) return Results.File(path, "image/" + ext);
        }
        return Results.NotFound();
    });
    app.MapPost("/admin/background", async (HttpContext c) =>
    {
        var f = (await c.Request.ReadFormAsync()).Files.Single();
        if (f.Length > 8388608) return Results.BadRequest();
        using var input = f.OpenReadStream(); var jpg = Artwork.Scale(input, 1920);
        var id = Guid.NewGuid().ToString("N"); await File.WriteAllBytesAsync(Path.Combine(root, id + ".jpg"), jpg);
        return Results.Ok(new { id });
    });
    app.MapGet("/admin/info", () => new { urls, tls = cert != null, expires = cert?.NotAfter, outputs = Player.Outputs() });


    app.MapPost("/admin/version", () => Updates.Check());
    app.MapPost("/admin/update", async (string version, string digest, HttpContext c) =>
    {
        var path = await Updates.Stage(version, digest);
        c.Response.OnCompleted(() =>
        {
            Process.Start(new ProcessStartInfo(path) { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(path)! });
            app.Lifetime.StopApplication(); return Task.CompletedTask;
        });
        return Results.Ok(new { path });
    });
    app.MapPost("/admin/code", (string url) =>
    {
        if (!urls.Contains(url)) return Results.BadRequest();
        lock (engine.Gate)
        {
            var p = engine.Pair; p.Issue(); var link = url + "/#" + p.Code;
            return Results.Ok(new { link, p.Until, image = "data:image/png;base64," + Convert.ToBase64String(PngByteQRCodeHelper.GetQRCode(link, QRCodeGenerator.ECCLevel.M, 8)) });
        }
    });
    app.MapPost("/pair", (Claim claim, HttpContext c) =>
    {
        lock (engine.Gate)
        {
            var token = engine.Pair.Claim(claim.Code, claim.Name);
            c.Response.Cookies.Append("pichet" + port, token, new CookieOptions { HttpOnly = true, SameSite = SameSiteMode.Strict, Secure = c.Request.IsHttps, MaxAge = TimeSpan.FromDays(365), Path = "/" });
        }
    }).RequireRateLimiting("pair");
    app.MapPost("/admin/decide", (Decision d) => { lock (engine.Gate) engine.Decide(d); });
    app.MapPost("/admin/revoke", (string id) =>
    {
        lock (engine.Gate)
        {
            if (!engine.Data.Devices.Any(x => x.Id == id)) throw new InvalidDataException();
            engine.Save(engine.Data with { Devices = engine.Data.Devices.Where(x => x.Id != id).ToArray() }); player.Stop();
        }
    });
    app.MapPost("/admin/output", (int id) =>
    {
        lock (engine.Gate)
        {
            if (id < -1 || id >= WaveOut.DeviceCount) throw new InvalidDataException();
            player.Stop(); engine.Save(engine.Data with { Output = id });
        }
    });
    app.MapPost("/admin/save", async (HttpContext c) =>
    {
        if (c.Request.ContentLength is null or > 1048576) return Results.BadRequest();
        var d = await c.Request.ReadFromJsonAsync<Deck>(); d!.Validate(); d = d with { Version = 6 };
        lock (engine.Gate)
        {
            if (engine.Data.Deck is { } old)
            {
                var retained = d.Profiles[d.Active].Pages.SelectMany(page => page.Pads).ToHashSet();
                foreach (var b in old.Profiles[old.Active].Pages.SelectMany(page => page.Pads)) if (!retained.Contains(b)) player.Stop(b.Id);
            }
            engine.Save(engine.Data with { Deck = d });
        }
        return Results.Ok();
    });

    app.MapGet("/ping", (HttpContext c) =>
    {
        lock (engine.Gate) return Admin(c) || engine.Allowed(Key(c)) ? Results.NoContent() : Results.StatusCode(403);
    });
    app.MapPost("/admin/notifications", (bool enabled) =>
    {
        lock (engine.Gate)
        {
            if (enabled && !engine.Active.Any(p => p.Kind == "notifications")) throw new InvalidDataException();
            engine.Notices.Set(enabled);
        }
    });
    app.MapPost("/admin/launcher", async (string id, bool clear, HttpContext c) =>
    {
        lock (engine.Gate) if (!engine.Active.Any(p => p.Id == id && p.Kind == "launcher")) throw new InvalidDataException();
        var path = clear ? null : await engine.Apps.Pick();
        c.RequestAborted.ThrowIfCancellationRequested();
        lock (engine.Gate)
        {
            if (!engine.Active.Any(p => p.Id == id && p.Kind == "launcher")) throw new InvalidDataException();
            if (clear || path != null) engine.Apps.Bind(id, path);
        }
    });
    app.MapPost("/admin/monitor", (Routing r) =>
    {
        lock (engine.Gate)
        {
            engine.Listen.Start(r, true);
        }
    });
    app.MapGet("/admin/windows", () => Sharing.List());
    app.MapPost("/admin/window", (ShareRequest request) =>
    {
        lock (engine.Gate)
        {
            if (!engine.Active.Any(p => p.Id == request.Id && p.Kind == "window")) throw new InvalidDataException();
            engine.Share.Set(request);
        }
    });
    app.MapGet("/frame/{id}", (string id, HttpContext c) =>
    {
        lock (engine.Gate)
        {
            if (!Admin(c) && !engine.Allowed(Key(c))) return Results.StatusCode(403);
            return Results.Ok(engine.Share.Get(id));
        }
    });
    app.MapPost("/admin/route", (Routing r) => { lock (engine.Gate) { engine.Route(r); engine.Save(engine.Data with { Settings = engine.Settings with { VirtualMic = r.Destination != "", Source = r.Destination != "" ? r.Mic : engine.Settings.Source, LocalPads = r.Destination != "" ? r.Local : engine.Settings.LocalPads } }); } });
    app.MapGet("/admin/audio/{id}", (string id) =>
    {
        lock (engine.Gate)
        {
            var clip = engine.Data.Clips.Single(c => c.Id == id);
            return Results.File(Path.Combine(root, clip.Id + clip.Ext), "application/octet-stream");
        }
    });
    app.MapPost("/admin/upload", async (HttpContext c) =>
    {
        var f = (await c.Request.ReadFormAsync()).Files.Single();
        string ext = Path.GetExtension(f.FileName).ToLowerInvariant();
        if (ext is not (".wav" or ".mp3" or ".flac" or ".ogg") || f.Length > 32 * 1024 * 1024) return Results.BadRequest();
        var clip = new Clip(Guid.NewGuid().ToString("N"), Path.GetFileNameWithoutExtension(f.FileName), ext);
        var path = Path.Combine(root, clip.Id + ext);
        try
        {
            await using (var stream = File.Create(path)) await f.CopyToAsync(stream);
            using (var check = new AudioFileReader(path)) if (check.Read(new float[4096], 0, 4096) == 0) throw new InvalidDataException();
            lock (engine.Gate) engine.Save(engine.Data with { Clips = [.. engine.Data.Clips, clip] });
            _ = Task.Run(() => player.Warm(clip));
            return Results.Ok(clip);
        }
        catch { File.Delete(path); throw; }
    });
    app.MapPost("/run", (Command cmd, HttpContext c) => engine.Run(cmd, Key(c), Admin(c)));
    await app.StartAsync();
    _ = Task.Run(() => engine.Tick(app.Lifetime.ApplicationStopping));
    if (!service) Tray.Start(local, root, reopen, app.Lifetime.StopApplication);
    await app.WaitForShutdownAsync();
    engine.Listen.Dispose();
}
catch (Exception ex) { File.WriteAllText(Path.Combine(root, "error.log"), ex.ToString()); if (!service) System.Windows.Forms.MessageBox.Show(ex.Message, "Pichet Deck"); Environment.ExitCode = 1; }
static bool Private(IPAddress ip) => ip.GetAddressBytes() is [10, _, _, _] or [192, 168, _, _] or [172, >= 16 and <= 31, _, _];


