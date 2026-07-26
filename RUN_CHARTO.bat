@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"

set "CHARTO_ROOT=%CD%"
set "PORTABLE_ARCHIVE=%CHARTO_ROOT%\..\Charto_Designer_Portable_Source.zip"
set "DATABASE_BACKUP=%CHARTO_ROOT%\..\Charto_Designer_Database_Backup.sql"
set "CHARTO_COMMAND_MODE="

title Charto Designer Launcher

if not "%~1"=="" set "CHARTO_COMMAND_MODE=1"
if /i "%~1"=="package" if not "%~2"=="" set "PORTABLE_ARCHIVE=%~f2"
if /i "%~1"=="backup" if not "%~2"=="" set "DATABASE_BACKUP=%~f2"
if /i "%~1"=="start" goto start_app
if /i "%~1"=="package" goto create_portable
if /i "%~1"=="backup" goto backup_database
if /i "%~1"=="stop" goto stop_database
if /i "%~1"=="guide" goto open_guide
if /i "%~1"=="exit" goto end

:menu
cls
echo.
echo  ================================================================
echo                       CHARTO DESIGNER
echo  ================================================================
echo.
echo   [1] Set up if needed and start Charto Designer
echo   [2] Create the small portable source ZIP
echo   [3] Back up the local PostgreSQL data
echo   [4] Stop the local PostgreSQL service
echo   [5] Open the transfer and folder guide
echo   [6] Exit
echo.
set "CHARTO_CHOICE="
set /p "CHARTO_CHOICE=Choose an option [1-6]: "

if "%CHARTO_CHOICE%"=="1" goto start_app
if "%CHARTO_CHOICE%"=="2" goto create_portable
if "%CHARTO_CHOICE%"=="3" goto backup_database
if "%CHARTO_CHOICE%"=="4" goto stop_database
if "%CHARTO_CHOICE%"=="5" goto open_guide
if "%CHARTO_CHOICE%"=="6" goto end

echo.
echo Invalid choice.
pause
goto menu

:start_app
cls
echo.
echo [Charto] Checking this computer...
call :check_prerequisites
if errorlevel 1 goto failed

if not exist ".env" (
  echo [Charto] Creating .env from .env.example...
  copy /y ".env.example" ".env" >nul
  echo [Charto] Review .env later if you want to connect real Supabase login.
)
call :load_environment

if not exist "node_modules\.pnpm" (
  echo [Charto] Installing JavaScript packages. This is only needed once...
  call corepack pnpm install --frozen-lockfile
  if errorlevel 1 goto failed
)

if not exist ".venv\Scripts\python.exe" (
  echo [Charto] Creating the Python 3.13 virtual environment...
  call %CHARTO_PYTHON% -m venv ".venv"
  if errorlevel 1 goto failed
)

if not exist ".venv\Scripts\charto-check-database.exe" (
  echo [Charto] Installing Python packages. This is only needed once...
  ".venv\Scripts\python.exe" -m pip install -e "./services/python-api[dev]"
  if errorlevel 1 goto failed
)

if not exist "packages\chart-core\dist\index.js" (
  echo [Charto] Building the shared application packages...
  call corepack pnpm turbo run build --filter=@charto/contracts --filter=@charto/chart-core --filter=@charto/design-system --filter=@charto/editor-state --filter=@charto/template-core --filter=@charto/test-fixtures
  if errorlevel 1 goto failed
)

echo [Charto] Starting PostgreSQL with Docker...
docker compose up -d --wait
if errorlevel 1 (
  echo.
  echo Docker could not start PostgreSQL.
  echo Open Docker Desktop, wait until it says it is running, then try again.
  goto failed
)

echo [Charto] Applying database migrations...
".venv\Scripts\python.exe" -m alembic -c "database\alembic.ini" upgrade head
if errorlevel 1 goto failed

echo [Charto] Starting the backend and frontend in separate windows...
start "Charto Designer API" cmd /k "cd /d ""%CHARTO_ROOT%"" && call "".venv\Scripts\activate.bat"" && call corepack pnpm dev:api"
start "Charto Designer Web" cmd /k "cd /d ""%CHARTO_ROOT%"" && call corepack pnpm dev:web"

echo [Charto] Waiting briefly for the applications to start...
timeout /t 7 /nobreak >nul
if not defined CHARTO_NO_OPEN (
  start "" "http://localhost:3000"
  start "" "http://localhost:8000/docs"
)

echo.
echo Charto Designer is starting.
echo.
echo Frontend:  http://localhost:3000
echo API docs: http://localhost:8000/docs
echo.
echo Keep the two Charto command windows open while using the app.
echo Close those two windows when you want to stop the frontend and backend.
echo.
if defined CHARTO_COMMAND_MODE goto end
pause
goto menu

:create_portable
cls
echo.
echo [Charto] Creating a portable source archive...
echo.
echo This archive excludes:
echo   .turbo, .venv, .pnpm-store, node_modules, .next, dist,
echo   caches, local logs, uploads, .env secrets, and Git history.
echo.
where tar.exe >nul 2>&1
if errorlevel 1 (
  echo Windows tar.exe was not found.
  echo Use the folder selections documented in CHARTO_TRANSFER_GUIDE.html.
  goto failed
)

