record Preferences(bool Configured = false, bool CheckUpdates = true, bool VirtualMic = true, bool Animations = true, bool Haptics = true, string Source = "", bool LocalPads = true, bool LargePortrait = false, int PadReturn = 100, bool PadMuted = false)
{
    public void Validate()
    {
        if (PadReturn is < 0 or > 100 || Source == null || Source.Length > 512 || Source.Any(char.IsControl)) throw new InvalidDataException();
    }
}

record PreferenceChanges(bool? Configured = null, bool? CheckUpdates = null, bool? VirtualMic = null, bool? Animations = null, bool? Haptics = null, string? Source = null, bool? LocalPads = null, bool? LargePortrait = null, int? PadReturn = null, bool? PadMuted = null)
{
    public Preferences Apply(Preferences p) => new(Configured ?? p.Configured, CheckUpdates ?? p.CheckUpdates, VirtualMic ?? p.VirtualMic,
        Animations ?? p.Animations, Haptics ?? p.Haptics, Source ?? p.Source, LocalPads ?? p.LocalPads,
        LargePortrait ?? p.LargePortrait, PadReturn ?? p.PadReturn, PadMuted ?? p.PadMuted);
}
