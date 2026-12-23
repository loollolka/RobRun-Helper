using System.Text.Json;

namespace RobRunHelper;

/// <summary>The only files the program writes: its own folder in %LOCALAPPDATA%.</summary>
static class Store
{
    public static string Folder { get; set; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RobRun-Helper");
    static string StateFile => Path.Combine(Folder, "state.json");
    static string WindowFile => Path.Combine(Folder, "window.json");

    /// <summary>The saved state, or null. A broken file is put aside instead of being overwritten.</summary>
    public static string? ReadState()
    {
        if (!File.Exists(StateFile)) return null;
        try
        {
            var json = File.ReadAllText(StateFile);
            using var _ = JsonDocument.Parse(json);
            return json;
        }
        catch (JsonException e)
        {
            Log(e);
            File.Move(StateFile, Path.Combine(Folder, $"state-broken-{DateTime.Now:yyyyMMdd-HHmmss}.json"), true);
            return null;
        }
    }

    public static void SaveState(string json) => Write(StateFile, json);

    /// <summary>Writes next to the old file and swaps them, so a power cut never leaves half a file.</summary>
    static void Write(string file, string text)
    {
        try
        {
            Directory.CreateDirectory(Folder);
            var temp = file + ".new";
            File.WriteAllText(temp, text);
            File.Move(temp, file, true);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { Log(e); }
    }

    /// <summary>What the interface calls 100 %: this part of the size that would fill the window.</summary>
    public const double Normal = .8;

    /// <summary>Where the window was, and how much bigger than usual its owner likes the interface.
    /// Size is the same thing in files of the first version, where 100 % was the full size.</summary>
    public record Place(double Left, double Top, double Width, double Height, bool Max, double Size = Normal, double? Zoom = null);

    public static Place? ReadPlace()
    {
        try { return File.Exists(WindowFile) ? JsonSerializer.Deserialize<Place>(File.ReadAllText(WindowFile)) : null; }
        catch (Exception e) when (e is IOException or JsonException or UnauthorizedAccessException) { return null; }
    }

    public static void SavePlace(Place place) => Write(WindowFile, JsonSerializer.Serialize(place));

    public static void Log(Exception e)
    {
        try
        {
            Directory.CreateDirectory(Folder);
            var file = Path.Combine(Folder, "errors.log");
            if (File.Exists(file) && new FileInfo(file).Length > 200_000) File.Delete(file);
            File.AppendAllText(file, $"{DateTime.Now:yyyy-MM-dd HH:mm:ss} {e}\n\n");
        }
        catch (Exception x) when (x is IOException or UnauthorizedAccessException) { /* nowhere to write */ }
    }
}
