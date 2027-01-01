using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using System.Net.WebSockets;
using System.Text.Json;
using System.Text;
using System.Security.Cryptography;

static class ObsChecks
{
    static string Hash(string s) => Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(s)));
    public static async Task Run()
    {
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        await using var mock = builder.Build();
        mock.UseWebSockets();
        var seen = new System.Collections.Concurrent.ConcurrentQueue<string>();
        mock.Map("/", async (HttpContext ctx) =>
        {
            using var ws = (await ctx.WebSockets.AcceptWebSocketAsync("obswebsocket.json"));
            Task Send(object packet) => ws.SendAsync(new ArraySegment<byte>(JsonSerializer.SerializeToUtf8Bytes(packet)), WebSocketMessageType.Text, true, ctx.RequestAborted);
            async Task<JsonElement> Read()
            {
                var bytes = new byte[4096];
                var frame = await ws.ReceiveAsync(bytes.AsMemory(), ctx.RequestAborted);
                return JsonSerializer.Deserialize<JsonElement>(bytes.AsSpan(0, frame.Count)).GetProperty("d");
            }
            await Send(new { op = 0, d = new { authentication = new { salt = "salt", challenge = "challenge" } } });
            var hello = await Read();
            if (hello.GetProperty("authentication").GetString() != Hash(Hash("test" + "salt") + "challenge")) throw new Exception("Auth");
            await Send(new { op = 2, d = new { } });
            try
            {
                if (hello.GetProperty("eventSubscriptions").GetInt32() == 65536)
                    await Send(new { op = 5, d = new { eventType = "InputVolumeMeters", eventData = new { inputs = new[] { new { inputName = "Micro", inputLevelsMul = new[] { new[] { 0.1, 0.25, 0.3 }, new[] { 0.2, 0.5, 0.6 } } } } } } });
                while (true)
                {
                    var req = await Read();
                    var type = req.GetProperty("requestType").GetString()!;
                    if (!type.StartsWith("Get")) seen.Enqueue(type);
                    await Send(new { op = 7, d = new { requestId = req.GetProperty("requestId"), requestStatus = new { result = true }, responseData = new { inputs = new[] { new { inputName = "Micro" } }, inputVolumeDb = -3, inputMuted = false, scenes = new[] { new { sceneName = "Studio" } }, currentProgramSceneName = "Studio", outputActive = true, outputPaused = false } } });
                }
            }
            catch (WebSocketException) { }
        });
        await mock.StartAsync();
        if (Environment.GetEnvironmentVariable("PICHET_OBS_FIXTURE") == "1")
        {
            Console.WriteLine("FIXTURE " + new Uri(mock.Urls.Single()).Port);
            await Task.Delay(TimeSpan.FromMinutes(3));
            return;
        }
        var root = Directory.CreateTempSubdirectory("pd-obs-").FullName;
        var cfg = new ObsLogin(new Uri(mock.Urls.Single()).Port, "test");
        using (var original = new ObsClient()) await original.Configure(cfg, root);
        if (ObsCredentials.Load(root) != cfg) throw new Exception("OBS persistence");
        using var obs = new ObsClient();
        using var stop = new CancellationTokenSource(8000);
        await obs.Configure(ObsCredentials.Load(root)!);
        obs.WantMixer = true;
        var poll = obs.Poll(stop.Token);
        while (obs.State.Scene != "Studio" || obs.Peaks == null || obs.Channels.Length == 0) await Task.Delay(50, stop.Token);
        if (obs.Peaks["Micro"] != -6 || obs.Channels.Single().Db != -3) throw new Exception("Mixer data");
        await obs.Mix(new("pad", "level", -12, "Micro"));
        await obs.Mix(new("pad", "mute", 1, "Micro"));
        if (obs.Channels.Single() != new ObsChannel("Micro", -12, true)) throw new Exception("Mixer commands");
        foreach (var cmd in new[] { new Command("pad", "level", 7, "Micro"), new Command("pad", "mute", 0, "Other"), new Command("pad", "live", Target: "Micro") })
        {
            try { await obs.Mix(cmd); throw new Exception("Unexpected mixer action"); } catch (InvalidDataException) { }
        }
        await obs.Execute(new("pad", "scene", Target: "Studio"));
        await obs.Execute(new("pad", "pause"));
        await obs.Execute(new("pad", "replay"));
        foreach (var cmd in new[] { new Command("pad", "scene", Target: "Other"), new Command("pad", "Exit"), new Command("pad", "end", 1) })
        {
            try { await obs.Execute(cmd); throw new Exception("Unexpected action"); } catch (InvalidDataException) { }
        }
        if (!seen.SequenceEqual(new[] { "SetInputVolume", "SetInputMute", "SetCurrentProgramScene", "PauseRecord", "SaveReplayBuffer" })) throw new Exception("OBS commands");
        await obs.Configure(new(0, ""), root);
        if (ObsCredentials.Load(root) != null) throw new Exception("OBS disconnect");
        Directory.Delete(root);
        stop.Cancel();
        try { await poll; } catch (OperationCanceledException) { }
        await mock.StopAsync();
        Console.WriteLine("PASS OBS mock mixer, stereo peaks, auth, scenes, pause, replay and rejected commands");
    }
}
