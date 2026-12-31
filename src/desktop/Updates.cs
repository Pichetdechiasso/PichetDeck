using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

record ReleaseInfo(string Current, string Latest, bool Available, string Asset, long AssetId, string Digest, string Notes);
static class Updates
{
    const string Repo = "Pichetdechiasso/PichetDeck";
    static readonly string Current = typeof(Updates).Assembly.GetName().Version!.ToString(3);
    static readonly SemaphoreSlim busy = new(1);
    static async Task Fetch(string path, Stream output, bool binary)
    {
        using var timeout = new CancellationTokenSource(binary ? TimeSpan.FromMinutes(5) : TimeSpan.FromSeconds(12));
        var token = Environment.GetEnvironmentVariable("PICHET_GITHUB_TOKEN");
        var accept = binary ? "application/octet-stream" : "application/vnd.github+json";

        using var client = new HttpClient();
        client.DefaultRequestHeaders.UserAgent.ParseAdd("PichetDeck/" + Current);
        if (!string.IsNullOrEmpty(token)) client.DefaultRequestHeaders.Authorization = new("Bearer", token);
        client.DefaultRequestHeaders.Accept.ParseAdd(accept);
        using var response = await client.GetAsync("https://api.github.com/repos/" + Repo + "/" + path, HttpCompletionOption.ResponseHeadersRead, timeout.Token);
        response.EnsureSuccessStatusCode();
        long limit = binary ? 256L * 1024 * 1024 : 2L * 1024 * 1024;
        if (response.Content.Headers.ContentLength > limit) throw new InvalidDataException();
        using var source = await response.Content.ReadAsStreamAsync(timeout.Token);
        byte[] chunk = new byte[81920];
        int n;
        while ((n = await source.ReadAsync(chunk, timeout.Token)) > 0)
        {
            if ((limit -= n) < 0) throw new InvalidDataException();
            await output.WriteAsync(chunk.AsMemory(0, n), timeout.Token);
        }
    }
    public static ReleaseInfo Parse(JsonElement json)
    {
        var tag = json.GetProperty("tag_name").GetString()!;
        if (!Regex.IsMatch(tag, @"\Av\d+\.\d+\.\d+\z")) throw new InvalidDataException();
        var latest = Version.Parse(tag[1..]);
        var notes = json.TryGetProperty("body", out var body) ? body.GetString() ?? "" : "";
        var newer = latest > Version.Parse(Current);
        if (!newer) return new(Current, latest.ToString(), false, "", 0, "", notes);
        var asset = json.GetProperty("assets").EnumerateArray().Single(a => a.GetProperty("name").GetString() == $"PichetDeck-{latest}-Setup.exe");
        var digest = asset.GetProperty("digest").GetString()!;
        if (!Regex.IsMatch(digest, @"\Asha256:[a-f0-9]{64}\z")) throw new InvalidDataException();
        return new(Current, latest.ToString(), latest > Version.Parse(Current), asset.GetProperty("name").GetString()!, asset.GetProperty("id").GetInt64(), digest, notes);
    }
    public static async Task<ReleaseInfo> Check()
    {
        using var buffer = new MemoryStream();
        await Fetch("releases/latest", buffer, false);
        using var json = JsonDocument.Parse(buffer.ToArray()); return Parse(json.RootElement);
    }
    public static async Task<string> Stage(string version, string expected)
    {
        if (!await busy.WaitAsync(0)) throw new InvalidOperationException();
        try
        {
            var release = await Check();
            if (!release.Available || version != release.Latest || expected != release.Digest) throw new InvalidOperationException();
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
            var product = FileVersionInfo.GetVersionInfo(file);
            if (product.FileMajorPart != Version.Parse(version).Major || product.FileMinorPart != Version.Parse(version).Minor || product.FileBuildPart != Version.Parse(version).Build) throw new InvalidDataException();
            return file;
        }
        finally { busy.Release(); }
    }
}
