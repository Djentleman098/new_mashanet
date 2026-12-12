@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title משא"נט - שרת מקומי

echo ========================================================
echo  משא"נט - מארז תורתי והנחיות עבודה לסגל משא"ן
echo ========================================================
echo.

REM 1. Check if the local venv works on this computer
set "PYTHON_EXE="
if exist ".\venv\Scripts\python.exe" (
    .\venv\Scripts\python.exe -c "import fastapi, uvicorn, duckdb" >nul 2>&1
    if !ERRORLEVEL! EQU 0 (
        set "PYTHON_EXE=.\venv\Scripts\python.exe"
    )
)

REM 2. If venv is not functional (e.g. copied to another machine or path changed), re-link/rebuild it:
if not defined PYTHON_EXE (
    echo Local virtual environment needs setup on this computer...

    set "SYS_PYTHON="
    py -3 -c "import sys; sys.exit(0)" >nul 2>&1
    if !ERRORLEVEL! EQU 0 (
        set "SYS_PYTHON=py -3"
    ) else (
        py -c "import sys; sys.exit(0)" >nul 2>&1
        if !ERRORLEVEL! EQU 0 (
            set "SYS_PYTHON=py"
        ) else (
            python -c "import sys; sys.exit(0)" >nul 2>&1
            if !ERRORLEVEL! EQU 0 (
                set "SYS_PYTHON=python"
            ) else (
                if exist "%LOCALAPPDATA%\Python\bin\python.exe" (
                    set "SYS_PYTHON=%LOCALAPPDATA%\Python\bin\python.exe"
                )
            )
        )
    )

    if not defined SYS_PYTHON (
        echo.
        echo ERROR: Python is not found on this computer.
        echo Please install Python 3.11+ and ensure it is in PATH.
        echo.
        pause
        exit /b 1
    )

    echo Setting up Python virtual environment...
    if exist ".\venv" (
        rmdir /s /q ".\venv" >nul 2>&1
    )
    !SYS_PYTHON! -m venv ".\venv"
    if !ERRORLEVEL! NEQ 0 (
        echo ERROR: Failed to create virtual environment with !SYS_PYTHON!.
        pause
        exit /b 1
    )

    set "PYTHON_EXE=.\venv\Scripts\python.exe"
    echo Installing dependencies...
    if exist ".\wheels" (
        echo Installing from local offline wheels...
        "!PYTHON_EXE!" -m pip install --no-index --find-links=.\wheels fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz
        if !ERRORLEVEL! NEQ 0 (
            echo Offline wheel mismatch detected. Attempting online package install fallback...
            "!PYTHON_EXE!" -m pip install fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz
        )
    ) else (
        echo Installing from package index...
        "!PYTHON_EXE!" -m pip install fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz
    )

    if !ERRORLEVEL! NEQ 0 (
        echo.
        echo ERROR: Dependency installation failed.
        echo Please ensure an internet connection is available or matching wheels are present.
        echo.
        pause
        exit /b 1
    )
    echo Virtual environment configured successfully.
)

REM 3. Check / validate database
if exist ".\backend\init_db.py" (
    if not exist ".\db\mashanet.duckdb" (
        echo Initializing fresh database...
        "!PYTHON_EXE!" backend\init_db.py --admin admin --seed
    ) else (
        "!PYTHON_EXE!" backend\init_db.py --validate >nul 2>&1
        if !ERRORLEVEL! NEQ 0 (
            echo Updating database schema...
            "!PYTHON_EXE!" backend\init_db.py --admin admin
        )
    )
)

echo.
echo Application will be available at: http://localhost:8000
echo (Keep this window open while using the application)
echo.

REM Open browser after short delay
start "" http://localhost:8000

REM Start the server
"!PYTHON_EXE!" backend\main.py

if !ERRORLEVEL! NEQ 0 (
    echo.
    echo Server terminated with code !ERRORLEVEL!.
    pause
)
