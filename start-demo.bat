@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if not errorlevel 1 (
  start "Rohaan Bliss local server" /min py -3 -m http.server 8000 --bind 127.0.0.1
  goto open_demo
)

where python >nul 2>nul
if not errorlevel 1 (
  start "Rohaan Bliss local server" /min python -m http.server 8000 --bind 127.0.0.1
  goto open_demo
)

echo Python 3 is required to run this demo.
echo Install Python 3, then double-click this file again.
pause
exit /b 1

:open_demo
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8000/"
echo The Rohaan Bliss demo is open in your browser.
echo Keep the minimized local-server window open until you finish.
endlocal
