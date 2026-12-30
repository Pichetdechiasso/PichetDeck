using NAudio.CoreAudioApi;
using Windows.Media.Control;
record Level(int Value, bool Muted);
record Track(string Title, string Artist, bool Playing, string? Cover = null);
interface IControls
{
    Level? Get(bool mic, int? volume = null, bool toggle = false);
    Task Media(string cmd);
    Task<Track?> Read();
}
class Controls : IControls
{
    public string? Source;
    public Level? Get(bool mic, int? volume = null, bool toggle = false)
    {
        try
        {
            using var e = new MMDeviceEnumerator();
            using var d = mic && !string.IsNullOrEmpty(Source) ? e.GetDevice(Source) : e.GetDefaultAudioEndpoint(mic ? DataFlow.Capture : DataFlow.Render, Role.Multimedia);
            var a = d.AudioEndpointVolume;
            if (toggle) a.Mute = !a.Mute;
            if (volume != null) a.MasterVolumeLevelScalar = volume.Value / 100f;
            return new((int)Math.Round(a.MasterVolumeLevelScalar * 100), a.Mute);
        }
        catch { return null; }
    }
    GlobalSystemMediaTransportControlsSessionManager? manager;
    async Task<GlobalSystemMediaTransportControlsSession?> Session()
    {
        manager ??= await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
        return manager.GetCurrentSession();
    }
    public async Task Media(string cmd)
    {
        var s = await Session() ?? throw new InvalidOperationException();
        var ok = cmd switch { "prev" => await s.TrySkipPreviousAsync(), "next" => await s.TrySkipNextAsync(), _ => await s.TryTogglePlayPauseAsync() };
        if (!ok) throw new InvalidOperationException();
    }
    public volatile Art? Cover;
    string? identity; DateTime retry;
    public async Task<Track?> Read()
    {
        try
        {
            var s = await Session(); if (s == null) { identity = null; Cover = null; return null; }
            var info = await s.TryGetMediaPropertiesAsync();

            var key = string.Join("\n", s.SourceAppUserModelId, info.Title, info.AlbumTitle, info.Artist);
            if (identity != key || Cover == null && DateTime.UtcNow >= retry)
            {
                identity = key; Cover = null; retry = DateTime.UtcNow.AddSeconds(4);
                try { Cover = await Artwork.Read(info.Thumbnail).WaitAsync(TimeSpan.FromMilliseconds(850)).ConfigureAwait(false); } catch { Cover = null; }
            }
            return new(info.Title, info.Artist, s.GetPlaybackInfo().PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing, Cover?.Id);
        }
        catch { return null; }
    }
}
