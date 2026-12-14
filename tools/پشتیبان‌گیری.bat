@echo off
REM ===========================================================================
REM  CMMS - Data Backup Tool
REM  Tose Peyvand Industrial Co.
REM
REM  Copies the data folder to a dated backup. Run this weekly.
REM ===========================================================================
title CMMS - Backup
chcp 437 > nul 2>&1
cd /d "%~dp0\.."

setlocal
REM %DATE% follows the machine locale, so slicing it produces garbage on a
REM differently-configured PC. wmic is removed on recent Windows, so ask
REM PowerShell for a sortable YYYYMMDD-HHMM stamp.
set "LDT="
for /f "usebackq delims=" %%a in (`powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmm" 2^>nul`) do set "LDT=%%a"
if not defined LDT set "LDT=backup"
set BACKUP=backups\%LDT%

echo.
echo ===========================================================================
echo   CMMS - BACKUP TOOL
echo ===========================================================================
echo.

if not exist "data" (
  echo  [FAIL] No data folder found.
  echo         Start the server at least once before making a backup.
  echo.
  pause
  exit /b 1
)

if not exist "backups" mkdir "backups"
if not exist "%BACKUP%" mkdir "%BACKUP%"

copy "data\*.json" "%BACKUP%\" > nul 2>&1

echo  [ OK ] Backup written to:  %BACKUP%
echo.
echo   Back up files in that folder:
for %%f in ("%BACKUP%\*.json") do echo     %%~nxf
echo.
echo   Keep this copy on a USB drive or a shared folder.
echo.
pause
