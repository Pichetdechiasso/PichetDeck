record Preferences(bool Configured = false, bool CheckUpdates = true, bool VirtualMic = true, bool Animations = true, bool Haptics = true, string Source = "", bool LocalPads = true, bool LargePortrait = false, int PadReturn = 100, bool PadMuted = false)
{
    public void Validate()
    {
        if (PadReturn is < 0 or > 100 || Source == null || Source.Length > 512 || Source.Any(char.IsControl)) throw new InvalidDataException();
    }
}
