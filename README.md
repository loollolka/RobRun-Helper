# RobRun Helper

English | [Русский](README.ru.md)

A free fan-made companion app for the Steam game **ROB RUN**: jail time calculator, interactive map of Looty Bay, timers for bushes and workbenches, barter list, collection tracker, raid calculator and wipe timer. It is a separate Windows window in English and Russian.

## Download

**[Download RobRun-Helper-portable.exe](https://github.com/loollolka/RobRun-Helper/releases/latest/download/RobRun-Helper-portable.exe)** (71 MB, Windows 10 or 11, 64-bit)

1. Put the file in any folder. There is nothing to install.
2. Run it. The file has no paid signature, so Windows may show "Windows protected your PC": click "More info", then "Run anyway". The SHA-256 of every file is in the release notes, and you can build the program yourself, see below.
3. To update, close the program and replace the file. Your marks stay.
4. To remove it, delete the file and the folder `%LOCALAPPDATA%\RobRun-Helper`, where your marks are kept.

If you have the [.NET 10 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/10.0), you can take the small [RobRun-Helper.exe](https://github.com/loollolka/RobRun-Helper/releases/latest/download/RobRun-Helper.exe) (6 MB).
Both need WebView2. Windows 11 already has it; if it is missing, the program shows a link.

If you close the window while timers are running, the program stays near the clock. To close it for good: right click the icon, Exit.
The language (EN or RU) and the size are switched at the bottom right.

![Map](docs/map-en.jpg)

![Jail time](docs/jail-time-en.jpg)

![Timers](docs/timers-en.jpg)

![Barter](docs/barter-en.jpg)

## What is inside

- **Jail time**: the shipment tree, money, the sentence and what the years unlock.
- **Timers**: bushes, opening cargo, contraband, reactor, freezer, lab table, laundering. Mods go into slots and change the time.
- **Map**: rooms, floors, safes, computers, cargo spots and what to bring.
- **Barter**, **Collections**, **Raid**, **Wipe**.

## It does not touch the game

The program does not open the game's process, memory, files or network traffic, does not read the screen, does not draw over the game and does not press keys.
The page itself does not go online. The data was read from the game files once, while the game was closed.

## Where the numbers come from

- Game files: names, pictures, collection sets, building plans. Map points come from Steam build 26866884 (23 Nov 2026).
- Players: prices, times, mod percentages, trades, building defense and sentence rules. Sources:
  [robrun.info](https://robrun.info), [wikily](https://wikily.gg/rob-run), [ROB RUN Wiki](https://robrunwiki.com/),
  [robruncalc](https://robruncalc.com/en/jail-time/), [EtalonGame](https://etalongame.com/en/rob-run-barter-guide/),
  [MetaForge](https://metaforge.app/rob-run/heists), [gamerblurb](https://gamerblurb.com/articles/rob-run-cargo-workbench-guide).
- Numbers can become outdated after a game update.

## Building

`source\build.cmd` (needs the .NET 10 SDK) puts both exe files next to this file. Tests: `node --test tests/`.
The numbers are in `source\RobRunHelper\web\js\rules.js`; `tools\build_data.py` builds the data and pictures.
