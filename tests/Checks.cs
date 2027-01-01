using NAudio.Wave;
using NAudio.Wave.SampleProviders;
using System.Text.Json;
static class Checks
{
    static void Require(bool expected) { if (!expected) throw new Exception("Échec du test"); }
    static void Refused(Action run)
    {
        try { run(); } catch (InvalidDataException) { return; }
        throw new Exception("Accepté par erreur");
    }
    public static async Task Main()
    {
        if (Environment.GetEnvironmentVariable("PICHET_TEST_TRAY") == "1")
        {
            var passed = false;
            var thread = new Thread(() =>
            {
                using var form = new System.Windows.Forms.Form { Opacity = 0, ShowInTaskbar = false, ShowIcon = false };
                var restore = Tray.MinimizeToTray(form);
                form.Show();
                foreach (var state in new[] { System.Windows.Forms.FormWindowState.Normal, System.Windows.Forms.FormWindowState.Maximized })
                {
                    form.WindowState = state;
                    form.WindowState = System.Windows.Forms.FormWindowState.Minimized;
                    System.Windows.Forms.Application.DoEvents();
                    if (form.Visible) return;
                    restore();
                    System.Windows.Forms.Application.DoEvents();
                    if (!form.Visible || form.WindowState != state) return;
                }
                passed = true;
            });
            thread.SetApartmentState(ApartmentState.STA);
            thread.Start();
            thread.Join();
            Require(passed);
            Console.WriteLine("PASS minimize and restore");
            return;
        }
        if (Environment.GetEnvironmentVariable("PICHET_TEST_OBS") == "1") { await ObsChecks.Run(); return; }
        if (Environment.GetEnvironmentVariable("PICHET_LATENCY") == "1") { await LatencyChecks.Run(); return; }
        Require(PichetAudio.Identifies("VB-Audio Virtual Cable", "CABLE Input (VB-Audio Virtual Cable)", false));
        Require(!PichetAudio.Identifies("VB-Audio Virtual Cable", "CABLE In 16ch (VB-Audio Virtual Cable)", false));
        if (Environment.GetEnvironmentVariable("PICHET_TEST_CABLE") == "1") await CableTest.Run();
        // Two independent synthetic inputs, no audio endpoint or microphone used.
        var bus = new MixingSampleProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 2)) { ReadFully = true };
        var a = new BufferedWaveProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 1));
        var b = new BufferedWaveProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 1));
        a.AddSamples(BitConverter.GetBytes(0.25f), 0, 4); b.AddSamples(BitConverter.GetBytes(0.125f), 0, 4);
        bus.AddMixerInput(Bridge.Stereo(a.ToSampleProvider())); bus.AddMixerInput(Bridge.Stereo(b.ToSampleProvider()));
        float[] result = new float[2]; bus.Read(result, 0, 2); Require(result[0] == 0.375f && result[1] == 0.375f);
        using (var listen = new Bridge())
        {
            var monitor = listen.MonitorVoice(a.ToSampleProvider());
            foreach (var (level, toggle, expected) in new[] { (15, false, .15f), (40, false, .4f), (40, true, 0f), (40, true, .4f) })
            {
                listen.Adjust(level, toggle); a.AddSamples(BitConverter.GetBytes(1f), 0, 4); monitor.Read(result, 0, 1);
                Require(Math.Abs(result[0] - expected) < .00001);
                Require(Math.Abs(listen.MonitorPeak - expected) < .00001 && listen.MonitorPeak == 0);
            }
            Refused(() => listen.Adjust(101, false));
        }
        var current = typeof(Updates).Assembly.GetName().Version!;
        var upcoming = $"{current.Major}.{current.Minor}.{current.Build + 1}";
        var next = Updates.Parse(JsonSerializer.SerializeToElement(new { tag_name = "v" + upcoming, body = "Test notes", assets = new[] { new { name = "PichetDeck-" + upcoming + "-Setup.exe", digest = "sha256:" + new string('a', 64), id = 1 } } }));
        Require(next.Available && next.Notes == "Test notes" && next.Asset.EndsWith("-Setup.exe"));
        var render = new Endpoint("r", "PICHET DECK Mix", false, false, true);
        var capture = new Endpoint("c", "PICHET DECK Microphone", true, false, true);
        var physical = new Endpoint("s", "Mic", true, true);
        var route = new Routing("r", "s", false);
        Require(PichetAudio.Resolve([render, capture, physical], route) == render);
        Refused(() => PichetAudio.Resolve([render, physical], route));
        Refused(() => PichetAudio.Resolve([render, capture, physical], route with { Mic = "c" }));
        Refused(() => PichetAudio.Resolve([render, capture, physical], route with { Destination = "s" }));
        Require(!PichetAudio.Identifies("Unrelated", "Mic", true));
        Require(PichetAudio.Identifies("PICHET DECK Audio", "Microphone (PICHET DECK Audio)", true));
        var meter = new Performance(); meter.Read(true); await Task.Delay(1300); var readings = meter.Read(true);
        Require(readings.Ram is >= 0 and <= 100 && readings.Cpu is >= 0 and <= 100);
        Console.WriteLine(readings);
        WindowCheck.Run();
        var folder = Directory.CreateTempSubdirectory().FullName;
        var disk = new Disk(folder);
        using var player = new Player(folder);
        var fake = new Simulated();
        var app = new Engine(disk, player, fake);
        Require(app.Settings.VirtualMic && app.Settings.CheckUpdates && !app.Settings.Configured);
        app.Configure(app.Settings with { Configured = true, VirtualMic = false });
        Require(disk.Load().Settings is { Configured: true, VirtualMic: false });
        var changed = new PreferenceChanges(PadMuted: true, PadReturn: 40).Apply(app.Settings);
        var merged = new PreferenceChanges(Animations: false).Apply(changed);
        Require(merged.Configured && !merged.Animations && merged.PadMuted && merged.PadReturn == 40 && !merged.VirtualMic);
        Refused(() => Updates.Parse(JsonSerializer.SerializeToElement(new { tag_name = "v8.1.0", assets = new[] { new { name = "PichetDeck-8.1.0-Setup.exe", digest = "missing", id = 1 } } })));
        var pair = app.Pair;
        pair.Issue(); pair.Until = DateTime.UtcNow.AddSeconds(-1);
        Refused(() => pair.Claim(pair.Code, "expiré"));
        pair.Issue(); var code = pair.Code; var key = Pairing.Hash(pair.Claim(code, "Test"));
        Refused(() => pair.Claim(code, "copie"));
        var d = new Decision(pair.Pending!.Id, true);
        app.Decide(d); Require(app.Allowed(key));
        var pad = new Pad("a", "player", "Player", "#ffffff", "Disc3", 2, 2);
        Refused(() => new Preferences(PadReturn: 101).Validate());
        using (var voice = new Voice(pad, new RawSourceWaveStream(new MemoryStream(new byte[64]), WaveFormat.CreateIeeeFloatWaveFormat(48000, 2)), "test"))
        {
            voice.Send = new SendTrack(bus, new RawSourceWaveStream(new MemoryStream(new byte[64]), WaveFormat.CreateIeeeFloatWaveFormat(48000, 2)));
            var local = new MixingSampleProvider(bus.WaveFormat);
            voice.Monitor = new SendTrack(local, voice.Reader);
            voice.Gain(100, new Preferences(PadReturn: 25));
            Require(voice.Monitor.Samples.Volume == .2f);
            voice.Monitor.Start();
            Require(local.Read(new float[32], 0, 32) == 16 && voice.Monitor.Finished);
            var replacement = new MixingSampleProvider(bus.WaveFormat);
            voice.Monitor.Start(replacement);
            Require(!voice.Monitor.Finished && replacement.Read(new float[32], 0, 32) == 16);
            Require(voice.Samples.Volume == .2f && voice.Send.Samples.Volume == .8f);
            voice.Gain(100, new Preferences(PadMuted: true));
            Require(voice.Monitor.Samples.Volume == 0 && voice.Samples.Volume == 0 && voice.Send.Samples.Volume == .8f);
            Console.WriteLine("PASS independent monitor and virtual output gains");
        }
        var deck = new Deck(1, 0, 0, [new Profile("Test", [new Sheet("A", [pad])])]);
        deck.Validate();
        Require(MeterBank.Db(0) == -60 && MeterBank.Db(.5f) == -6 && MeterBank.Db(1) == 0);
        Refused(() => (deck with { Style = new DeckStyle(Gap: 0) }).Validate());
        var custom = pad with { Kind = "obsMixer", Unit = "db", Strips = [new("Micro", "Voix", Pinned: true)] };
        var dashboard = new Deck(6, 0, 0, [new Profile("Test", [new Sheet("A", [custom])])], new DeckStyle(Glow: 80));
        var roundTrip = JsonSerializer.Deserialize<Deck>(JsonSerializer.Serialize(dashboard, Disk.Json), Disk.Json)!;
        roundTrip.Validate();
        Require(roundTrip.Style?.Glow == 80 && roundTrip.Current().Pads.Single().Strips!.Single().Pinned);
        roundTrip.Current().Pads[0] = custom with { Strips = [new("Micro"), new("Micro")] };
        Refused(roundTrip.Validate);
        Console.WriteLine("PASS 0.8 peak, style, channel order and validation");
        var wide = new Profile("Wide", [new Sheet("A", [pad with { Cell = 39, Paint = new Paint(Radius: 25, Border: 3, Shadow: 12) }])], 8, 6);
        new Deck(6, 0, 0, [wide]).Validate();
        Refused(() => new Deck(6, 0, 0, [wide with { Columns = 9 }]).Validate());
        Refused(() => new Deck(6, 0, 0, [wide with { Rows = 4 }]).Validate());
        Refused(() => new Paint(Shadow: 33).Validate());
        Refused(() => new Paint(Border: -1).Validate());
        var legacy = JsonSerializer.Deserialize<Profile>("{}", Disk.Json)!;
        Require(legacy.Columns == 5 && legacy.Rows == 4);
        Console.WriteLine("PASS 0.7 grid, style bounds and defaults");
        Require(new Chrono().Apply("start", 100).Apply("pause", 550).Elapsed == 450);
        Refused(() => new Chrono().Apply("bad", 50));
        foreach (var (kind, value) in new[] { ("web", "file:///test"), ("web", "https://127.0.0.1/"), ("launcher", "test.exe"), ("youtube", "invalid"), ("twitch", "a?b") })
        {
            var bad = pad with { Kind = kind, Source = value };
            Refused(() => new Deck(5, 0, 0, [new Profile("Test", [new Sheet("A", [bad])])]).Validate());
        }
        var apps = new Launchers(folder);
        Refused(() => apps.Bind("a", "relative.exe"));
        apps.Bind("a", Environment.ProcessPath!);
        Require(new Launchers(folder).Labels()["a"] == Path.GetFileName(Environment.ProcessPath));
        Refused(() => apps.Launch(new Command("a", Target: "untrusted")));
        apps.Bind("a", null);
        Refused(() => apps.Launch(new Command("a")));
        File.Delete(Path.Combine(folder, "applications.json"));
        foreach (var bad in new[] { pad with { Cell = 5 }, pad with { Cell = 16 }, pad with { Cell = -1 }, pad with { Width = 6 }, pad with { Height = 5 }, pad with { CustomIcon = "../bad" } })
            Refused(() => new Deck(6, 0, 0, [new Profile("Test", [new Sheet("A", [bad])])]).Validate());
        var badMetric = pad with { Kind = "performance", Metrics = ["invalid"] };
        Refused(() => new Deck(4, 0, 0, [new Profile("Test", [new Sheet("A", [badMetric])])]).Validate());
        Refused(() => new Box(50, 0, 60, 35).Validate());
        Refused(() => new Paint(Motion: "invalid").Validate());
        Refused(() => new Paint(Image: "../x").Validate());
        var styled = pad with { Wide = new Box(1, 2, 70, 30), Paint = new Paint("#123456", Motion: "wave") };
        var v2 = new Deck(2, 0, 0, [new Profile("Test", [new Sheet("A", [styled])])]); v2.Validate();
        disk.Save(app.Data with { Deck = v2 }); Require(disk.Load().Deck!.Current().Pads.Single() == styled);
        Refused(() => (deck with { Version = 7 }).Validate());
        app.Save(app.Data with { Deck = deck });
        Require(disk.Load().Deck!.Current().Pads.Single() == pad);
        foreach (var op in new[] { "prev", "play", "next" })
        {
            await app.Run(new Command("a", op), key, false);
            Require(fake.Last == op);
        }
        Refused(() => app.Run(new Command("a", "microphone"), key, false).GetAwaiter().GetResult());
        var mic = pad with { Kind = "mic" };
        app.Save(app.Data with { Deck = new Deck(1, 0, 0, [new Profile("Test", [new Sheet("A", [mic])])]) });
        await app.Run(new Command("a"), key, false);
        fake.Available = false;
        try { await app.Run(new Command("a"), key, false); throw new Exception("Absent"); } catch (InvalidOperationException) { }
        fake.Available = true; await app.Run(new Command("a"), key, false);
        File.Delete(Path.Combine(folder, "deck.json")); Directory.Delete(folder);
        Console.WriteLine("PASS · expiration, paire, schéma, disque, transport, déconnexion micro");
    }
}
class Simulated : IControls
{
    public bool Available = true;
    public string Last = "";
    public Level? Get(bool mic, int? volume = null, bool toggle = false) => Available ? new Level(25, false) : null;
    public Task Media(string cmd) { Last = cmd; return Task.CompletedTask; }
    public Task<Track?> Read() => Task.FromResult<Track?>(null);
}
