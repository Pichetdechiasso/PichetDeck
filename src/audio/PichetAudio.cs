// Windows may localize the endpoint category or add the adapter name in parentheses.
static class PichetAudio
{
    const string Adapter = "PICHET DECK Audio";
    public static bool Identifies(string device, string label, bool input)
    {
        const StringComparison comparison = StringComparison.OrdinalIgnoreCase;
        string endpoint = input ? "PICHET DECK Microphone" : "PICHET DECK Mix";
        return device.Equals(Adapter, comparison) || device.Equals(endpoint, comparison)
            || label.Equals(endpoint, comparison) || label.EndsWith("(" + Adapter + ")", comparison)
            || label.EndsWith("(" + endpoint + ")", comparison);
    }

    public static Endpoint Resolve(Endpoint[] devices, Routing request)
    {
        var outputs = devices.Where(d => d.Pichet && !d.Input).ToArray();
        if (outputs.Length != 1 || outputs[0].Id != request.Destination ||
            devices.Count(d => d.Pichet && d.Input) != 1 ||
            (request.Mic != "" && !devices.Any(d => d.Input && !d.Pichet && d.Id == request.Mic)))
            throw new InvalidDataException("Le couple de périphériques PICHET DECK ou la source est indisponible.");
        return outputs[0];
    }
}
