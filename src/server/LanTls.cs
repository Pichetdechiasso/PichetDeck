using System.Net;
using System.Security.Cryptography.X509Certificates;

static class LanTls
{
    internal static bool Covers(X509Certificate2 c, IPAddress ip) =>
        c.HasPrivateKey && c.NotBefore <= DateTime.Now && c.NotAfter > DateTime.Now &&
        c.MatchesHostname(ip.ToString(), allowWildcards:false, allowCommonName:false) &&
        c.Extensions.OfType<X509EnhancedKeyUsageExtension>().All(e =>
            e.EnhancedKeyUsages.Cast<System.Security.Cryptography.Oid>().Any(o => o.Value == "1.3.6.1.5.5.7.3.1"));

    internal static X509Certificate2? Load(string? pfx, string? thumbprint)
    {
        if (!string.IsNullOrEmpty(pfx))
            return X509CertificateLoader.LoadPkcs12FromFile(pfx, Environment.GetEnvironmentVariable("PICHET_PASSWORD"));
        if (string.IsNullOrWhiteSpace(thumbprint)) return null;
        using var store = new X509Store(StoreName.My, StoreLocation.CurrentUser);
        store.Open(OpenFlags.ReadOnly | OpenFlags.OpenExistingOnly);
        return store.Certificates.Find(X509FindType.FindByThumbprint, thumbprint.Trim(), false)
            .OfType<X509Certificate2>().FirstOrDefault() ?? throw new InvalidDataException("Certificat HTTPS introuvable.");
    }
}
