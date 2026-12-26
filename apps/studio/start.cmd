@echo off
cd /d "%~dp0"
if not exist "web\plot-vendor.js" (
  echo Run npm ci --ignore-scripts and npm run build in this folder first.
  pause
  exit /b 1
)
node server\serve.mjs --open
if errorlevel 1 pause
