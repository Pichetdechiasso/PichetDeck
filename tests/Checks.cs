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
        // Two independent synthetic inputs, no audio endpoint or microphone used.
        var bus = new MixingSampleProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 2)) { ReadFully = true };
        var a = new BufferedWaveProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 1));
        var b = new BufferedWaveProvider(WaveFormat.CreateIeeeFloatWaveFormat(48000, 1));
        a.AddSamples(BitConverter.GetBytes(0.25f), 0, 4); b.AddSamples(BitConverter.GetBytes(0.125f), 0, 4);
        bus.AddMixerInput(Bridge.Stereo(a.ToSampleProvider())); bus.AddMixerInput(Bridge.Stereo(b.ToSampleProvider()));
        float[] result = new float[2]; bus.Read(result, 0, 2); Require(result[0] == 0.375f && result[1] == 0.375f);
        var next = Updates.Parse(JsonSerializer.SerializeToElement(new { tag_name = "v0.4.0", assets = new[] { new { name = "PichetDeck-0.4-win-x64.zip", digest = "sha256:" + new string('a', 64), id = 1 } } }));
        Require(next.Available);
        var folder = Directory.CreateTempSubdirectory().FullName;
        var disk = new Disk(folder);
        using var player = new Player(folder);
        var fake = new Simulated();
        var app = new Engine(disk, player, fake);
        var pair = app.Pair;
        pair.Issue(); pair.Until = DateTime.UtcNow.AddSeconds(-1);
        Refused(() => pair.Claim(pair.Code, "expiré"));
        pair.Issue(); var code = pair.Code; var key = Pairing.Hash(pair.Claim(code, "Test"));
        Refused(() => pair.Claim(code, "copie"));
        var d = new Decision(pair.Pending!.Id, true);
        app.Decide(d); Require(app.Allowed(key));
        var pad = new Pad("a", "player", "Player", "#ffffff", "Disc3", 2, 2);
        var deck = new Deck(1, 0, 0, [new Profile("Test", [new Sheet("A", [pad])])]);
        deck.Validate();
        Refused(() => new Box(50, 0, 60, 35).Validate());
        Refused(() => new Paint(Motion: "invalid").Validate());
        Refused(() => new Paint(Image: "../x").Validate());
        var styled = pad with { Wide = new Box(1, 2, 70, 30), Paint = new Paint("#123456", Motion: "wave") };
        var v2 = new Deck(2, 0, 0, [new Profile("Test", [new Sheet("A", [styled])])]); v2.Validate();
        disk.Save(app.Data with { Deck = v2 }); Require(disk.Load().Deck!.Current().Pads.Single() == styled);
        Refused(() => (deck with { Version = 4 }).Validate());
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
