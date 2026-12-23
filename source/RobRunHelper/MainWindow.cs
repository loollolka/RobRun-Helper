using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using Forms = System.Windows.Forms;

namespace RobRunHelper;

/// <summary>One window with the page inside. The page counts and draws, the window keeps the file, the alarms and the icon near the clock.</summary>
sealed class MainWindow : Window
{
    readonly WebView2 _web = new() { DefaultBackgroundColor = System.Drawing.Color.FromArgb(0x30, 0x2E, 0x2F) };
    readonly Forms.NotifyIcon _tray;
    readonly DispatcherTimer _clock = new() { Interval = TimeSpan.FromMilliseconds(500) };
    readonly HashSet<string> _rang = [];
    List<Alarm> _alarms = [];
    bool _notify = true, _quit, _told;
    bool _ru;                                           // the page and the window speak English unless its owner chose Russian
    double _size = 1;                                   // the owner's own correction of the automatic size

    record Alarm(string Id, long At, string Title, string Text);

    public MainWindow()
    {
        Title = "RobRun Helper";
        Background = new SolidColorBrush(Color.FromRgb(0x30, 0x2E, 0x2F));
        Icon = BitmapFrame.Create(Site.Icon, BitmapCreateOptions.None, BitmapCacheOption.OnLoad);
        MinWidth = 1040; MinHeight = 680;
        PlaceWindow();
        Content = _web;
        _web.SizeChanged += (_, _) => Fit();

        var menu = new Forms.ContextMenuStrip();
        menu.Items.Add("", null, (_, _) => Front());
        menu.Items.Add("", null, (_, _) => { _quit = true; Close(); });
        void Names() { menu.Items[0].Text = T("Open", "Открыть"); menu.Items[1].Text = T("Exit", "Выход"); }
        ReadLanguage(); Names();
        menu.Opening += (_, _) => Names();
        using (var icon = Site.Icon) _tray = new Forms.NotifyIcon { Icon = new System.Drawing.Icon(icon, Forms.SystemInformation.SmallIconSize), Text = "RobRun Helper", ContextMenuStrip = menu, Visible = true };
        _tray.MouseClick += (_, e) => { if (e.Button == Forms.MouseButtons.Left) Front(); };
        _tray.BalloonTipClicked += (_, _) => Front();

        _clock.Tick += (_, _) => Ring();
        _clock.Start();
        SourceInitialized += (_, _) => DarkTitle();
        Loaded += async (_, _) => await Start();
        Closed += (_, _) => { _clock.Stop(); _tray.Visible = false; _tray.Dispose(); };
    }

    string T(string en, string ru) => _ru ? ru : en;
    void ReadLanguage()
    {
        using var doc = JsonDocument.Parse(Store.ReadState() ?? "{}");
        _ru = doc.RootElement.ValueKind == JsonValueKind.Object && doc.RootElement.TryGetProperty("lang", out var v) && v.ValueKind == JsonValueKind.String && v.GetString() == "ru";
    }

