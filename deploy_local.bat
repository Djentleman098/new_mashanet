@echo off
REM Deploy Local Script for Mashanet
REM Updates deployment at deployment_local/ while preserving data

setlocal enabledelayedexpansion

echo ========================================
echo  Mashanet Local Deployment
echo ========================================
echo.

REM Configuration
set "SCRIPT_DIR=%~dp0"
set "FRONTEND_DIR=%SCRIPT_DIR%frontend"
set "BACKEND_DIR=%SCRIPT_DIR%backend"
set "DB_DIR=%SCRIPT_DIR%db"
set "FILES_DIR=%DB_DIR%\files"
set "DEPLOY_DIR=%SCRIPT_DIR%deployment_local"
set "VENV_DIR=%DEPLOY_DIR%\venv"

REM Check prerequisites
echo [1/9] Checking prerequisites...

REM Detect working Python command (avoiding WindowsApps 0-byte store stub)
set "SYS_PYTHON="

REM 1. Check py -3 or py launcher
py -3 -c "import sys; sys.exit(0)" >nul 2>nul
if !ERRORLEVEL! EQU 0 (
    set "SYS_PYTHON=py -3"
) else (
    py -c "import sys; sys.exit(0)" >nul 2>nul
    if !ERRORLEVEL! EQU 0 (
        set "SYS_PYTHON=py"
    )
)

REM 2. Check python command in PATH
if not defined SYS_PYTHON (
    python -c "import sys; sys.exit(0)" >nul 2>nul
    if !ERRORLEVEL! EQU 0 (
        set "SYS_PYTHON=python"
    )
)

REM 3. Check AppData\Local\Python\bin
if not defined SYS_PYTHON (
    if exist "%LOCALAPPDATA%\Python\bin\python.exe" (
        "%LOCALAPPDATA%\Python\bin\python.exe" -c "import sys; sys.exit(0)" >nul 2>nul
        if !ERRORLEVEL! EQU 0 (
            set "SYS_PYTHON=%LOCALAPPDATA%\Python\bin\python.exe"
        )
    )
)

REM 4. Check AppData\Local\Programs\Python
if not defined SYS_PYTHON (
    for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python*") do (
        if not defined SYS_PYTHON if exist "%%~D\python.exe" (
            "%%~D\python.exe" -c "import sys; sys.exit(0)" >nul 2>nul
            if !ERRORLEVEL! EQU 0 set "SYS_PYTHON=%%~D\python.exe"
        )
    )
)

REM 5. Check Program Files
if not defined SYS_PYTHON (
    for /d %%D in ("%ProgramFiles%\Python*") do (
        if not defined SYS_PYTHON if exist "%%~D\python.exe" (
            "%%~D\python.exe" -c "import sys; sys.exit(0)" >nul 2>nul
            if !ERRORLEVEL! EQU 0 set "SYS_PYTHON=%%~D\python.exe"
        )
    )
)

REM 6. Fallback to existing backend\venv
if not defined SYS_PYTHON (
    if exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
        set "SYS_PYTHON=%BACKEND_DIR%\venv\Scripts\python.exe"
    )
)

if not defined SYS_PYTHON (
    echo ERROR: Python is not installed or not working
    pause
    exit /b 1
)

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed or not in PATH
    pause
    exit /b 1
)

echo Python interpreter: !SYS_PYTHON!
!SYS_PYTHON! --version
echo Node.js: node --version
node --version

REM Clean and create deployment directory
echo.
echo [2/9] Preparing deployment directory...

REM Kill any existing uvicorn/python processes
echo Killing any existing uvicorn processes...
taskkill /F /IM python.exe /FI "MODULES eq %DEPLOY_DIR%*" 2>nul
taskkill /F /PID (wmic process where "name='python.exe' and commandline like '%%deployment_local%%'" get processid 2>nul) 2>nul
timeout /t 3 /nobreak >nul

REM Force kill any python.exe processes from deployment_local
powershell -Command "Get-Process python -ErrorAction SilentlyContinue ^| Where-Object { $_.Path -like '*deployment_local*' } | Stop-Process -Force" 2>nul
timeout /t 2 /nobreak >nul

