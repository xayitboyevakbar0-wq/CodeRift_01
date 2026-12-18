@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Node.js 24 LTS kerak. https://nodejs.org/
 pause
 exit /b 1
)
set PORT=3030
set HOST_RIFT=127.0.0.1
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:3030/'"
node start.mjs
if errorlevel 1 pause
