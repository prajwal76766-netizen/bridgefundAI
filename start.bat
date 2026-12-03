@echo off
chcp 65001 >nul
set "PYTHONIOENCODING=utf-8"
set "PYTHONUTF8=1"
setlocal enabledelayedexpansion
title Saathi — Emergency Money Decision Planner (Python Backend)
cd /d "%~dp0"

set "PATH=%PATH%;C:\Users\%USERNAME%\AppData\Local\Microsoft\WindowsApps;C:\Program Files\Python313;C:\Program Files\Python312;C:\Program Files\Python311"

echo ======================================================================
echo Starting Saathi — Emergency Money Decision Planner
echo Backend: Python Flask Server (server.py)
echo URL:     http://localhost:3000
echo ======================================================================

for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo [*] Clearing port 3000 (PID %%a)...
    taskkill /F /PID %%a >nul 2>&1
)

:: Automatically launch browser to Dashboard
start /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"

where python >nul 2>nul
if %errorlevel% equ 0 (
    python server.py
    goto done
)

where py >nul 2>nul
if %errorlevel% equ 0 (
    py server.py
    goto done
)

echo [ERROR] Python was not found in PATH.
echo [!] Opening public\index.html directly in your browser as standalone fallback...
start "" "%~dp0public\index.html"
pause
exit /b 1

:done
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Server encountered an error.
    echo [!] Opening public\index.html directly in browser as fallback...
    start "" "%~dp0public\index.html"
    pause
)
