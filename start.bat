@echo off
setlocal
cd /d "%~dp0"
docker compose up --build
if errorlevel 1 (
  echo Check that Docker Desktop is running with Linux containers enabled.
  pause
  exit /b 1
)