    // ---- the page
    async Task Start()
    {
        try
        {
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Store.Folder, "WebView2"),
                new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required"));
            await _web.EnsureCoreWebView2Async(env);
            var core = _web.CoreWebView2;
            var set = core.Settings;
            set.AreDefaultContextMenusEnabled = set.IsStatusBarEnabled = set.AreBrowserAcceleratorKeysEnabled = set.IsSwipeNavigationEnabled = false;
            set.IsZoomControlEnabled = set.IsPinchZoomEnabled = false;
            set.IsGeneralAutofillEnabled = set.IsPasswordAutosaveEnabled = set.AreHostObjectsAllowed = false;
#if !DEBUG
            set.AreDevToolsEnabled = false;
#endif
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, e) =>
            {
                // nothing leaves the PC: every address is answered from the exe or refused
                var file = e.Request.Uri == Site.Origin + "state.js" ? (State(), "text/javascript; charset=utf-8")
                    : e.Request.Uri.StartsWith(Site.Origin, StringComparison.Ordinal) ? Site.Open(e.Request.Uri) : null;
                e.Response = file is { } f
                    ? env.CreateWebResourceResponse(f.Body, 200, "OK", $"Content-Type: {f.Type}\r\nCache-Control: no-store")
                    : env.CreateWebResourceResponse(null, 404, "Not Found", "");
            };
            core.NavigationStarting += (_, e) => { if (!e.Uri.StartsWith(Site.Origin, StringComparison.Ordinal)) { e.Cancel = true; OpenOutside(e.Uri); } };
            core.NewWindowRequested += (_, e) => { e.Handled = true; OpenOutside(e.Uri); };
            core.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;
            core.WebMessageReceived += OnMessage;
            // not from inside the event: the dead page has to be put away first
            core.ProcessFailed += (_, e) => { if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) Dispatcher.BeginInvoke(core.Reload); };
            core.Navigate(Site.Origin + "index.html");
        }
        catch (WebView2RuntimeNotFoundException) { NoRuntime(); }
        catch (Exception e) { Store.Log(e); Content = Note(T("The window did not open: ", "Окно не открылось: ") + e.Message + T("\nDetails: ", "\nПодробности: ") + Path.Combine(Store.Folder, "errors.log")); }
    }

    /// <summary>state.js: the page takes its marks from here at every load, so after a crash it comes back with the newest ones.</summary>
    MemoryStream State() => new(System.Text.Encoding.UTF8.GetBytes(
        $"window.__STATE__ = {JsonSerializer.Serialize(Store.ReadState())}; window.__SIZE__ = {_size.ToString(CultureInfo.InvariantCulture)};"));

    void OnMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!e.Source.StartsWith(Site.Origin, StringComparison.Ordinal)) return;
        using var doc = JsonDocument.Parse(e.WebMessageAsJson);
        var m = doc.RootElement;
        switch (m.GetProperty("t").GetString())
        {
            case "save": Store.SaveState(m.GetProperty("json").GetString()!); break;
            case "lang":                                 // state.js is read again, so the page comes back in the other language
                Store.SaveState(m.GetProperty("json").GetString()!); ReadLanguage();
                _web.CoreWebView2.Reload();
                break;
            case "alarms":
                _notify = m.GetProperty("note").GetBoolean();
                _alarms = [.. m.GetProperty("list").EnumerateArray().Select(a => new Alarm(a.GetProperty("id").GetString()!, a.GetProperty("at").GetInt64(), a.GetProperty("title").GetString()!, a.GetProperty("text").GetString()!))];
                break;
            case "zoom": Resize(m.GetProperty("d").GetInt32()); break;
        }
    }

    // ---- size: the page is drawn for 1440 x 800 and grows together with the window
    double Room => Math.Clamp(Math.Min(_web.ActualWidth / 1440, _web.ActualHeight / 800), 1, 3) * Store.Normal;
    /// <summary>Beyond this the page would have less than its smallest layout to live in.</summary>
    double Limit => Math.Max(1, Math.Min(_web.ActualWidth / 1040, _web.ActualHeight / 640));

    void Fit()
    {
        if (_web.ActualWidth < 100 || _web.ActualHeight < 100) return;
        var zoom = Math.Floor(Math.Min(Room * _size, Limit) / .05 + 1e-6) * .05;
        if (Math.Abs(_web.ZoomFactor - zoom) > .001) _web.ZoomFactor = zoom;
    }

    void Resize(int step)
    {
        var size = step == 0 ? 1 : Math.Clamp(Math.Round(_size + step * .1, 1), .8, 2);
        if (step <= 0 || Room * size <= Limit) _size = size;    // no bigger than this window allows
        Fit();
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new { t = "zoom", v = _size }));
        KeepPlace();
    }

    static void OpenOutside(string address)
    {
        if (Uri.TryCreate(address, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps) Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true });
    }

    // ---- alarms: the window counts them itself, a minimised page may fall asleep
    void Ring()
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        var due = _alarms.Where(a => a.At <= now && _rang.Add(a.Id)).ToList();
        if (due.Count == 0) return;
        _alarms.RemoveAll(due.Contains);
        foreach (var a in due) _web.CoreWebView2?.PostWebMessageAsJson(JsonSerializer.Serialize(new { t = "alarm", id = a.Id }));
        if (_notify) _tray.ShowBalloonTip(8000, due[0].Title, string.Join("\n", due.Select(a => a.Text)), Forms.ToolTipIcon.None);
        if (!IsActive) Flash();
    }

    // ---- window
    public void Front()
    {
        Show();
        if (WindowState == WindowState.Minimized) WindowState = WindowState.Normal;
        Activate();
    }

    protected override async void OnClosing(CancelEventArgs e)
    {
        base.OnClosing(e);
        if (_told && _quit) return;                     // the page is saved already, let the window go
        e.Cancel = true;
        KeepPlace();
        await Flush();
        if (!_quit && _alarms.Count > 0)
        {
            Hide();
            _tray.ShowBalloonTip(6000, T("Timers are still running", "Таймеры ещё идут"),
                T("The program stays near the clock and will ring in time. To close it: right click the icon, Exit.", "Программа осталась у часов и позвонит вовремя. Закрыть совсем: правый клик по значку, «Выход»."), Forms.ToolTipIcon.None);
            return;
        }
        _quit = _told = true;
        _ = Dispatcher.BeginInvoke(Close);
    }

    void KeepPlace()
    {
        if (WindowState == WindowState.Minimized || RestoreBounds is not { IsEmpty: false } r) return;
        Store.SavePlace(new(r.Left, r.Top, r.Width, r.Height, WindowState == WindowState.Maximized, Zoom: _size));
    }

    /// <summary>Takes the last changes from the page before the window closes.</summary>
    async Task Flush()
    {
        try
        {
            if (_web.CoreWebView2 is not { } core) return;
            var answer = core.ExecuteScriptAsync("window.__flush ? window.__flush() : null");
            if (await Task.WhenAny(answer, Task.Delay(1500)) == answer && JsonSerializer.Deserialize<string?>(await answer) is { } json) Store.SaveState(json);
        }
        catch (Exception x) { Store.Log(x); }
    }

    void PlaceWindow()
    {
        var area = Screen();
        Width = Math.Max(area.Width * .8, Math.Min(1380, area.Width)); Height = Math.Max(area.Height * .8, Math.Min(900, area.Height));
        WindowStartupLocation = WindowStartupLocation.CenterScreen;
        if (Store.ReadPlace() is not { } p || p.Width < 300 || p.Height < 300) return;
        double left = SystemParameters.VirtualScreenLeft, top = SystemParameters.VirtualScreenTop;
        Width = p.Width; Height = p.Height; _size = Math.Clamp(p.Zoom ?? Math.Round(p.Size / Store.Normal, 1), .8, 2);
        // only where some of the title bar is still on a screen
        if (p.Left + p.Width > left + 100 && p.Left < left + SystemParameters.VirtualScreenWidth - 100 && p.Top >= top - 10 && p.Top < top + SystemParameters.VirtualScreenHeight - 60)
        {
            WindowStartupLocation = WindowStartupLocation.Manual;
            Left = p.Left; Top = p.Top;
        }
        if (p.Max) WindowState = WindowState.Maximized;
    }

    /// <summary>Free space of the screen with the mouse, where Windows opens the window, in the units of WPF.</summary>
    static Size Screen()
    {
        var mouse = Forms.Cursor.Position;
        var area = Forms.Screen.FromPoint(mouse).WorkingArea;
        var dpi = GetDpiForMonitor(MonitorFromPoint(mouse, 2), 0, out var x, out _) == 0 ? x : 96;
        return new(area.Width * 96.0 / dpi, area.Height * 96.0 / dpi);
    }

    void NoRuntime()
    {
        var link = new Hyperlink(new Run(T("Download WebView2 from Microsoft", "Скачать WebView2 с сайта Microsoft"))) { Foreground = new SolidColorBrush(Color.FromRgb(0xC5, 0xFB, 0x31)) };
        link.Click += (_, _) => OpenOutside("https://developer.microsoft.com/microsoft-edge/webview2/");
        var text = Note(T("Windows is missing the WebView2 component, the window of the program needs it.\n", "В Windows не хватает компонента WebView2, на нём держится окно программы.\n"));
        text.Inlines.Add(link);
        Content = text;
    }

    static TextBlock Note(string text) => new()
    {
        Text = text, FontSize = 17, LineHeight = 28, TextWrapping = TextWrapping.Wrap, MaxWidth = 640, Foreground = Brushes.WhiteSmoke,
        HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center,
    };

    void DarkTitle()
    {
        var handle = new WindowInteropHelper(this).Handle;
        int on = 1, back = 0x141517, text = 0xE4E9ED;
        DwmSetWindowAttribute(handle, 20, ref on, sizeof(int));
        DwmSetWindowAttribute(handle, 35, ref back, sizeof(int));
        DwmSetWindowAttribute(handle, 36, ref text, sizeof(int));
    }

    void Flash()
    {
        var info = new FlashInfo { Size = (uint)Marshal.SizeOf<FlashInfo>(), Window = new WindowInteropHelper(this).Handle, Flags = 2 | 12, Count = 5 };
        FlashWindowEx(ref info);
    }

    [StructLayout(LayoutKind.Sequential)]
    struct FlashInfo { public uint Size; public IntPtr Window; public uint Flags, Count, Timeout; }

    [DllImport("user32.dll")] static extern bool FlashWindowEx(ref FlashInfo info);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(System.Drawing.Point at, uint flags);
    [DllImport("shcore.dll")] static extern int GetDpiForMonitor(IntPtr monitor, int type, out uint x, out uint y);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
}
