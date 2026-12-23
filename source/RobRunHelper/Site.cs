using System.Reflection;

namespace RobRunHelper;

/// <summary>The interface files packed into the exe, served to the window as a small local site.</summary>
static class Site
{
    public const string Origin = "https://robrun.example/";

    static readonly Assembly Me = Assembly.GetExecutingAssembly();
    static readonly Dictionary<string, string> Files = Me.GetManifestResourceNames()
        .Where(n => n.StartsWith("web/", StringComparison.Ordinal))
        .ToDictionary(n => n[4..].Replace('\\', '/'), n => n, StringComparer.OrdinalIgnoreCase);

    /// <summary>File of an address, or null when there is no such file.</summary>
    public static (Stream Body, string Type)? Open(string address)
    {
        var path = Uri.UnescapeDataString(new Uri(address).AbsolutePath).TrimStart('/');
        if (path.Length == 0) path = "index.html";
        if (!Files.TryGetValue(path, out var name) || Me.GetManifestResourceStream(name) is not { } body) return null;
        return (body, Path.GetExtension(path).ToLowerInvariant() switch
        {
            ".html" => "text/html; charset=utf-8",
            ".css" => "text/css; charset=utf-8",
            ".js" => "text/javascript; charset=utf-8",
            ".webp" => "image/webp",
            ".ttf" => "font/ttf",
            _ => "application/octet-stream",
        });
    }

    public static Stream Icon => Me.GetManifestResourceStream("app.ico")!;
}
