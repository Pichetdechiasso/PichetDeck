record Chrono(long Elapsed = 0, long? Started = null)
{
    public Chrono Apply(string op, long now) => op switch
    {
        "start" => Started == null ? this with { Started = now } : this,
        "pause" => Started is long t ? new(Elapsed + Math.Max(0, now - t)) : this,
        "reset" => new(),
        _ => throw new InvalidDataException()
    };
}
