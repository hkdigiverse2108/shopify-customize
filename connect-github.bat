@echo off
setlocal
cd /d "%~dp0"
node scripts\operator.mjs github
pause
