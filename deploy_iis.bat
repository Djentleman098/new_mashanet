@echo off
REM Deploy IIS Script for Mashanet
REM Creates a complete IIS deployment at deployment_iis/

setlocal enabledelayedexpansion

echo ========================================
echo  Mashanet IIS Deployment
echo ========================================
echo.

REM Configuration
set "SCRIPT_DIR=%~dp0"
set "FRONTEND_DIR=%SCRIPT_DIR%frontend"
set "BACKEND_DIR=%SCRIPT_DIR%backend"
set "DB_DIR=%SCRIPT_DIR%db"
set "FILES_DIR=%DB_DIR%\files"
set "DEPLOY_DIR=%SCRIPT_DIR%deployment_iis"
set "VENV_DIR=%DEPLOY_DIR%\venv"

REM Check prerequisites
echo [1/10] Checking prerequisites...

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

REM Check IIS availability
echo.
echo Checking IIS availability...
where inetmgr >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo NOTE: IIS management tools not found.
    echo Manual IIS configuration will be required.
)

REM Clean and create deployment directory
echo.
echo [2/10] Preparing deployment directory...

REM Kill any existing uvicorn processes
echo Killing any existing uvicorn processes...
taskkill /F /IM python.exe /FI "WINDOWTITLE eq uvicorn*" 2>nul
timeout /t 2 /nobreak >nul

if exist "%DEPLOY_DIR%" (
    echo Removing existing deployment...
    rmdir /s /q "%DEPLOY_DIR%"
)
mkdir "%DEPLOY_DIR%"
mkdir "%DEPLOY_DIR%\frontend"
mkdir "%DEPLOY_DIR%\backend\src"
mkdir "%DEPLOY_DIR%\db"
mkdir "%DEPLOY_DIR%\db\files"

REM Build frontend
echo.
echo [3/10] Building React frontend...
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
echo [4/10] Copying frontend build...
xcopy /E /I /Y "%FRONTEND_DIR%\dist\*" "%DEPLOY_DIR%\frontend\" >nul
echo Copied frontend files to %DEPLOY_DIR%\frontend

REM Copy backend source
echo.
echo [5/10] Copying backend source...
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
) else (
    echo Existing production files preserved.
)

REM Setup Python environment
echo.
echo [6/10] Setting up Python environment...
if not exist "%VENV_DIR%\Scripts\python.exe" (
    echo Creating virtual environment...
    if exist "%VENV_DIR%" rmdir /s /q "%VENV_DIR%" >nul 2>nul
    !SYS_PYTHON! -m venv "%VENV_DIR%"
)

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

call "%VENV_DIR%\Scripts\activate.bat"

REM Check for wheels
set "WHEELS_DIR=%SCRIPT_DIR%wheels"
if exist "%WHEELS_DIR%" (
    echo Installing from local wheels...
    if not exist "%DEPLOY_DIR%\wheels" mkdir "%DEPLOY_DIR%\wheels"
    xcopy /E /I /Y "%WHEELS_DIR%\*" "%DEPLOY_DIR%\wheels\" >nul
    pip install --no-index --find-links="%WHEELS_DIR%" ^
        fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz ^
        2>&1
) else (
    echo Installing from PyPI...
    pip install fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz ^
        2>&1
)

REM Create production .env file if it doesn't exist
if not exist "%DEPLOY_DIR%\backend\.env" (
    (
    echo DEV_USERNAME=
    echo AD_SERVER=
    echo AD_DOMAIN=
    echo AD_SERVICE_USER=
    echo AD_SERVICE_PASSWORD=
    echo AD_SEARCH_BASE=
    echo DB_PATH=db/mashanet.duckdb
    echo FILES_PATH=db/files
    ) > "%DEPLOY_DIR%\backend\.env"
    echo Created production .env configuration.
) else (
    echo Production .env already exists. Preserving configuration.
)

REM Initialize database
echo.
echo [7/10] Initializing database...
set "DEPLOY_DB_FILE=%DEPLOY_DIR%\db\mashanet.duckdb"

