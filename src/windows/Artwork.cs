using Windows.Storage.Streams;
using System.Drawing.Imaging;
record Art(string Id, byte[] Bytes);
static class Artwork
{
    public static byte[] Scale(Stream source, int edge)
    {
        using var original = System.Drawing.Image.FromStream(source, false, true);
        if ((long)original.Width * original.Height > 32000000) throw new InvalidDataException();
        double scale = Math.Min(1d, (double)edge / Math.Max(original.Width, original.Height));
        using var picture = new Bitmap(Math.Max(1, (int)(original.Width * scale)), Math.Max(1, (int)(original.Height * scale)));
        using (var g = Graphics.FromImage(picture)) { g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.DrawImage(original, 0, 0, picture.Width, picture.Height); }
        using var output = new MemoryStream(); picture.Save(output, ImageFormat.Jpeg);
        return output.ToArray();
    }
    public static async Task<Art?> Read(IRandomAccessStreamReference? thumb)
    {
        if (thumb == null) return null;
        try
        {
            using var data = await thumb.OpenReadAsync();
            if (data.Size is 0 or > 8388608) return null;
            using var reader = new DataReader(data.GetInputStreamAt(0));
            var bytes = new byte[await reader.LoadAsync((uint)data.Size)];
            reader.ReadBytes(bytes);
            using var stream = new MemoryStream(bytes);
            return new(Guid.NewGuid().ToString("N"), Scale(stream, 480));
        }
        catch { return null; }
    }
}
