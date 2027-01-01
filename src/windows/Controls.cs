using NAudio.CoreAudioApi;
using Windows.Media.Control;
record Level(int Value, bool Muted);
record Track(string Title, string Artist, bool Playing, string? Cover = null, double Position = 0, double Duration = 0, bool Seekable = false);
interface IControls
{
    Level? Get(bool mic, int? volume = null, bool toggle = false);
    Task Media(string cmd);
    Task Seek(int basisPoints) => throw new InvalidOperationException();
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
    public async Task Seek(int basisPoints)
    {
        var s = await Session() ?? throw new InvalidOperationException();
        var t = s.GetTimelineProperties();
        if (basisPoints is < 0 or > 10000 || !s.GetPlaybackInfo().Controls.IsPlaybackPositionEnabled || t.EndTime <= t.StartTime ||
            !await s.TryChangePlaybackPositionAsync(t.StartTime.Ticks + (long)((t.EndTime - t.StartTime).Ticks * (basisPoints / 10000d)))) throw new InvalidOperationException();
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
            var playback = s.GetPlaybackInfo();
            bool playing = playback.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
            var track = new Track(info.Title, info.Artist, playing, Cover?.Id);
            try
            {
                var t = s.GetTimelineProperties();
                var duration = (t.EndTime - t.StartTime).TotalSeconds;
                var position = (t.Position - t.StartTime).TotalSeconds;
                if (playing && t.LastUpdatedTime.Year > 2000) position += Math.Max(0, (DateTimeOffset.UtcNow - t.LastUpdatedTime).TotalSeconds) * (playback.PlaybackRate ?? 1);
                if (duration > 0) return track with { Position = Math.Round(Math.Clamp(position, 0, duration), 1), Duration = duration, Seekable = playback.Controls.IsPlaybackPositionEnabled };
            }
            catch { }
            return track;
        }
        catch { return null; }
    }
}
