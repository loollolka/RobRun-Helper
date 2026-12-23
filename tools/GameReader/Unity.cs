using System.Buffers.Binary;
using System.Text;
using K4os.Compression.LZ4;

namespace GameReader;

/// <summary>Opens a Unity asset bundle for reading. Nothing here ever writes to the game folder.</summary>
sealed class Bundle
{
    public string Path = "", Revision = "";
    public List<(string Name, byte[] Data)> Files = [];

    public static Bundle Load(string path)
    {
        byte[] b;
        using (var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
        {
            b = new byte[fs.Length];
            fs.ReadExactly(b);
        }
        if (b.Length < 8 || !b.AsSpan(0, 7).SequenceEqual("UnityFS"u8))
        {
            var plain = new Bundle { Path = path, Revision = "-" };
            plain.Files.Add((System.IO.Path.GetFileName(path), b));
            return plain;
        }
        int p = 0;
        string Str() { int s = p; while (b[p] != 0) p++; var r = Encoding.UTF8.GetString(b, s, p - s); p++; return r; }
        uint U32() { var v = BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(p)); p += 4; return v; }
        long I64() { var v = BinaryPrimitives.ReadInt64BigEndian(b.AsSpan(p)); p += 8; return v; }

        if (Str() != "UnityFS") throw new InvalidDataException("not a UnityFS bundle");
        uint ver = U32();
        Str();
        var res = new Bundle { Path = path, Revision = Str() };
        I64();
        int packed = (int)U32(), unpacked = (int)U32();
        uint flags = U32();
        if (ver >= 7) p = (p + 15) & ~15;

        byte[] info;
        int start;
        if ((flags & 0x80) != 0) { info = Unpack(b.AsSpan(b.Length - packed, packed), unpacked, flags & 0x3f); start = p; }
        else { info = Unpack(b.AsSpan(p, packed), unpacked, flags & 0x3f); start = p + packed; }
        if ((flags & 0x200) != 0) start = (start + 15) & ~15;

        int q = 16;
        int I() { var v = BinaryPrimitives.ReadInt32BigEndian(info.AsSpan(q)); q += 4; return v; }
        long L() { var v = BinaryPrimitives.ReadInt64BigEndian(info.AsSpan(q)); q += 8; return v; }
        int n = I();
        var blocks = new (long Src, int CLen, long Dst, int ULen, uint Mode)[n];
        long src = start, dst = 0;
        for (int i = 0; i < n; i++)
        {
            int u = I(), c = I();
            uint f = BinaryPrimitives.ReadUInt16BigEndian(info.AsSpan(q)); q += 2;
            blocks[i] = (src, c, dst, u, f & 0x3f);
            src += c; dst += u;
        }
        int nodes = I();
        var dir = new (long Off, long Size, string Name)[nodes];
        for (int i = 0; i < nodes; i++)
        {
            long off = L(), size = L();
            I();
            int s = q; while (info[q] != 0) q++;
            dir[i] = (off, size, Encoding.UTF8.GetString(info, s, q - s)); q++;
        }

        // Every file gets its own buffer, so a bundle may be larger than one .NET array.
        var outs = dir.Select(d => new byte[d.Size]).ToArray();
        Parallel.ForEach(blocks, bl =>
        {
            var data = Unpack(b.AsSpan((int)bl.Src, bl.CLen), bl.ULen, bl.Mode);
            for (int i = 0; i < dir.Length; i++)
            {
                long a = Math.Max(bl.Dst, dir[i].Off), z = Math.Min(bl.Dst + bl.ULen, dir[i].Off + dir[i].Size);
                if (z > a) data.AsSpan((int)(a - bl.Dst), (int)(z - a)).CopyTo(outs[i].AsSpan((int)(a - dir[i].Off)));
            }
        });
        for (int i = 0; i < dir.Length; i++) res.Files.Add((dir[i].Name, outs[i]));
        return res;
    }

