using System.Windows;

namespace RobRunHelper;

/// <summary>
/// RobRun Helper is a separate window next to the game. It never touches the game: it does not open its process,
/// files, memory or network, does not draw over it, does not read the screen and does not press keys.
/// </summary>
static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        // --data <folder> keeps the saved state somewhere else, for tests and for a copy on a USB stick
        var at = Array.IndexOf(args, "--data");
        if (at >= 0 && at + 1 < args.Length) Store.Folder = Path.GetFullPath(args[at + 1]);

        // a second start only shows the window that is already open
        var name = "RobRunHelper." + Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(Store.Folder.ToLowerInvariant())))[..12];
        using var mutex = new Mutex(true, @"Local\" + name, out var first);
        using var wake = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\" + name + ".show");
        if (!first) { wake.Set(); return; }

        var app = new Application { ShutdownMode = ShutdownMode.OnMainWindowClose };
        app.DispatcherUnhandledException += (_, e) =>
        {
            Store.Log(e.Exception);
            e.Handled = true;
        };
        var window = new MainWindow();
        ThreadPool.RegisterWaitForSingleObject(wake, (_, _) => window.Dispatcher.BeginInvoke(window.Front), null, Timeout.Infinite, false);
        app.Run(window);
        GC.KeepAlive(mutex);
    }
}
