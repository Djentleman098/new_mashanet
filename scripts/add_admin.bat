@echo off
REM ========================================================
REM  Mashanet 2.0 - Add Admin User Script
REM ========================================================
chcp 65001 >nul
setlocal enabledelayedexpansion

set "SCRIPT_DIR=%~dp0"
set "ROOT_DIR=%SCRIPT_DIR%..\"
set "PYTHON_EXE="

REM 1. Check virtual environment python in deployment_local
if exist "%ROOT_DIR%deployment_local\venv\Scripts\python.exe" (
    set "PYTHON_EXE=%ROOT_DIR%deployment_local\venv\Scripts\python.exe"
)

REM 2. Check virtual environment in root
if not defined PYTHON_EXE (
    if exist "%ROOT_DIR%venv\Scripts\python.exe" (
        set "PYTHON_EXE=%ROOT_DIR%venv\Scripts\python.exe"
    )
)

REM 3. Check system py launcher
if not defined PYTHON_EXE (
    py -3 -c "import sys" >nul 2>nul
    if !ERRORLEVEL! EQU 0 (
        set "PYTHON_EXE=py -3"
    )
)

REM 4. Check system python
if not defined PYTHON_EXE (
    python -c "import sys" >nul 2>nul
    if !ERRORLEVEL! EQU 0 (
        set "PYTHON_EXE=python"
    )
)

if not defined PYTHON_EXE (
    echo [ERROR] Python not found on this computer.
    echo Please install Python 3.11+ or ensure it is in PATH.
    pause
    exit /b 1
)

REM Run the python script
!PYTHON_EXE! "%SCRIPT_DIR%add_admin.py" %*

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Execution failed with error code %ERRORLEVEL%
)

echo.
pause
