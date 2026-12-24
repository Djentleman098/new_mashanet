@echo off
setlocal enabledelayedexpansion
title Mashanet Deployment Script

echo ========================================================
echo  Mashanet Deployment Script
echo ========================================================
echo.

set "SCRIPT_DIR=%~dp0"
set "DEPLOY_DIR=%SCRIPT_DIR%DEPLOYMENT"
set "FRONTEND_DIR=%SCRIPT_DIR%frontend"
set "BACKEND_DIR=%SCRIPT_DIR%backend"
set "DB_DIR=%SCRIPT_DIR%db"
set "WHEELS_DIR=%SCRIPT_DIR%wheels"
set "VENV_DIR=%DEPLOY_DIR%\venv"

echo [1/5] Checking prerequisites...

set "SYS_PYTHON="
py -3.12 -c "import sys; sys.exit(0)" >nul 2>nul
if !ERRORLEVEL! EQU 0 (
    set "SYS_PYTHON=py -3.12"
) else (
    py -3 -c "import sys; sys.exit(0)" >nul 2>nul
    if !ERRORLEVEL! EQU 0 (
        set "SYS_PYTHON=py -3"
    ) else (
        python -c "import sys; sys.exit(0)" >nul 2>nul
        if !ERRORLEVEL! EQU 0 (
            set "SYS_PYTHON=python"
        )
    )
)

if not defined SYS_PYTHON (
    echo ERROR: Python 3.11+ was not found on this system.
    pause
    exit /b 1
)

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: npm is not installed or not in PATH.
    pause
    exit /b 1
)

echo Python interpreter: !SYS_PYTHON!
node --version
echo.

REM Stop existing python processes running from DEPLOYMENT
powershell -Command "Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*DEPLOYMENT*' } | Stop-Process -Force" 2>nul
ping 127.0.0.1 -n 2 >nul

echo [2/5] Creating DEPLOYMENT directory...
if not exist "%DEPLOY_DIR%" mkdir "%DEPLOY_DIR%"
if not exist "%DEPLOY_DIR%\backend" mkdir "%DEPLOY_DIR%\backend"
if not exist "%DEPLOY_DIR%\db" mkdir "%DEPLOY_DIR%\db"
if not exist "%DEPLOY_DIR%\frontend" mkdir "%DEPLOY_DIR%\frontend"
if not exist "%DEPLOY_DIR%\frontend\dist" mkdir "%DEPLOY_DIR%\frontend\dist"
echo Created DEPLOYMENT directory structure.
echo.

echo [3/5] Copying backend and db folders...
echo Copying backend...
xcopy /E /I /Y "%BACKEND_DIR%\*" "%DEPLOY_DIR%\backend\" >nul
echo Copying db...
xcopy /E /I /Y "%DB_DIR%\*" "%DEPLOY_DIR%\db\" >nul
echo Backend and DB copied successfully.
echo.

echo [4/5] Building frontend: npm ci and npm run build...
cd /d "%FRONTEND_DIR%"

echo Running npm ci...
call npm ci
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: npm ci failed in frontend directory.
    cd /d "%SCRIPT_DIR%"
    pause
    exit /b 1
)

echo Running npm run build...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: npm run build failed.
    cd /d "%SCRIPT_DIR%"
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%\dist\index.html" (
    echo ERROR: dist\index.html was not generated.
    cd /d "%SCRIPT_DIR%"
    pause
    exit /b 1
)

echo Copying frontend dist to DEPLOYMENT\frontend\dist...
xcopy /E /I /Y "%FRONTEND_DIR%\dist\*" "%DEPLOY_DIR%\frontend\dist\" >nul
cd /d "%SCRIPT_DIR%"
echo Frontend built and copied successfully.
echo.

echo [5/5] Setting up local runtime in DEPLOYMENT...

if not exist "%VENV_DIR%\Scripts\python.exe" (
    echo Creating virtual environment in DEPLOYMENT\venv...
    !SYS_PYTHON! -m venv "%VENV_DIR%"
    if !ERRORLEVEL! NEQ 0 (
        echo ERROR: Failed to create virtual environment.
        pause
        exit /b 1
    )
)

if exist "%WHEELS_DIR%" (
    echo Installing Python packages from offline wheels...
    "%VENV_DIR%\Scripts\pip.exe" install --no-index --find-links="%WHEELS_DIR%" fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz >nul 2>&1
    if !ERRORLEVEL! NEQ 0 (
        echo Offline wheels install had warnings, trying PyPI fallback...
        "%VENV_DIR%\Scripts\pip.exe" install fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz >nul 2>&1
    )
) else (
    echo Installing Python packages from requirements.txt...
    "%VENV_DIR%\Scripts\pip.exe" install -r "%BACKEND_DIR%\requirements.txt" >nul 2>&1
)

copy /Y "%SCRIPT_DIR%scripts\run_local.py" "%DEPLOY_DIR%\run_local.py" >nul
copy /Y "%SCRIPT_DIR%scripts\start.bat" "%DEPLOY_DIR%\start.bat" >nul

if exist "%SCRIPT_DIR%IIS\web.config" (
    copy /Y "%SCRIPT_DIR%IIS\web.config" "%DEPLOY_DIR%\web.config" >nul
)

echo.
echo ========================================================
echo  Deployment Completed Successfully!
echo ========================================================
echo.
echo DEPLOYMENT directory is ready:
echo   - Backend:        %DEPLOY_DIR%\backend
echo   - Database:       %DEPLOY_DIR%\db
echo   - Frontend:       %DEPLOY_DIR%\frontend\dist
echo   - Python Venv:    %DEPLOY_DIR%\venv
echo   - Start Script:   %DEPLOY_DIR%\start.bat
echo.
echo To run locally:
echo   Open DEPLOYMENT\start.bat
echo   The browser will open automatically at: http://127.0.0.1:8000
echo.

if "%~1"=="--no-pause" goto :eof
pause