if exist "%DEPLOY_DIR%" (
    echo Updating existing deployment...
) else (
    echo Creating new deployment directory...
    mkdir "%DEPLOY_DIR%"
    mkdir "%DEPLOY_DIR%\frontend"
    mkdir "%DEPLOY_DIR%\backend\src"
    mkdir "%DEPLOY_DIR%\db"
    mkdir "%DEPLOY_DIR%\db\files"
)

REM Build frontend
echo.
echo [3/9] Building React frontend...
cd /d "%FRONTEND_DIR%"

if exist "node_modules" (
    echo Frontend dependencies already installed.
) else (
    echo Installing frontend dependencies...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo ERROR: Frontend dependency installation failed
        pause
        exit /b 1
    )
)

echo Running npm run build...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Frontend build failed. Check for build errors above.
    pause
    exit /b 1
)

REM Verify frontend build
if not exist "%FRONTEND_DIR%\dist\index.html" (
    echo ERROR: Frontend build did not produce index.html
    pause
    exit /b 1
)
cd /d "%SCRIPT_DIR%"
echo Frontend build successful.

REM Copy frontend to deployment
echo.
echo [4/9] Copying frontend build...
xcopy /E /I /Y "%FRONTEND_DIR%\dist\*" "%DEPLOY_DIR%\frontend\" >nul
echo Copied frontend files to %DEPLOY_DIR%\frontend

REM Ensure dedicated heritage assets folder exists and is preserved
if not exist "%DEPLOY_DIR%\frontend\assets\moreshet" (
    mkdir "%DEPLOY_DIR%\frontend\assets\moreshet"
)
if exist "%FRONTEND_DIR%\public\assets\moreshet" (
    xcopy /E /I /Y /D "%FRONTEND_DIR%\public\assets\moreshet\*" "%DEPLOY_DIR%\frontend\assets\moreshet\" >nul
)

REM Copy backend source
echo.
echo [5/9] Copying backend source...
xcopy /E /I /Y "%BACKEND_DIR%\src\" "%DEPLOY_DIR%\backend\src\" >nul
copy /Y "%BACKEND_DIR%\main.py" "%DEPLOY_DIR%\backend\" >nul
copy /Y "%BACKEND_DIR%\init_db.py" "%DEPLOY_DIR%\backend\" >nul

REM Copy database schema
copy /Y "%DB_DIR%\schema.sql" "%DEPLOY_DIR%\db\" >nul
if exist "%DB_DIR%\seed_data.sql" (
    copy /Y "%DB_DIR%\seed_data.sql" "%DEPLOY_DIR%\db\" >nul
)

REM Preserve files directory
if not exist "%DEPLOY_DIR%\db\files" (
    mkdir "%DEPLOY_DIR%\db\files"
    if exist "%FILES_DIR%" (
        xcopy /E /I /Y "%FILES_DIR%\*" "%DEPLOY_DIR%\db\files\" >nul
    )
) else (
    echo Existing uploaded files preserved.
)

REM Setup Python environment
echo.
echo [6/9] Setting up Python environment...
if not exist "%VENV_DIR%\Scripts\python.exe" (
    echo Creating virtual environment...
    if exist "%VENV_DIR%" rmdir /s /q "%VENV_DIR%" >nul 2>nul
    !SYS_PYTHON! -m venv "%VENV_DIR%"
) else (
    echo Virtual environment already exists.
)

REM If venv creation failed, fallback to copying existing venv from backend\venv
if not exist "%VENV_DIR%\Scripts\python.exe" (
    if exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
        echo Copying working pre-existing venv from backend\venv...
        xcopy /E /I /Y "%BACKEND_DIR%\venv\*" "%VENV_DIR%\" >nul
    )
)

if not exist "%VENV_DIR%\Scripts\python.exe" (
    echo ERROR: Python virtual environment executable not found at "%VENV_DIR%\Scripts\python.exe"
    pause
    exit /b 1
)