where git.exe >nul 2>&1
if errorlevel 1 (
  echo Git was not found. Install Git for Windows, then try again.
  goto failed
)

if not exist ".git" (
  echo This folder is not a Git working copy, so the safe source list cannot be built.
  goto failed
)

if not exist ".local" mkdir ".local"
set "PACKAGE_MANIFEST=.local\charto-portable-files-%RANDOM%.txt"
git ls-files --cached --others --exclude-standard --deduplicate > "%PACKAGE_MANIFEST%"
if errorlevel 1 (
  if exist "%PACKAGE_MANIFEST%" del /q "%PACKAGE_MANIFEST%"
  goto failed
)

if exist "%PORTABLE_ARCHIVE%" del /q "%PORTABLE_ARCHIVE%"
tar.exe -a -c -f "%PORTABLE_ARCHIVE%" -T "%PACKAGE_MANIFEST%"
set "PACKAGE_RESULT=%ERRORLEVEL%"
del /q "%PACKAGE_MANIFEST%"
if not "%PACKAGE_RESULT%"=="0" goto failed

echo.
echo Portable source ZIP created:
echo %PORTABLE_ARCHIVE%
echo.
echo Copy this one ZIP to the other PC.
echo If you need existing projects/data too, also run menu option 3.
echo.
if not defined CHARTO_NO_OPEN explorer.exe /select,"%PORTABLE_ARCHIVE%"
if defined CHARTO_COMMAND_MODE goto end
pause
goto menu

:backup_database
cls
echo.
call :check_docker
if errorlevel 1 goto failed
if not exist ".env" copy /y ".env.example" ".env" >nul
call :load_environment
if not defined POSTGRES_USER set "POSTGRES_USER=charto"
if not defined POSTGRES_DB set "POSTGRES_DB=charto"

echo [Charto] Ensuring PostgreSQL is running...
docker compose up -d --wait
if errorlevel 1 goto failed

echo [Charto] Exporting the local database...
docker compose exec -T postgres pg_dump -U "%POSTGRES_USER%" -d "%POSTGRES_DB%" --clean --if-exists > "%DATABASE_BACKUP%"
if errorlevel 1 goto failed

echo.
echo Database backup created:
echo %DATABASE_BACKUP%
echo.
echo Copy this SQL file with the portable source ZIP if you need current data.
echo The source ZIP by itself starts with a clean database on the new PC.
echo.
if not defined CHARTO_NO_OPEN explorer.exe /select,"%DATABASE_BACKUP%"
if defined CHARTO_COMMAND_MODE goto end
pause
goto menu

:stop_database
cls
echo.
call :check_docker
if errorlevel 1 goto failed
echo [Charto] Stopping PostgreSQL without deleting its data...
docker compose down
if errorlevel 1 goto failed
echo.
echo PostgreSQL stopped. Its Docker volume was preserved.
if defined CHARTO_COMMAND_MODE goto end
pause
goto menu

:open_guide
if exist "CHARTO_TRANSFER_GUIDE.html" (
  if not defined CHARTO_NO_OPEN start "" "CHARTO_TRANSFER_GUIDE.html"
) else (
  echo CHARTO_TRANSFER_GUIDE.html was not found beside this launcher.
  if defined CHARTO_COMMAND_MODE exit /b 1
  pause
)
if defined CHARTO_COMMAND_MODE goto end
goto menu

:check_prerequisites
where node.exe >nul 2>&1
if errorlevel 1 (
  echo [Missing] Node.js 24 or newer.
  echo Install it from https://nodejs.org/
  exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
  echo [Update required] Charto needs Node.js 24 or newer.
  exit /b 1
)

where corepack.cmd >nul 2>&1
if errorlevel 1 (
  echo [Missing] Corepack was not found with Node.js.
  exit /b 1
)

set "CHARTO_PYTHON="
py -3.13 -c "import sys; raise SystemExit(0 if sys.version_info[:2] == (3, 13) else 1)" >nul 2>&1
if not errorlevel 1 set "CHARTO_PYTHON=py -3.13"
if not defined CHARTO_PYTHON (
  python -c "import sys; raise SystemExit(0 if sys.version_info[:2] == (3, 13) else 1)" >nul 2>&1
  if not errorlevel 1 set "CHARTO_PYTHON=python"
)
if not defined CHARTO_PYTHON (
  echo [Missing] Python 3.13.
  echo Install Python 3.13 from https://www.python.org/downloads/
  exit /b 1
)

call :check_docker
if errorlevel 1 exit /b 1
exit /b 0

:check_docker
where docker.exe >nul 2>&1
if errorlevel 1 (
  echo [Missing] Docker Desktop.
  echo Install it from https://www.docker.com/products/docker-desktop/
  exit /b 1
)
docker info >nul 2>&1
if errorlevel 1 (
  echo [Not running] Open Docker Desktop and wait until it is ready.
  exit /b 1
)
exit /b 0

:load_environment
if not exist ".env" exit /b 0
for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
  if not "%%A"=="" set "%%A=%%B"
)
exit /b 0

:failed
echo.
echo Charto Designer could not complete that action.
echo Read the message above and CHARTO_TRANSFER_GUIDE.html, then try again.
echo.
if defined CHARTO_COMMAND_MODE (
  endlocal
  exit /b 1
)
pause
goto menu

:end
endlocal
exit /b 0
