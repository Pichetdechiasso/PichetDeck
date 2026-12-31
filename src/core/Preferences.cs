record Preferences(bool Configured = false, bool CheckUpdates = true, bool VirtualMic = true, bool Animations = true, bool Haptics = true, string Source = "", bool LocalPads = true, bool LargePortrait = false)
{
    public void Validate()
    {
        if (Source == null || Source.Length > 512 || Source.Any(char.IsControl)) throw new InvalidDataException();
    }
}
