partial class Engine
{
    public async Task SampleMeters(CancellationToken token)
    {
        using var bank = new MeterBank();
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(33));
        long refresh = 0, heartbeat = 0;
        string? last = null;
        var values = new Dictionary<string, int>();
        while (await timer.WaitForNextTickAsync(token))
        {
            bool apps;
            string? source;
            lock (Gate)
            {
                if (!clients.Any(c => c.Admin || c.Role == "remote" && Allowed(c.Key)) ||
                    !Active.Any(p => p.Kind is "apps" or "obsMixer" or "dial" or "master" or "micLevel" or "mix"))
                {
                    if (refresh != 0) { bank.Dispose(); refresh = 0; last = null; }
                    continue;
                }
                apps = Active.Any(p => p.Kind == "apps");
                source = (controls as Controls)?.Source;
            }
            var now = Environment.TickCount64;
            if (now >= refresh)
            {
                refresh = now + 1200;
                try { bank.Refresh(source, apps); } catch { }
            }
            values.Clear();
            bank.Sample(values);
            if (Obs.Peaks is { } peaks) foreach (var pair in peaks) values["obs/" + pair.Key] = pair.Value;
            lock (Gate)
            {
                var levels = player.Levels();
                values["mix"] = MeterBank.Db(levels.Master);
                if (player.Bridge.Route?.Local == true) values["@pads"] = MeterBank.Db(levels.Return);
                if (Listen.Feedback != null) values["@monitor"] = MeterBank.Db(Listen.MonitorPeak);
                var json = Encode(new { meters = values });
                if (json == last && now < heartbeat) continue;
                last = json;
                heartbeat = now + 1000;
                foreach (var c in clients)
                    if ((c.Admin || c.Role == "remote" && Allowed(c.Key)) && c.Messages.Reader.Count < 3)
                        c.Messages.Writer.TryWrite(json);
            }
        }
    }
}
