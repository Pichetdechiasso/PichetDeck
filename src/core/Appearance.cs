using System.Text.RegularExpressions;
record Box(double X, double Y, double W, double H)
{
    public void Validate()
    {
        if (X < 0 || Y < 0 || Y > 24000 || W < 10 || H < 10 || W > 100 || H > 100 || X + W > 100.001) throw new InvalidDataException();
    }
}
record Paint(string Background = "", string Image = "", string Ink = "", string Motion = "press", int Speed = 220, int Shade = 45, int WidgetOpacity = 100, int Radius = 13, int Border = 1, int Shadow = 8)
{
    public static bool IsVideo(string id) => Regex.IsMatch(id, @"\A[a-f0-9]{32}\.(mp4|webm)\z");
    public void Validate(bool page = false)
    {
        if (!Regex.IsMatch(Background, @"\A(#[0-9a-fA-F]{6})?\z") || !Regex.IsMatch(Ink, @"\A(#[0-9a-fA-F]{6})?\z") ||
        (Image != "" && Image != "aurora" && !Guid.TryParseExact(Image, "N", out _) && !(page && IsVideo(Image))) || Motion is not ("none" or "press" or "pulse" or "glow" or "bounce" or "wave") || Speed is < 80 or > 1500 || Radius is < 0 or > 36 || Border is < 0 or > 6 || Shadow is < 0 or > 32 || WidgetOpacity is < 0 or > 100 || Shade is < 0 or > 100) throw new InvalidDataException();
    }
}
