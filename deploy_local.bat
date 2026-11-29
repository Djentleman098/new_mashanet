@echo off
REM Deploy Local Script for Mashanet
REM Creates a complete local deployment at deployment_local/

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
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Python is not installed or not in PATH
    pause
    exit /b 1
)

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed or not in PATH
    pause
    exit /b 1
)

echo Python: python --version
python --version
echo Node.js: node --version
node --version

REM Clean and create deployment directory
echo.
echo [2/9] Preparing deployment directory...

REM Kill any existing uvicorn/python processes from this project that might be locking files
echo Killing any existing uvicorn processes...
taskkill /F /IM python.exe /FI "MODULES eq %DEPLOY_DIR%*" 2>nul
taskkill /F /PID (wmic process where "name='python.exe' and commandline like '%%deployment_local%%'" get processid 2>nul) 2>nul
timeout /t 3 /nobreak >nul

REM Force kill any python.exe processes from deployment_local
powershell -Command "Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*deployment_local*' } | Stop-Process -Force" 2>nul
timeout /t 2 /nobreak >nul

if exist "%DEPLOY_DIR%" (
    echo Removing existing deployment...
    rmdir /s /q "%DEPLOY_DIR%"
    timeout /t 1 /nobreak >nul
)
echo Creating deployment directory...
mkdir "%DEPLOY_DIR%"
mkdir "%DEPLOY_DIR%\frontend"
mkdir "%DEPLOY_DIR%\backend\src"
mkdir "%DEPLOY_DIR%\db"
mkdir "%DEPLOY_DIR%\db\files"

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
echo Frontend build successful.

REM Copy frontend to deployment
echo.
echo [4/9] Copying frontend build...
xcopy /E /I /Y "%FRONTEND_DIR%\dist\*" "%DEPLOY_DIR%\frontend\" >nul
echo Copied frontend files to %DEPLOY_DIR%\frontend

REM Copy backend source
echo.
echo [5/9] Copying backend source...
xcopy /E /I /Y "%BACKEND_DIR%\src\" "%DEPLOY_DIR%\backend\src\" >nul
copy /Y "%BACKEND_DIR%\main.py" "%DEPLOY_DIR%\backend\" >nul
copy /Y "%BACKEND_DIR%\init_db.py" "%DEPLOY_DIR%\backend\" >nul
copy /Y "%BACKEND_DIR%\.env" "%DEPLOY_DIR%\backend\.env" >nul 2>nul

REM Copy database schema
copy /Y "%DB_DIR%\schema.sql" "%DEPLOY_DIR%\db\" >nul
if exist "%DB_DIR%\seed_data.sql" (
    copy /Y "%DB_DIR%\seed_data.sql" "%DEPLOY_DIR%\db\" >nul
)

REM Copy existing database and files (preserves data)
if exist "%DB_DIR%\mashanet.duckdb" (
    copy /Y "%DB_DIR%\mashanet.duckdb" "%DEPLOY_DIR%\db\" >nul
    echo Existing database preserved.
) else (
    echo No existing database. Will initialize on first run.
)

if exist "%FILES_DIR%" (
    xcopy /E /I /Y "%FILES_DIR%\*" "%DEPLOY_DIR%\db\files\" >nul
    echo Existing files preserved.
)

REM Setup Python environment
echo.
echo [6/9] Setting up Python environment...
if not exist "%VENV_DIR%" (
    echo Creating virtual environment...
    python -m venv "%VENV_DIR%"
) else (
    echo Virtual environment already exists.
)

REM Check for wheels
set "WHEELS_DIR=%SCRIPT_DIR%wheels"
if exist "%WHEELS_DIR%" (
    echo Installing from local wheels...
    "%VENV_DIR%\Scripts\python.exe" -m pip install --no-index --find-links="%WHEELS_DIR%" ^
        fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz ^
        >nul 2>&1
) else (
    echo Installing from PyPI...
    "%VENV_DIR%\Scripts\python.exe" -m pip install fastapi uvicorn duckdb ldap3 python-dotenv python-multipart rapidfuzz ^
        >nul 2>&1
)

if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Some packages may not have installed.
)

REM Initialize database if it doesn't exist
echo.
echo [7/9] Initializing database...
if not exist "%DEPLOY_DIR%\db\mashanet.duckdb" (
    if exist "%DEPLOY_DIR%\db\schema.sql" (
        "%VENV_DIR%\Scripts\python.exe" -I "%DEPLOY_DIR%\backend\init_db.py" --admin admin >nul 2>&1
        echo Database initialized with admin user.
    ) else (
        echo WARNING: Schema file not found.
    )
) else (
    echo Database already exists. Preserving data.
)

REM Copy IIS config
echo.
echo [8/9] Copying IIS configuration...
if exist "%SCRIPT_DIR%IIS\web.config" (
    copy /Y "%SCRIPT_DIR%IIS\web.config" "%DEPLOY_DIR%\web.config" >nul
    mkdir "%DEPLOY_DIR%\IIS"
    copy /Y "%SCRIPT_DIR%IIS\web.config" "%DEPLOY_DIR%\IIS\web.config" >nul
)

REM Copy .env.example
echo.
echo [9/9] Creating configuration...
echo DEV_USERNAME=admin > "%DEPLOY_DIR%\backend\.env"
echo AD_SERVER= >> "%DEPLOY_DIR%\backend\.env"
echo AD_DOMAIN= >> "%DEPLOY_DIR%\backend\.env"
echo AD_SERVICE_USER= >> "%DEPLOY_DIR%\backend\.env"
echo AD_SERVICE_PASSWORD= >> "%DEPLOY_DIR%\backend\.env"
echo AD_SEARCH_BASE= >> "%DEPLOY_DIR%\backend\.env"
echo DB_PATH=%DEPLOY_DIR%\db\mashanet.duckdb >> "%DEPLOY_DIR%\backend\.env"
echo FILES_PATH=%DEPLOY_DIR%\db\files >> "%DEPLOY_DIR%\backend\.env"

REM Create start.bat in deployment folder for quick startup
echo.
echo Creating start.bat in deployment folder...
echo @echo off > "%DEPLOY_DIR%\start.bat"
echo cd /d "%%~dp0" >> "%DEPLOY_DIR%\start.bat"
echo call .\venv\Scripts\activate.bat >> "%DEPLOY_DIR%\start.bat"
echo python backend\main.py >> "%DEPLOY_DIR%\start.bat"
echo pause >> "%DEPLOY_DIR%\start.bat"

REM Display deployment summary
echo.
echo ========================================
echo  Deployment Complete
echo ========================================
echo.
echo Deployment created at: %DEPLOY_DIR%
echo.
echo To start the application:
echo   cd %DEPLOY_DIR%
echo   .\venv\Scripts\activate.bat
echo   python backend\main.py
echo.
echo Or simply run:
echo   cd %DEPLOY_DIR%
echo   .\venv\Scripts\activate.bat && python backend\main.py
echo.
echo Or use the quick start script:
echo   cd %DEPLOY_DIR%
echo   start.bat
echo.
echo Application will be available at: http://localhost:8000
echo.
echo NOTE: If you encounter file locking issues, run this first:
echo   powershell -Command "Get-Process python -ErrorAction SilentlyContinue ^| Where-Object { $_.Path -like '*deployment_local*' } ^| Stop-Process -Force"
echo.
pause
