using System.Collections.Concurrent;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace GameReader;

/// <summary>
/// Reads ROB RUN's asset bundles from disk. Read-only, meant to be run while the game is closed.
///   info  bundle...                          header, type trees, object counts
///   list  bundle|folder classIds nameRegex   objects by name (classIds: 114,213 or *)
///   dump  bundle|folder nameRegex outFolder  matching MonoBehaviours / TextAssets as JSON
/// </summary>
static class Program
{
    static readonly JsonSerializerOptions Json = new()
    {
        WriteIndented = true,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        NumberHandling = JsonNumberHandling.AllowNamedFloatingPointLiterals,
        Converters = { new BytesConverter() },
    };

    static int Main(string[] a)
    {
        Console.OutputEncoding = Encoding.UTF8;
        if (a.Length < 2) { Console.WriteLine("info | list | dump"); return 1; }
        switch (a[0])
        {
            case "info": foreach (var f in a.Skip(1)) Info(f); return 0;
            case "list": ListObjects(a[1], a[2], a.Length > 3 ? a[3] : "."); return 0;
            case "dump": Dump(a[1], a[2], a[3]); return 0;
            case "hex": Hex(a[1], int.Parse(a[2]), a[3], a.Length > 4 ? int.Parse(a[4]) : 400); return 0;
            case "find": Find(a[1], a.Skip(2).ToArray()); return 0;
            case "loc": Texts(a[1], a[2], a[3], a[4], a[5]); return 0;
            case "sprites": Sprites(a[1], a[2], a.Skip(3).ToArray()); return 0;
            default: Console.WriteLine("unknown command"); return 1;
        }
    }

    static IEnumerable<string> Paths(string p) => Directory.Exists(p) ? Directory.EnumerateFiles(p, "*.bundle") : [p];

    static void Info(string path)
    {
        var b = Bundle.Load(path);
        Console.WriteLine($"{Path.GetFileName(path)}: Unity {b.Revision}, {b.Files.Count} files");
        foreach (var (n, d) in b.Files) Console.WriteLine($"  {n}  {d.Length / 1048576.0:F1} MB");
        foreach (var s in b.Serialized())
        {
            Console.WriteLine($"  serialized v{s.Version}, type trees: {s.HasTrees}, objects: {s.Objects.Count}, ref types: {s.RefTypes.Count}");
            foreach (var g in s.Objects.GroupBy(o => o.Type.ClassId).OrderByDescending(g => g.Count()).Take(14))
                Console.WriteLine($"    class {g.Key,4}: {g.Count()}");
            Console.WriteLine("    externals: " + string.Join(", ", s.Externals.Take(6)));
        }
    }

    static void ListObjects(string path, string classes, string regex)
    {
        var rx = new Regex(regex, RegexOptions.IgnoreCase);
        var ids = classes == "*" ? null : classes.Split(',').Select(int.Parse).ToHashSet();
        var lines = new ConcurrentBag<string>();
        Parallel.ForEach(Paths(path), new ParallelOptions { MaxDegreeOfParallelism = 4 }, f =>
        {
            try
            {
                foreach (var s in Bundle.Load(f).Serialized())
                    foreach (var o in s.Objects)
                    {
                        if (ids is not null && !ids.Contains(o.Type.ClassId)) continue;
                        string name;
                        try { name = s.Read(o).GetValueOrDefault("m_Name") as string ?? ""; }
                        catch (Exception e) { name = "!" + e.Message; }
                        if (rx.IsMatch(name)) lines.Add($"{o.Type.ClassId}\t{name}\t{o.Size}\t{o.PathId}\t{Path.GetFileName(f)}");
                    }
            }
            catch (Exception e) { lines.Add($"ERR\t{Path.GetFileName(f)}\t{e.Message}"); }
        });
        foreach (var l in lines.Order()) Console.WriteLine(l);
    }

    /// <summary>Raw bytes of matching objects, for working out layouts.</summary>
    static void Hex(string path, int cls, string regex, int max)
    {
        var rx = new Regex(regex, RegexOptions.IgnoreCase);
        foreach (var f in Paths(path))
            foreach (var s in Bundle.Load(f).Serialized())
                foreach (var o in s.Objects)
                {
                    if (o.Type.ClassId != cls) continue;
                    var name = s.Read(o).GetValueOrDefault("m_Name") as string ?? "";
                    if (!rx.IsMatch(name)) continue;
                    Console.WriteLine($"## {name}  class {cls}  {o.Size} bytes  path {o.PathId}  {Path.GetFileName(f)}");
                    var d = s.D.AsSpan((int)o.Start, (int)Math.Min(o.Size, max));
                    for (int i = 0; i < d.Length; i += 16)
                    {
                        var row = d.Slice(i, Math.Min(16, d.Length - i));
                        var sb = new StringBuilder($"{i,6}  ");
                        foreach (var c in row) sb.Append($"{c:x2} ");
                        sb.Append(' ', (16 - row.Length) * 3 + 1);
                        foreach (var c in row) sb.Append(c is >= 32 and < 127 ? (char)c : '.');
                        Console.WriteLine(sb);
                    }
                }
    }