if not exist "%DEPLOY_DB_FILE%" (
    echo Initializing production database with schema...
    "%VENV_DIR%\Scripts\python.exe" -I "%DEPLOY_DIR%\backend\init_db.py"
    if !ERRORLEVEL! NEQ 0 (
        echo ERROR: Database initialization failed.
        pause
        exit /b 1
    )
    echo Database initialized successfully.
) else (
    echo Validating existing production database...
    "%VENV_DIR%\Scripts\python.exe" -I "%DEPLOY_DIR%\backend\init_db.py" --validate
    if !ERRORLEVEL! NEQ 0 (
        echo ERROR: Database validation failed.
        pause
        exit /b 1
    )
    echo Database validation passed. Production database preserved.
)

REM Create IIS configuration
echo.
echo [8/10] Creating IIS configuration...
mkdir "%DEPLOY_DIR%\IIS"
copy /Y "%SCRIPT_DIR%IIS\web.config" "%DEPLOY_DIR%\web.config" >nul
copy /Y "%SCRIPT_DIR%IIS\web.config" "%DEPLOY_DIR%\IIS\web.config" >nul

REM Create start script for production
echo.
echo [9/10] Creating startup scripts...
(
echo @echo off
echo cd /d "%%~dp0"
echo call .\venv\Scripts\activate.bat
echo python backend\main.py
echo pause
) > "%DEPLOY_DIR%\start_backend.bat"

(
echo @echo off
echo cd /d "%%~dp0"
echo call .\venv\Scripts\activate.bat
echo pip install fastapi uvicorn duckdb python-dotenv python-multipart rapidfuzz
echo pause
) > "%DEPLOY_DIR%\install.bat"

REM Create deployment README
echo.
echo [10/10] Creating documentation...
echo # Mashanet IIS Deployment > "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo ## Deployment Information >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo This directory contains the complete deployment package for IIS. >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo ## Prerequisites >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo 1. IIS with Windows Authentication enabled >> "%DEPLOY_DIR%\README.md"
echo 2. URL Rewrite module installed >> "%DEPLOY_DIR%\README.md"
echo 3. .NET Framework 4.6+ >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo ## IIS Configuration >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo 1. Open IIS Manager >> "%DEPLOY_DIR%\README.md"
echo 2. Create a new website >> "%DEPLOY_DIR%\README.md"
echo 3. Set physical path to: %DEPLOY_DIR%\frontend >> "%DEPLOY_DIR%\README.md"
echo 4. Enable Windows Authentication (enable) and Anonymous Authentication (disable) >> "%DEPLOY_DIR%\README.md"
echo 5. Copy web.config to website root >> "%DEPLOY_DIR%\README.md"
echo 6. Start backend: start_backend.bat >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo ## Production Updates >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo To update an existing IIS deployment: >> "%DEPLOY_DIR%\README.md"
echo 1. Stop the backend (Ctrl+C) >> "%DEPLOY_DIR%\README.md"
echo 2. Backup the db/ directory >> "%DEPLOY_DIR%\README.md"
echo 3. Replace frontend/, backend/ and venv/ with new versions >> "%DEPLOY_DIR%\README.md"
echo 4. Run install.bat to update dependencies >> "%DEPLOY_DIR%\README.md"
echo 5. Start the backend again >> "%DEPLOY_DIR%\README.md"
echo. >> "%DEPLOY_DIR%\README.md"
echo IMPORTANT: Do not overwrite db/mashanet.duckdb or db/files/ >> "%DEPLOY_DIR%\README.md"

REM Display deployment summary
echo.
echo ========================================
echo  IIS Deployment Complete
echo ========================================
echo.
echo Deployment created at: %DEPLOY_DIR%
echo.
echo To deploy to Windows Server:
echo 1. Copy the entire %DEPLOY_DIR% directory to the server
echo 2. Configure IIS (see README.md in deployment)
echo 3. Run start_backend.bat to start the FastAPI backend
echo 4. Visit http://localhost in your browser
echo.
echo For IIS configuration help, see: %DEPLOY_DIR%\README.md
echo.
pause
