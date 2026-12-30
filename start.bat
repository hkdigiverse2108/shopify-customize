@echo off
rem Modified for BlockNest GitHub Studio. Node and Vite are the Windows default.
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 with npm and open this file again.
  pause
  exit /b 1
)
node scripts\local.mjs
if errorlevel 1 pause
