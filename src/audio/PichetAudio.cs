// Windows may localize the endpoint category or add the adapter name in parentheses.
static class PichetAudio
{
    const string Adapter = "PICHET DECK Audio";
    public static bool Identifies(string device, string label, bool input)
    {
        const StringComparison comparison = StringComparison.OrdinalIgnoreCase;
        // Pack 46 also exposes CABLE In 16ch. Only route to the stereo endpoint.
        string cable = input ? "CABLE Output" : "CABLE Input";
        if (label.Equals(cable + " (VB-Audio Virtual Cable)", comparison) ||
            (device.Equals("VB-Audio Virtual Cable", comparison) && label.Equals(cable, comparison))) return true;
        string endpoint = input ? "PICHET DECK Microphone" : "PICHET DECK Mix";
        return device.Equals(Adapter, comparison) || device.Equals(endpoint, comparison)
            || label.Equals(endpoint, comparison) || label.EndsWith("(" + Adapter + ")", comparison)
            || label.EndsWith("(" + endpoint + ")", comparison);
    }

    static bool IsCable(Endpoint d) => d.Name.StartsWith("CABLE ", StringComparison.OrdinalIgnoreCase);
    public static Endpoint Resolve(Endpoint[] devices, Routing request)
    {
        var outputs = devices.Where(d => d.Pichet && !d.Input).ToArray();
        if (outputs.Length != 1 || outputs[0].Id != request.Destination ||
            devices.Count(d => d.Pichet && d.Input) != 1 ||
            IsCable(outputs[0]) != IsCable(devices.Single(d => d.Pichet && d.Input)) ||
            (request.Mic != "" && !devices.Any(d => d.Input && !d.Pichet && d.Id == request.Mic)))
            throw new InvalidDataException("Le couple de périphériques virtuels ou la source est indisponible.");
        return outputs[0];
    }
}
