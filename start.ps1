# Saathi — Emergency Money Decision Planner PowerShell Launcher
$ErrorActionPreference = "Continue"

$env:PATH += ";$env:LOCALAPPDATA\Microsoft\WindowsApps;C:\Program Files\Python313;C:\Program Files\Python312;C:\Program Files\Python311"

Write-Host "======================================================================" -ForegroundColor Green
Write-Host "Starting Saathi — Emergency Money Decision Planner" -ForegroundColor Cyan
Write-Host "Backend: Python Flask Server (server.py)" -ForegroundColor Cyan
Write-Host "Local Server: http://localhost:3000" -ForegroundColor Yellow
Write-Host "======================================================================" -ForegroundColor Green

# Launch browser after 2 seconds in background
Start-Job -ScriptBlock {
    Start-Sleep -Seconds 2
    Start-Process "http://localhost:3000"
} | Out-Null

if (Get-Command python -ErrorAction SilentlyContinue) {
    python server.py
    exit 0
}

if (Get-Command py -ErrorAction SilentlyContinue) {
    py server.py
    exit 0
}

Write-Host "[ERROR] Python was not found in PATH." -ForegroundColor Red
Write-Host "[!] Opening public\index.html directly in browser as fallback..." -ForegroundColor Yellow
Start-Process "$PSScriptRoot\public\index.html"
Read-Host "Press Enter to exit..."
exit 1
