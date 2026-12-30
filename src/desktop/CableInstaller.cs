using System.IO.Compression;
using System.Security.Cryptography;
using System.Diagnostics;
static class CableInstaller
{
    public static void Open()
    {
        if (Mixer.Devices().Any(d => d.Name.StartsWith("CABLE Input", StringComparison.OrdinalIgnoreCase))) throw new InvalidOperationException();
        using var zip = File.OpenRead(Path.Combine(AppContext.BaseDirectory, "VBCABLE_Driver_Pack46.zip"));
        if (Convert.ToHexString(SHA256.HashData(zip)) != "BC44E8974191A5A2427D6C979E2DAB08DBB09925F3F435DFA2F0BA3E45B6EB90") throw new InvalidDataException();
        zip.Position = 0; var folder = Directory.CreateTempSubdirectory("PichetDeck-Cable-").FullName;
        ZipFile.ExtractToDirectory(zip, folder);
        Process.Start(new ProcessStartInfo(Path.Combine(folder, "VBCABLE_Setup_x64.exe")) { UseShellExecute = true, Verb = "runas", WorkingDirectory = folder });
    }
}
