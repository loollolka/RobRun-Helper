# RobRun Helper

[English](README.md) | Русский

Бесплатный фанатский помощник для игры **ROB RUN** («робран») в Steam: калькулятор срока, интерактивная карта Лути-Бей, таймеры кустов и верстаков, список обменов, коллекции, калькулятор рейда и таймер вайпа. Это отдельное окно Windows на русском и английском.

## Скачать

**[Скачать RobRun-Helper-portable.exe](https://github.com/loollolka/RobRun-Helper/releases/latest/download/RobRun-Helper-portable.exe)** (71 МБ, Windows 10 или 11, 64 бита)

1. Положи файл в любую папку. Устанавливать ничего не надо.
2. Запусти. Платной подписи у файла нет, поэтому Windows может показать «Система Windows защитила ваш компьютер»: нажми «Подробнее», потом «Выполнить в любом случае». SHA-256 каждого файла есть в описании релиза, а собрать программу можно и самому, см. ниже.
3. Чтобы обновить, закрой программу и замени файл. Отметки останутся.
4. Чтобы удалить, удали файл и папку `%LOCALAPPDATA%\RobRun-Helper`, в ней лежат отметки.

Если стоит [.NET 10 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/10.0), можно взять маленький [RobRun-Helper.exe](https://github.com/loollolka/RobRun-Helper/releases/latest/download/RobRun-Helper.exe) (6 МБ).
Обеим версиям нужен WebView2. В Windows 11 он уже есть, а если его нет, программа покажет ссылку.

Если закрыть окно, когда идут таймеры, программа останется у часов. Закрыть совсем: правый клик по значку, «Выход».
Язык (EN или RU) и размер переключаются внизу справа.

## Скриншоты

| | |
|---|---|
| **Карта: что нужно для комнаты**<br>[![Карта: что нужно для комнаты](docs/map-ru.jpg)](docs/map-ru.jpg) | **Карта: весь город**<br>[![Карта: весь город](docs/map-city-ru.jpg)](docs/map-city-ru.jpg) |
| **Срок: поставки**<br>[![Срок: поставки](docs/jail-time-ru.jpg)](docs/jail-time-ru.jpg) | **Срок: деньги и Ленни**<br>[![Срок: деньги и Ленни](docs/jail-money-ru.jpg)](docs/jail-money-ru.jpg) |
| **Срок: что открывается за годы**<br>[![Срок: что открывается за годы](docs/jail-unlocks-ru.jpg)](docs/jail-unlocks-ru.jpg) | **Таймеры: кусты**<br>[![Таймеры: кусты](docs/timers-ru.jpg)](docs/timers-ru.jpg) |
| **Таймеры: вскрытие**<br>[![Таймеры: вскрытие](docs/timers-opening-ru.jpg)](docs/timers-opening-ru.jpg) | **Таймеры: отмывка**<br>[![Таймеры: отмывка](docs/timers-laundering-ru.jpg)](docs/timers-laundering-ru.jpg) |
| **Бартер**<br>[![Бартер](docs/barter-ru.jpg)](docs/barter-ru.jpg) | **Коллекции**<br>[![Коллекции](docs/collections-ru.jpg)](docs/collections-ru.jpg) |
| **Калькулятор рейда**<br>[![Калькулятор рейда](docs/raid-ru.jpg)](docs/raid-ru.jpg) | **Таймер вайпа**<br>[![Таймер вайпа](docs/wipe-ru.jpg)](docs/wipe-ru.jpg) |

## Что внутри

- **Срок**: дерево поставок, деньги, приговор и что открывается за годы.
- **Таймеры**: кусты, вскрытие, контрабанда, реактор, фризер, лабораторный стол, отмывка. Моды ставятся в ячейки и меняют время.
- **Карта**: комнаты, этажи, сейфы, компьютеры, места груза и что взять с собой.
- **Бартер**, **Коллекции**, **Рейд**, **Вайп**.

## Игру программа не трогает

Она не открывает процесс, память, файлы и сеть игры, не читает экран, не рисует поверх игры и не нажимает клавиши.
Сама страница в интернет не ходит. Данные один раз прочитаны из файлов игры, пока она была закрыта.

## Откуда числа

- Из файлов игры: названия, картинки, наборы коллекций, планы зданий. Точки карты взяты из сборки Steam 26866884 (23.11.2026).
- От игроков: цены, время, проценты модов, обмены, защита построек и правила срока. Источники:
  [robrun.info](https://robrun.info), [wikily](https://wikily.gg/rob-run), [ROB RUN Wiki](https://robrunwiki.com/),
  [robruncalc](https://robruncalc.com/en/jail-time/), [EtalonGame](https://etalongame.com/en/rob-run-barter-guide/),
  [MetaForge](https://metaforge.app/rob-run/heists), [gamerblurb](https://gamerblurb.com/articles/rob-run-cargo-workbench-guide).
- После обновления игры числа могут устареть.

## Сборка

`source\build.cmd` (нужен .NET 10 SDK) кладёт оба exe рядом с этим файлом. Проверки расчётов: `node --test tests/`.
Числа правятся в `source\RobRunHelper\web\js\rules.js`, данные и картинки собирает `tools\build_data.py`.
