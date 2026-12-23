@echo off
cd /d "%~dp0"
node helper\background.js start
if errorlevel 1 (pause) else (timeout /t 4 >nul)