REM Check for wheels
set "WHEELS_DIR=%SCRIPT_DIR%wheels"
if exist "%WHEELS_DIR%" (
    echo Installing from local wheels...
    if not exist "%DEPLOY_DIR%\wheels" mkdir "%DEPLOY_DIR%\wheels"
    xcopy /E /I /Y "%WHEELS_DIR%\*" "%DEPLOY_DIR%\wheels\" >nul
    "%VENV_DIR%\Scripts\python.exe" -m pip install --no-index --find-links="%WHEELS_DIR%" ^
        fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz ^
        2>&1
    if !ERRORLEVEL! NEQ 0 (
        echo Offline wheel install had warnings, attempting PyPI install...
        "%VENV_DIR%\Scripts\python.exe" -m pip install fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz 2>&1
    )
) else (
    echo Installing from PyPI...
    "%VENV_DIR%\Scripts\python.exe" -m pip install fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz ^
        2>&1
)

if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Some packages may not have installed.
    pause
)

REM Copy IIS config
echo.
echo [7/9] Copying IIS configuration...
if exist "%SCRIPT_DIR%IIS\web.config" (
    copy /Y "%SCRIPT_DIR%IIS\web.config" "%DEPLOY_DIR%\web.config" >nul
    mkdir "%DEPLOY_DIR%\IIS"
    copy /Y "%SCRIPT_DIR%IIS\web.config" "%DEPLOY_DIR%\IIS\web.config" >nul
)

REM Create .env file if it doesn't exist
echo.
echo [8/9] Creating configuration...
if not exist "%DEPLOY_DIR%\backend\.env" (
    (
    echo DEV_USERNAME=admin
    echo AD_SERVER=
    echo AD_DOMAIN=
    echo AD_SERVICE_USER=
    echo AD_SERVICE_PASSWORD=
    echo AD_SEARCH_BASE=
    echo DB_PATH=db/mashanet.duckdb
    echo FILES_PATH=db/files
    ) > "%DEPLOY_DIR%\backend\.env"
    echo Created new .env file with default settings.
) else (
    echo .env file already exists. Preserving existing settings.
)

REM Initialize database if not present or validate if exists
echo.
echo [9/9] Initializing database...
set "DEPLOY_DB_FILE=%DEPLOY_DIR%\db\mashanet.duckdb"

if not exist "%DEPLOY_DB_FILE%" (
    echo Creating fresh database with all tables from schema.sql...
    "%VENV_DIR%\Scripts\python.exe" -I "%DEPLOY_DIR%\backend\init_db.py" --admin admin --seed
    if !ERRORLEVEL! NEQ 0 (
        echo ERROR: Database initialization failed. Deployment incomplete.
        pause
        exit /b 1
    )
    echo Database initialized successfully.
) else (
    echo Validating existing database...
    "%VENV_DIR%\Scripts\python.exe" -I "%DEPLOY_DIR%\backend\init_db.py" --validate
    if !ERRORLEVEL! NEQ 0 (
        echo.
        echo ERROR: Database validation failed. The database is incomplete or corrupted.
        pause
        exit /b 1
    )
    echo Database validation passed. Existing database preserved.
)

REM Create start.bat
echo.
echo Copying start.bat to deployment folder...
if exist "%SCRIPT_DIR%scripts\start.bat" (
    copy /Y "%SCRIPT_DIR%scripts\start.bat" "%DEPLOY_DIR%\start.bat" >nul
) else (
    (
    echo @echo off
    echo cd /d "%%~dp0"
    echo if exist ".\venv\Scripts\python.exe" (
    echo     .\venv\Scripts\python.exe backend\main.py
    echo ^) else (
    echo     python backend\main.py
    echo ^)
    echo pause
    ) > "%DEPLOY_DIR%\start.bat"
)

REM Display deployment summary
echo.
echo ========================================
echo  Deployment Complete
echo ========================================
echo.
echo Deployment located at: %DEPLOY_DIR%
echo.
echo To start the application:
echo   cd %DEPLOY_DIR%
echo   .\venv\Scripts\activate.bat
echo   python backend\main.py
echo.
echo Or simply run:
echo   cd %DEPLOY_DIR%
echo   .\venv\Scripts\activate.bat ^&^& python backend\main.py
echo.
echo Or use the quick start script:
echo   cd %DEPLOY_DIR%
echo   start.bat
echo.
echo Application will be available at: http://localhost:8000
echo.
echo NOTE: If you encounter file locking issues, stop the backend first (Ctrl+C),
echo   then run: powershell -Command "Get-Process python -ErrorAction SilentlyContinue ^| Where-Object { $_.Path -like '*deployment_local*' } ^| Stop-Process -Force"
echo.
pause
