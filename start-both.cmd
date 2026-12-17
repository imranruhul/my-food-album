@echo off
rem Starts both versions of My Food Album, each in its own minimized window:
rem   real site            -> port 3000 (start-site.cmd)
rem   all-countries test   -> port 3002 (start-all-countries.cmd)
rem A shortcut to this file sits in the Windows Startup folder, so both start by themselves
rem after the computer restarts and you sign in. Double-click it to start them by hand.
rem A site that is already running is left alone.
cd /d "%~dp0"

netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
if errorlevel 1 (start "My Food Album - real site (port 3000)" /min cmd /k "%~dp0start-site.cmd") else (echo Real site already running on port 3000.)

netstat -ano | findstr /r /c:":3002 .*LISTENING" >nul
if errorlevel 1 (start "My Food Album - all countries (port 3002)" /min cmd /k "%~dp0start-all-countries.cmd") else (echo All-countries version already running on port 3002.)

echo.
echo My Food Album is starting (about 20 seconds). Open:
echo   This PC:   http://localhost:3000      (all-countries test: http://localhost:3002)
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do for /f "tokens=*" %%b in ("%%a") do echo   Phone:     http://%%b:3000
echo   Phone, by name (iPhone and newer Android): http://%COMPUTERNAME%.local:3000
echo.
echo The two sites run in minimized windows on the taskbar. Close those windows to stop them.
timeout /t 15 >nul
