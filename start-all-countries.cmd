@echo off
rem Double-click to run the ALL-COUNTRIES test version of My Food Album (every hidden country switched on).
rem It refreshes a separate copy from this folder each time, so it always shows the latest work,
rem and never changes what the real site (start-site.cmd, port 3000) shows.
rem Open http://localhost:3002 on this PC, or the "Phone" address below on a phone on the same Wi-Fi.
rem Close this window to stop it.
title My Food Album - all countries (port 3002)
set "PATH=C:\Users\alimr\Projects\tools\node-v24.22.3-win-x64;%PATH%"
set "SRC=%~dp0"
set "SRC=%SRC:~0,-1%"
set "DEST=C:\Users\alimr\Projects\my-food-plate-all-countries"

echo Refreshing the all-countries copy...
robocopy "%SRC%" "%DEST%" /MIR /XD node_modules .next .data generated .git /XF tsconfig.tsbuildinfo /NFL /NDL /NJH /NJS /NP >nul
if %ERRORLEVEL% GEQ 8 (
  echo Copy failed. & pause & exit /b 1
)
if not exist "%DEST%\node_modules" mklink /J "%DEST%\node_modules" "%SRC%\node_modules" >nul

cd /d "%DEST%"
set CATALOG_PREVIEW_HIDDEN=true
set TURBOPACK_ROOT=C:\Users\alimr\Projects
call node scripts\build-catalog.mjs || (pause & exit /b 1)

echo.
echo   This PC: http://localhost:3002
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do for /f "tokens=*" %%b in ("%%a") do echo   Phone:   http://%%b:3002
echo.
call npx next dev -p 3002 -H 0.0.0.0
