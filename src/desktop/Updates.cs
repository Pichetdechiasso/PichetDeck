using System.Diagnostics;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

record ReleaseInfo(string Current, string Latest, bool Available, string Asset, long AssetId, string Digest);
static class Updates
{
    const string Repo = "Pichetdechiasso/PichetDeck";
    static readonly string Current = typeof(Updates).Assembly.GetName().Version!.ToString(3);
    static readonly SemaphoreSlim busy = new(1);
    static async Task Fetch(string path, Stream output, bool binary)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(3));
        var token = Environment.GetEnvironmentVariable("PICHET_GITHUB_TOKEN");
        var accept = binary ? "application/octet-stream" : "application/vnd.github+json";
        if (!string.IsNullOrEmpty(token))
        {
            using var client = new HttpClient();
            client.DefaultRequestHeaders.UserAgent.ParseAdd("PichetDeck/" + Current);
            client.DefaultRequestHeaders.Authorization = new("Bearer", token);
            client.DefaultRequestHeaders.Accept.ParseAdd(accept);
            using var response = await client.GetAsync("https://api.github.com/repos/" + Repo + "/" + path, HttpCompletionOption.ResponseHeadersRead, timeout.Token);
            response.EnsureSuccessStatusCode(); await response.Content.CopyToAsync(output, timeout.Token);
            return;
        }
        // Optional authenticated CLI fallback. No token is requested from the CLI.
        var exe = new[]{
 Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"GitHub CLI","gh.exe"),
 Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","GitHubCLI","bin","gh.exe"),
 Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),".pichet-gh","bin","gh.exe")}.First(File.Exists);
        var start = new ProcessStartInfo(exe) { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
        start.Environment["GH_PROMPT_DISABLED"] = "1";
        foreach (var a in new[] { "api", "--hostname", "github.com", "-H", "Accept: " + accept, "repos/" + Repo + "/" + path }) start.ArgumentList.Add(a);
        using var process = Process.Start(start)!;
        var errors = process.StandardError.ReadToEndAsync();
        try { await process.StandardOutput.BaseStream.CopyToAsync(output, timeout.Token); await process.WaitForExitAsync(timeout.Token); await errors; }
        finally { if (!process.HasExited) process.Kill(); }
        if (process.ExitCode != 0) throw new InvalidOperationException();
    }
    public static ReleaseInfo Parse(JsonElement json)
    {
        var tag = json.GetProperty("tag_name").GetString()!;
        if (!Regex.IsMatch(tag, @"\Av\d+\.\d+\.\d+\z")) throw new InvalidDataException();
        var latest = Version.Parse(tag[1..]);
        var asset = json.GetProperty("assets").EnumerateArray().Single(a =>
        {
            var n = a.GetProperty("name").GetString();
            return n == $"PichetDeck-{latest}-win-x64.zip" || n == $"PichetDeck-{latest.ToString(2)}-win-x64.zip";
        });
        var digest = asset.GetProperty("digest").GetString()!;
        if (!Regex.IsMatch(digest, @"\Asha256:[a-f0-9]{64}\z")) throw new InvalidDataException();
        return new(Current, latest.ToString(), latest > Version.Parse(Current), asset.GetProperty("name").GetString()!, asset.GetProperty("id").GetInt64(), digest);
    }
    public static async Task<ReleaseInfo> Check()
    {
        using var buffer = new MemoryStream();
        await Fetch("releases/latest", buffer, false);
        using var json = JsonDocument.Parse(buffer.ToArray()); return Parse(json.RootElement);
    }
    public static async Task<string> Stage(string version)
    {
        if (!await busy.WaitAsync(0)) throw new InvalidOperationException();
        try
        {
            var release = await Check();
            if (!release.Available || version != release.Latest) throw new InvalidOperationException();
            var folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PichetDeck", "versions", version + "-" + Guid.NewGuid().ToString("N")[..8]);
            Directory.CreateDirectory(folder);
            var file = Path.Combine(folder, release.Asset);
            using (var stream = File.Create(file))
            {
                await Fetch("releases/assets/" + release.AssetId, stream, true);
                stream.Position = 0;
                var digest = "sha256:" + Convert.ToHexString(await SHA256.HashDataAsync(stream)).ToLowerInvariant();
                if (digest != release.Digest) throw new InvalidDataException();
            }
            ZipFile.ExtractToDirectory(file, folder);
            var path = Path.Combine(folder, "release", "PichetDeck.exe");
            if (!File.Exists(path) || FileVersionInfo.GetVersionInfo(path).ProductVersion?.Split('+')[0] != version) throw new InvalidDataException();
            return path;
        }
        finally { busy.Release(); }
    }
}