    /// <summary>Which objects contain a UTF-8 or UTF-16 text.</summary>
    static void Find(string path, string[] words)
    {
        var lines = new ConcurrentBag<string>();
        Parallel.ForEach(Paths(path), new ParallelOptions { MaxDegreeOfParallelism = 4 }, f =>
        {
            try
            {
                foreach (var s in Bundle.Load(f).Serialized())
                    foreach (var w in words)
                        foreach (var (enc, pat) in new[] { ("utf8", Encoding.UTF8.GetBytes(w)), ("utf16", Encoding.Unicode.GetBytes(w)) })
                        {
                            int from = 0, hits = 0;
                            while (hits < 6)
                            {
                                int at = s.D.AsSpan(from).IndexOf(pat);
                                if (at < 0) break;
                                at += from; from = at + pat.Length; hits++;
                                var o = s.Objects.Find(x => at >= x.Start && at < x.Start + x.Size);
                                var nm = o is null ? "?" : s.Read(o).GetValueOrDefault("m_Name") as string ?? "";
                                lines.Add($"{w}\t{enc}\t{Path.GetFileName(f)}\tclass {o?.Type.ClassId}\t{nm}\t{o?.Size}\t{o?.PathId}");
                            }
                        }
            }
            catch (Exception e) { lines.Add($"ERR\t{Path.GetFileName(f)}\t{e.Message}"); }
        });
        foreach (var l in lines.Order()) Console.WriteLine(l);
    }

    /// <summary>loc table shared ru en out: official item and UI names by key.</summary>
    static void Texts(string table, string shared, string ru, string en, string dst)
    {
        var keys = Loc.Keys(Bundle.Load(shared), table);
        var r = Loc.Texts(Bundle.Load(ru), table);
        var e = Loc.Texts(Bundle.Load(en), table);
        var o = keys.OrderBy(k => k.Value, StringComparer.Ordinal)
            .ToDictionary(k => k.Value, k => new[] { r.GetValueOrDefault(k.Key, ""), e.GetValueOrDefault(k.Key, "") });
        File.WriteAllText(dst, JsonSerializer.Serialize(o, Json));
        Console.WriteLine($"{o.Count} keys, ru {r.Count}, en {e.Count} -> {dst}");
    }

    /// <summary>sprites atlasBundle outFolder spriteFile...: raw atlas pages plus where each sprite sits.</summary>
    static void Sprites(string atlas, string dir, string[] sources)
    {
        Directory.CreateDirectory(dir);
        var sprites = new Dictionary<string, Spr>();
        int bad = 0;
        foreach (var src in sources)
            foreach (var s in Bundle.Load(src).Serialized())
                foreach (var o in s.Objects)
                {
                    if (o.Type.ClassId != 213) continue;
                    try { var sp = Art.Sprite(s, o); sprites.TryAdd(sp.Key, sp); }
                    catch (Exception e) { if (bad++ < 5) Console.WriteLine("sprite: " + e.Message); }
                }
        Console.WriteLine($"{sprites.Count} sprites read, {bad} failed");
        foreach (var s in Bundle.Load(atlas).Serialized())
        {
            var pages = new Dictionary<long, string>();
            foreach (var o in s.Objects.Where(o => o.Type.ClassId == 28))
            {
                var t = Art.Texture(s, o);
                var file = $"page{pages.Count}_{t.W}x{t.H}_f{t.Format}.bin";
                File.WriteAllBytes(Path.Combine(dir, file), t.Data);
                pages[o.PathId] = file;
                Console.WriteLine($"{t.Name}: {t.W}x{t.H} format {t.Format}, {t.Data.Length} bytes -> {file}");
            }
            foreach (var o in s.Objects.Where(o => o.Type.ClassId == 687078895))
            {
                var list = Art.Atlas(s, o);
                var rows = list.Select(p => new
                {
                    name = sprites.TryGetValue(p.Key, out var sp) ? sp.Name : "?",
                    page = pages.GetValueOrDefault(p.Texture.Path, "?"),
                    p.X, p.Y, p.W, p.H, p.OX, p.OY, p.Scale, p.Settings,
                    fw = sprites.GetValueOrDefault(p.Key)?.W, fh = sprites.GetValueOrDefault(p.Key)?.H,
                }).ToList();
                Console.WriteLine($"{rows.Count} packed, {rows.Count(r => r.name == "?")} without a name");
                File.WriteAllText(Path.Combine(dir, "atlas.json"), JsonSerializer.Serialize(rows, Json));
            }
        }
    }

    static void Dump(string path, string regex, string dir)
    {
        var rx = new Regex(regex, RegexOptions.IgnoreCase);
        Directory.CreateDirectory(dir);
        int n = 0;
        Parallel.ForEach(Paths(path), new ParallelOptions { MaxDegreeOfParallelism = 4 }, f =>
        {
            try
            {
                foreach (var s in Bundle.Load(f).Serialized())
                    foreach (var o in s.Objects)
                    {
                        if (o.Type.ClassId is not (114 or 49)) continue;
                        Dictionary<string, object?> v;
                        try { v = s.Read(o); } catch { continue; }
                        var name = v.GetValueOrDefault("m_Name") as string ?? "";
                        if (!rx.IsMatch(name)) continue;
                        var safe = Regex.Replace(name, @"[^\w\-. ]", "_");
                        File.WriteAllText(Path.Combine(dir, $"{safe}.{o.PathId}.json"), JsonSerializer.Serialize(v, Json));
                        Interlocked.Increment(ref n);
                    }
            }
            catch (Exception e) { Console.WriteLine($"ERR {Path.GetFileName(f)}: {e.Message}"); }
        });
        Console.WriteLine($"{n} objects -> {dir}");
    }
}

sealed class BytesConverter : JsonConverter<byte[]>
{
    public override byte[] Read(ref Utf8JsonReader r, Type t, JsonSerializerOptions o) => throw new NotSupportedException();
    public override void Write(Utf8JsonWriter w, byte[] v, JsonSerializerOptions o)
    {
        var s = Encoding.UTF8.GetString(v);
        w.WriteStringValue(v.Length < 200_000 && !s.Contains('\uFFFD') && !s.Any(c => c < 9) ? s : $"<{v.Length} bytes>");
    }
}
