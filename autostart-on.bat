@echo off
cd /d "%~dp0"
node helper\background.js enable
if errorlevel 1 (pause) else (timeout /t 4 >nul)
