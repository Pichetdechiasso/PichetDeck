using System.Drawing.Imaging;
static class KeyArt
{
    public static string Validate(Stream input)
    {
        if (input.Length is < 10 or > 4194304) throw new InvalidDataException();
        using var img = Image.FromStream(input, false, true);
        bool gif = img.RawFormat.Guid == ImageFormat.Gif.Guid;
        if (!gif && img.RawFormat.Guid != ImageFormat.Png.Guid) throw new InvalidDataException();
        int frames = gif ? img.GetFrameCount(FrameDimension.Time) : 1;
        if (img.Width > 2048 || img.Height > 2048 || frames > 300 || (long)frames * img.Width * img.Height > 32000000) throw new InvalidDataException();
        return gif ? "gif" : "png";
    }
}
