@echo off
setlocal
REM 
cd /d "%~dp0.."

REM 
REM 
start "" http://localhost:7999/index.html
python -m http.server 7999 >nul 2>&1
