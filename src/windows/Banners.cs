using System.Diagnostics;
using System.Windows.Automation;

// Opt-in, transient shell banners only. Never read a browser or an application's document.
sealed class Banners
{
    Task<string[]>? pending;
    public bool Enabled { get; private set; }
    public string[] Items { get; private set; } = [];
    public void Set(bool enabled) { Enabled = enabled; Items = []; pending = null; }
    public void Sample()
    {
        if (!Enabled || pending is { IsCompleted: false }) return;
        if (pending != null) Items = pending.Result.Concat(Items).Distinct().Take(5).ToArray();
        pending = Task.Run(Read);
    }
    internal static string? Text(AutomationElement toast)
    {
        var labels = toast.FindAll(TreeScope.Descendants, new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Text));
        var text = string.Join(" · ", labels.Cast<AutomationElement>().Select(x => x.Current.Name.Trim()).Where(v => v.Length > 0).Distinct().Take(4));
        return text.Length == 0 ? null : text[..Math.Min(text.Length, 300)];
    }
    static string[] Read()
    {
        try
        {
            List<string> found = [];
            var shell = new OrCondition(new PropertyCondition(AutomationElement.ClassNameProperty, "Windows.UI.Core.CoreWindow"),
                new PropertyCondition(AutomationElement.ClassNameProperty, "XamlExplorerHostIslandWindow"),
                new PropertyCondition(AutomationElement.ClassNameProperty, "Windows.UI.Composition.DesktopWindowContentBridge"));
            foreach (AutomationElement window in AutomationElement.RootElement.FindAll(TreeScope.Children, shell))
            {
                using var proc = Process.GetProcessById(window.Current.ProcessId);
                if (proc.ProcessName is not ("ShellExperienceHost" or "ShellHost" or "explorer") || window.Current.IsOffscreen) continue;
                var toast = window.FindFirst(TreeScope.Subtree, new OrCondition(
                    new PropertyCondition(AutomationElement.AutomationIdProperty, "ToastView"),
                    new PropertyCondition(AutomationElement.AutomationIdProperty, "ToastContent"),
                    new PropertyCondition(AutomationElement.ClassNameProperty, "ToastView")));
                if (toast != null && !toast.Current.IsOffscreen && Text(toast) is { } text) found.Add(text);
            }
            return found.ToArray();
        }
        catch { return []; }
    }
}
