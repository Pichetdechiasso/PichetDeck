using System.Security.Cryptography;
using System.Text.Json;

static class ObsCredentials
{
    static string FileName(string root) => Path.Combine(root, "obs.dpapi");

    public static void Save(string root, ObsLogin login)
    {
        var path = FileName(root);
        if (login.Port == 0) { File.Delete(path); return; }
        var bytes = JsonSerializer.SerializeToUtf8Bytes(login);
        try
        {
            var encrypted = ProtectedData.Protect(bytes, null, DataProtectionScope.CurrentUser);
            File.WriteAllBytes(path + ".tmp", encrypted);
            File.Move(path + ".tmp", path, true);
        }
        finally { CryptographicOperations.ZeroMemory(bytes); }
    }

    public static ObsLogin? Load(string root)
    {
        var path = FileName(root);
        if (!File.Exists(path)) return null;
        try
        {
            var bytes = ProtectedData.Unprotect(File.ReadAllBytes(path), null, DataProtectionScope.CurrentUser);
            try
            {
                var login = JsonSerializer.Deserialize<ObsLogin>(bytes);
                return login is { Port: > 0 and <= 65535, Password.Length: <= 512 } ? login : null;
            }
            finally { CryptographicOperations.ZeroMemory(bytes); }
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or CryptographicException or JsonException)
        {
            Console.Error.WriteLine("Identifiants OBS illisibles. Reconnectez OBS dans les paramètres.");
            return null;
        }
    }
}
