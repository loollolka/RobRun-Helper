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
  echo .NET SDK not found. Install the .NET 10 SDK: https://dotnet.microsoft.com/download/dotnet/10.0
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
echo Done. The program is one folder up.
if not "%1"=="-q" pause
exit /b 0

:busy
echo.
echo The program is open now. Close it: right click its icon near the clock, Exit. Then run the build again.
:failed
echo.
echo The build failed.
if not "%1"=="-q" pause
exit /b 1