    static byte[] Unpack(ReadOnlySpan<byte> src, int size, uint mode)
    {
        if (mode == 0) return src.ToArray();
        if (mode is not (2 or 3)) throw new InvalidDataException($"compression {mode} is not supported");
        var o = new byte[size];
        int got = LZ4Codec.Decode(src, o);
        if (got != size) throw new InvalidDataException($"LZ4: {got} of {size} bytes");
        return o;
    }

    public IEnumerable<SFile> Serialized()
    {
        foreach (var (name, data) in Files)
            if (!name.EndsWith(".resS") && !name.EndsWith(".resource") && data.Length > 48)
                yield return new SFile(name, data, this);
    }
}

sealed class Node
{
    public int Level;
    public string Type = "", Name = "";
    public uint Meta;
    public List<Node> Kids = [];
}

sealed class SType
{
    public int ClassId;
    public Node? Tree;
    public string Cls = "", Ns = "", Asm = "";
}

sealed record SObj(long PathId, long Start, uint Size, SType Type);

/// <summary>One serialized file: its objects and, when present, the type trees that describe them.</summary>
sealed class SFile
{
    public readonly string Name;
    public readonly byte[] D;
    public readonly Bundle Owner;
    public int Version;
    public string Unity = "";
    public bool HasTrees;
    public List<SType> Types = [], RefTypes = [];
    public List<SObj> Objects = [];
    public List<string> Externals = [];
    int p;

    int I32() { var v = BinaryPrimitives.ReadInt32LittleEndian(D.AsSpan(p)); p += 4; return v; }
    uint U32() { var v = BinaryPrimitives.ReadUInt32LittleEndian(D.AsSpan(p)); p += 4; return v; }
    long I64() { var v = BinaryPrimitives.ReadInt64LittleEndian(D.AsSpan(p)); p += 8; return v; }
    short I16() { var v = BinaryPrimitives.ReadInt16LittleEndian(D.AsSpan(p)); p += 2; return v; }
    string CStr() { int s = p; while (D[p] != 0) p++; var r = Encoding.UTF8.GetString(D, s, p - s); p++; return r; }
    void Align() => p = (p + 3) & ~3;

    public SFile(string name, byte[] data, Bundle owner)
    {
        Name = name; D = data; Owner = owner;
        Version = (int)BinaryPrimitives.ReadUInt32BigEndian(D.AsSpan(8));
        if (Version < 22 || Version > 40) throw new InvalidDataException($"{name}: serialized version {Version}");
        long dataOff = BinaryPrimitives.ReadInt64BigEndian(D.AsSpan(32));
        p = 48;
        Unity = CStr();
        I32();
        HasTrees = D[p++] != 0;
        int n = I32();
        for (int i = 0; i < n; i++) Types.Add(ReadType(false));
        int objs = I32();
        for (int i = 0; i < objs; i++)
        {
            Align();
            long id = I64(), start = I64();
            uint size = U32();
            Objects.Add(new SObj(id, start + dataOff, size, Types[I32()]));
        }
        int scripts = I32();
        for (int i = 0; i < scripts; i++) { I32(); Align(); I64(); }
        int ext = I32();
        for (int i = 0; i < ext; i++) { CStr(); p += 16; I32(); Externals.Add(CStr()); }
        int refs = I32();
        for (int i = 0; i < refs; i++) RefTypes.Add(ReadType(true));
    }

