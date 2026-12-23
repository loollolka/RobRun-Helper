@echo off
rem Builds RobRun Helper next to the README:
rem   RobRun-Helper.exe           small, needs the .NET 10 Desktop Runtime
rem   RobRun-Helper-portable.exe  runs anywhere, nothing to install (about 80 MB)
rem Needs the .NET 10 SDK: https://dotnet.microsoft.com/download/dotnet/10.0
setlocal
chcp 65001 >nul
cd /d "%~dp0"
set OUT=%TEMP%\robrun-build

where dotnet >nul 2>nul
if errorlevel 1 (
  echo Не найден .NET SDK. Поставь .NET 10 SDK: https://dotnet.microsoft.com/download/dotnet/10.0
  goto failed
)
if exist "%OUT%" rmdir /s /q "%OUT%"

echo [1/2] RobRun-Helper.exe...
dotnet publish RobRunHelper\RobRunHelper.csproj -c Release -r win-x64 --self-contained false -v q -nologo -o "%OUT%\small" || goto failed
echo [2/2] RobRun-Helper-portable.exe...
dotnet publish RobRunHelper\RobRunHelper.csproj -c Release -r win-x64 --self-contained true -p:EnableCompressionInSingleFile=true -v q -nologo -o "%OUT%\portable" || goto failed

copy /y "%OUT%\small\RobRunHelper.exe" "..\RobRun-Helper.exe" >nul || goto busy
copy /y "%OUT%\portable\RobRunHelper.exe" "..\RobRun-Helper-portable.exe" >nul || goto busy
rmdir /s /q "%OUT%"

echo.
echo Готово. Программа лежит на папку выше.
if not "%1"=="-q" pause
exit /b 0

:busy
echo.
echo Программа сейчас открыта. Закрой её: правый клик по значку у часов, «Выход». Потом запусти сборку ещё раз.
:failed
echo.
echo Сборка не удалась.
if not "%1"=="-q" pause
exit /b 1
