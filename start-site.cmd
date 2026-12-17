@echo off
rem Double-click this file to run My Food Plate on this computer.
rem Then open http://localhost:3000 in your browser. Close this window to stop the site.
set "PATH=C:\Users\alimr\Projects\tools\node-v24.22.3-win-x64;%PATH%"
cd /d "%~dp0"
call npm run dev
