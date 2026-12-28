@echo off
cd /d "%~dp0"
title Mashanet Local Server

echo ========================================================
echo  Mashanet Local Server
echo ========================================================
echo.
echo Opening browser at: http://127.0.0.1:8000
echo (Keep this window open while using the application)
echo.

ping 127.0.0.1 -n 3 >nul
start "" http://127.0.0.1:8000

if exist ".\venv\Scripts\python.exe" (
    .\venv\Scripts\python.exe run_local.py
) else (
    python run_local.py
)
pause
