using System.Buffers.Binary;
using System.Text;

namespace GameReader;

/// <summary>Little-endian cursor over one object, for built-in classes whose type trees are stripped.</summary>
sealed class Cur(byte[] d, long start, long size)
{
    public int P = (int)start;
    readonly int end = (int)(start + size);
    public int Left => end - P;
    public int I32() { var v = BinaryPrimitives.ReadInt32LittleEndian(d.AsSpan(P)); P += 4; return v; }
    public uint U32() { var v = BinaryPrimitives.ReadUInt32LittleEndian(d.AsSpan(P)); P += 4; return v; }
    public long I64() { var v = BinaryPrimitives.ReadInt64LittleEndian(d.AsSpan(P)); P += 8; return v; }
    public float F() { var v = BinaryPrimitives.ReadSingleLittleEndian(d.AsSpan(P)); P += 4; return v; }
    public byte U8() => d[P++];
    public void Skip(int n) => P += n;
    public void Align() => P = (P + 3) & ~3;
    public string Str()
    {
        int n = I32();
        if (n < 0 || n > Left) throw new InvalidDataException($"bad string length {n}");
        var s = Encoding.UTF8.GetString(d, P, n); P += n; Align(); return s;
    }
    public (int File, long Path) Ptr() => (I32(), I64());
    public string Hex(int n) { var s = Convert.ToHexString(d, P, n); P += n; return s; }
    public int Count(int max = 1_000_000) { int n = I32(); if (n < 0 || n > max) throw new InvalidDataException($"bad count {n}"); return n; }
}

/// <summary>Unity Localization string tables: key -> text.</summary>
static class Loc
{
    static Cur Body(SFile s, SObj o, out string name)
    {
        var c = new Cur(s.D, o.Start, o.Size);
        c.Ptr(); c.U8(); c.Align(); c.Ptr();
        name = c.Str();
        return c;
    }

    static void SkipMeta(Cur c) { int n = c.Count(100); c.Skip(n * 8); }

    public static Dictionary<long, string> Keys(Bundle b, string table)
    {
        foreach (var s in b.Serialized())
            foreach (var o in s.Objects)
            {
                if (o.Type.ClassId != 114) continue;
                var c = Body(s, o, out var name);
                if (name != table + " Shared Data") continue;
                c.Str(); c.Str();
                int n = c.Count();
                var d = new Dictionary<long, string>(n);
                for (int i = 0; i < n; i++) { long id = c.I64(); d[id] = c.Str(); SkipMeta(c); }
                return d;
            }
        throw new InvalidDataException("no shared data for " + table);
    }

    public static Dictionary<long, string> Texts(Bundle b, string table)
    {
        foreach (var s in b.Serialized())
            foreach (var o in s.Objects)
            {
                if (o.Type.ClassId != 114) continue;
                var c = Body(s, o, out var name);
                if (!name.StartsWith(table + "_")) continue;
                c.Str(); c.Ptr(); SkipMeta(c);
                int n = c.Count();
                var d = new Dictionary<long, string>(n);
                for (int i = 0; i < n; i++) { long id = c.I64(); d[id] = c.Str(); SkipMeta(c); }
                return d;
            }
        throw new InvalidDataException("no table " + table);
    }
}

sealed record Tex(string Name, int W, int H, int Format, byte[] Data);
sealed record Spr(string Name, float X, float Y, float W, float H, string Key, (int File, long Path) Texture, float TX, float TY, float TW, float TH, float OX, float OY, uint Settings, string Tag);
sealed record Packed(string Key, (int File, long Path) Texture, float X, float Y, float W, float H, float OX, float OY, float Scale, uint Settings);

static class Art
{
    public static Tex Texture(SFile s, SObj o)
    {
        var c = new Cur(s.D, o.Start, o.Size);
        var name = c.Str();
        c.Skip(4);                          // two flags
        int w = c.I32(), h = c.I32();
        c.U32(); c.I32();                   // full size, mips stripped
        int fmt = c.I32(); c.I32();         // format, mip count
        c.Skip(4); c.Str(); c.Skip(4);      // flags, mip limit group, streaming flag
        c.I32(); c.I32(); c.I32();          // priority, image count, dimension
        c.Skip(24); c.I32(); c.I32();       // sampler, lightmap format, colour space
        int blob = c.Count(); c.Skip(blob); c.Align();
        int inline = c.Count(int.MaxValue);
        if (inline > 0) return new Tex(name, w, h, fmt, s.D.AsSpan(c.P, inline).ToArray());
        c.Align();
        long off = c.I64(); int size = c.I32(); var file = c.Str();
        var res = s.Owner.Files.Find(f => file.EndsWith("/" + f.Name) || file == f.Name);
        if (res.Data is null) throw new InvalidDataException($"{name}: data is in {file}");
        return new Tex(name, w, h, fmt, res.Data.AsSpan((int)off, size).ToArray());
    }

    public static Spr Sprite(SFile s, SObj o)
    {
        var c = new Cur(s.D, o.Start, o.Size);
        var name = c.Str();
        float x = c.F(), y = c.F(), w = c.F(), h = c.F();
        c.Skip(8 + 16 + 4 + 8 + 4 + 4);     // offset, border, pixels per unit, pivot, extrude, polygon flag
        var key = c.Hex(16) + ":" + c.I64();
        int tags = c.Count(100); string tag = "";
        for (int i = 0; i < tags; i++) tag = c.Str();
        c.Ptr();                            // atlas
        var tex = c.Ptr(); c.Ptr();
        int sec = c.Count(100);
        for (int i = 0; i < sec; i++) { c.Ptr(); c.Str(); }
        int sub = c.Count(1000); c.Skip(sub * 48);
        int ib = c.Count(); c.Skip(ib); c.Align();
        c.U32(); int ch = c.Count(64); c.Skip(ch * 4);
        int vb = c.Count(); c.Skip(vb); c.Align();
        int bind = c.Count(1000); c.Skip(bind * 64);
        float tx = c.F(), ty = c.F(), tw = c.F(), th = c.F(), ox = c.F(), oy = c.F();
        c.Skip(8);
        return new Spr(name, x, y, w, h, key, tex, tx, ty, tw, th, ox, oy, c.U32(), tag);
    }

    public static List<Packed> Atlas(SFile s, SObj o)
    {
        var c = new Cur(s.D, o.Start, o.Size);
        c.Str();
        int n = c.Count(); c.Skip(n * 12);
        int m = c.Count(); for (int i = 0; i < m; i++) c.Str();
        int k = c.Count();
        var r = new List<Packed>(k);
        for (int i = 0; i < k; i++)
        {
            var key = c.Hex(16) + ":" + c.I64();
            var tex = c.Ptr(); c.Ptr();
            float x = c.F(), y = c.F(), w = c.F(), h = c.F(), ox = c.F(), oy = c.F();
            c.Skip(8 + 16);
            float scale = c.F(); uint set = c.U32();
            int sec = c.Count(100);
            for (int j = 0; j < sec; j++) { c.Ptr(); c.Str(); }
            r.Add(new Packed(key, tex, x, y, w, h, ox, oy, scale, set));
        }
        return r;
    }
}