    SType ReadType(bool isRef)
    {
        var t = new SType { ClassId = I32() };
        p++;
        short script = I16();
        if (t.ClassId == 114 || (isRef && script >= 0)) p += 16;
        p += 16;
        if (!HasTrees) return t;
        int nodes = I32(), strLen = I32();
        int nb = p, sb = p + nodes * 32;
        string S(uint off)
        {
            if ((off & 0x80000000) != 0) return Common.TryGetValue((int)(off & 0x7fffffff), out var c) ? c : $"common_{off & 0x7fffffff}";
            int s = sb + (int)off, e = s; while (D[e] != 0) e++;
            return Encoding.UTF8.GetString(D, s, e - s);
        }
        var stack = new List<Node>();
        for (int i = 0; i < nodes; i++)
        {
            int o = nb + i * 32;
            var nd = new Node
            {
                Level = D[o + 2],
                Type = S(BinaryPrimitives.ReadUInt32LittleEndian(D.AsSpan(o + 4))),
                Name = S(BinaryPrimitives.ReadUInt32LittleEndian(D.AsSpan(o + 8))),
                Meta = BinaryPrimitives.ReadUInt32LittleEndian(D.AsSpan(o + 20)),
            };
            if (nd.Level == 0) t.Tree = nd;
            else stack[nd.Level - 1].Kids.Add(nd);
            if (stack.Count > nd.Level) stack.RemoveRange(nd.Level, stack.Count - nd.Level);
            stack.Add(nd);
        }
        p = sb + strLen;
        if (isRef) { t.Cls = CStr(); t.Ns = CStr(); t.Asm = CStr(); }
        else { int deps = I32(); p += deps * 4; }
        return t;
    }

    // ---- object values
    public Dictionary<string, object?> Read(SObj o)
    {
        if (o.Type.Tree is null) return ReadHeader(o);
        p = (int)o.Start;
        return (Dictionary<string, object?>)Value(o.Type.Tree)!;
    }

    static readonly HashSet<int> Named = [21, 28, 43, 48, 49, 74, 83, 91, 115, 128, 142, 213, 687078895];

    /// <summary>MonoBehaviour head without a type tree: script reference and name only.</summary>
    Dictionary<string, object?> ReadHeader(SObj o)
    {
        var d = new Dictionary<string, object?>();
        p = (int)o.Start;
        if (o.Type.ClassId != 114)
        {
            // Named assets (textures, sprites, text, fonts, atlases) start with their name.
            if (Named.Contains(o.Type.ClassId))
            {
                int len = I32();
                if (len is >= 0 and < 512) d["m_Name"] = Encoding.UTF8.GetString(D, p, len);
            }
            return d;
        }
        d["m_GameObject"] = Ptr(); p++; Align();
        d["m_Script"] = Ptr();
        int n = I32();
        d["m_Name"] = n is >= 0 and < 4096 ? Encoding.UTF8.GetString(D, p, n) : "";
        return d;
    }

    Dictionary<string, object?> Ptr() => new() { ["m_FileID"] = I32(), ["m_PathID"] = I64() };

    object? Value(Node n)
    {
        object? v;
        switch (n.Type)
        {
            case "bool": v = D[p++] != 0; break;
            case "SInt8": v = (sbyte)D[p++]; break;
            case "UInt8": case "char": v = D[p++]; break;
            case "SInt16": case "short": v = I16(); break;
            case "UInt16": case "unsigned short": v = (ushort)I16(); break;
            case "int": case "SInt32": v = I32(); break;
            case "unsigned int": case "UInt32": case "Type*": v = U32(); break;
            case "SInt64": case "long long": v = I64(); break;
            case "UInt64": case "unsigned long long": case "FileSize": v = (ulong)I64(); break;
            case "float": v = BinaryPrimitives.ReadSingleLittleEndian(D.AsSpan(p)); p += 4; break;
            case "double": v = BinaryPrimitives.ReadDoubleLittleEndian(D.AsSpan(p)); p += 8; break;
            case "string":
                {
                    int len = I32();
                    v = Encoding.UTF8.GetString(D, p, len); p += len; Align();
                    break;
                }
            case "TypelessData":
                {
                    int len = I32();
                    v = D.AsSpan(p, len).ToArray(); p += len; Align();
                    break;
                }
            case "ReferencedObject": v = Referenced(n); break;
            default:
                if (n.Kids.Count == 1 && n.Kids[0].Type == "Array") v = List(n.Kids[0]);
                else if (n.Type == "Array") v = List(n);
                else
                {
                    var d = new Dictionary<string, object?>(n.Kids.Count);
                    foreach (var k in n.Kids) d[k.Name] = Value(k);
                    v = d;
                }
                break;
        }
        if ((n.Meta & 0x4000) != 0) Align();
        return v;
    }

