@echo off
rem Optional: runs the real server (needed for M-Pesa). Requires Node.js from nodejs.org
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get it from https://nodejs.org then run this again. & echo To just look at the site, double-click "OPEN HUSTLESASA.html" instead. & pause & exit /b)
if not exist .env copy .env.example .env >nul
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000"
node server.js
pause