    object List(Node arr)
    {
        int len = I32();
        var el = arr.Kids[1];
        object r;
        if (el.Type is "UInt8" or "char" && el.Kids.Count == 0) { r = D.AsSpan(p, len).ToArray(); p += len; }
        else
        {
            var l = new List<object?>(Math.Min(len, 65536));
            for (int i = 0; i < len; i++) l.Add(Value(el));
            r = l;
        }
        if ((arr.Meta & 0x4000) != 0) Align();
        return r;
    }

    /// <summary>[SerializeReference] payload: the concrete type is named next to the data.</summary>
    Dictionary<string, object?> Referenced(Node n)
    {
        var d = new Dictionary<string, object?>();
        SType? rt = null;
        foreach (var k in n.Kids)
        {
            if (k.Type == "ReferencedObjectData")
            {
                if (rt?.Tree is not null) d["data"] = Value(rt.Tree);
                continue;
            }
            var v = Value(k);
            d[k.Name] = v;
            if (k.Name == "type" && v is Dictionary<string, object?> t)
            {
                string c = (string)t["class"]!, ns = (string)t["ns"]!, asm = (string)t["asm"]!;
                rt = RefTypes.Find(x => x.Cls == c && x.Ns == ns && x.Asm == asm);
                if (rt is null && c != "") throw new InvalidDataException($"no type tree for {ns}.{c}");
            }
        }
        return d;
    }

    // Unity's built-in string table for type trees.
    static readonly Dictionary<int, string> Common = BuildCommon();
    static Dictionary<int, string> BuildCommon()
    {
        const string all = "AABB|AnimationClip|AnimationCurve|AnimationState|Array|Base|BitField|bitset|bool|char|ColorRGBA|Component|data|deque|double|dynamic_array|FastPropertyName|first|float|Font|GameObject|Generic Mono|GradientNEW|GUID|GUIStyle|int|list|long long|map|Matrix4x4f|MdFour|MonoBehaviour|MonoScript|m_ByteSize|m_Curve|m_EditorClassIdentifier|m_EditorHideFlags|m_Enabled|m_ExtensionPtr|m_GameObject|m_Index|m_IsArray|m_IsStatic|m_MetaFlag|m_Name|m_ObjectHideFlags|m_PrefabInternal|m_PrefabParentObject|m_Script|m_StaticEditorFlags|m_Type|m_Version|Object|pair|PPtr<Component>|PPtr<GameObject>|PPtr<Material>|PPtr<MonoBehaviour>|PPtr<MonoScript>|PPtr<Object>|PPtr<Prefab>|PPtr<Sprite>|PPtr<TextAsset>|PPtr<Texture>|PPtr<Texture2D>|PPtr<Transform>|Prefab|Quaternionf|Rectf|RectInt|RectOffset|second|set|short|size|SInt16|SInt32|SInt64|SInt8|staticvector|string|TextAsset|TextMesh|Texture|Texture2D|Transform|TypelessData|UInt16|UInt32|UInt64|UInt8|unsigned int|unsigned long long|unsigned short|vector|Vector2f|Vector3f|Vector4f|m_ScriptingClassIdentifier|Gradient|Type*|int2_storage|int3_storage|BoundsInt|m_CorrespondingSourceObject|m_PrefabInstance|m_PrefabAsset|FileSize|Hash128|RenderingLayerMask|fixed_bitset|EntityId";
        var d = new Dictionary<int, string>();
        int o = 0;
        foreach (var s in all.Split('|')) { d[o] = s; o += s.Length + 1; }
        return d;
    }
}
