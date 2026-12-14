@echo off
REM ===========================================================================
REM  CMMS - System Requirements Checker
REM  Tose Peyvand Industrial Co. - Maintenance Management System
REM
REM  English text only: the Windows console renders Persian text broken.
REM ===========================================================================
title CMMS - System Requirements Check
chcp 437 > nul 2>&1
cd /d "%~dp0\.."

setlocal

echo.
echo ===========================================================================
echo   CMMS - SYSTEM REQUIREMENTS CHECK
echo   Tose Peyvand Industrial Co.
echo ===========================================================================
echo.

REM ---- 1. Windows version -------------------------------------------------
set WINOK=0
ver > nul 2>&1
for /f "tokens=2 delims=." %%a in ('ver') do set WINVER=%%a
if not "%WINVER%"=="" set WINOK=1
if "%WINOK%"=="1" (
  echo  [ OK ] Operating system: Windows
) else (
  echo  [FAIL] Cannot detect Windows version - this must be a Windows PC.
)

REM ---- 2. 64-bit architecture --------------------------------------------
if exist "%SystemRoot%\SysWOW64" (
  echo  [ OK ] 64-bit operating system detected.
  goto :archdone
)
echo.
echo  [WARN] This appears to be a 32-bit system.
echo         The server needs 64-bit Windows 7 SP1 or newer.
:archdone
echo.

REM ---- 3. Required files -------------------------------------------------
set FILESOK=0
if exist "CMMS-Plant-Server.exe" (
  if exist "web\dist\index.html" (
    set FILESOK=1
  )
)
if "%FILESOK%"=="1" (
  echo  [ OK ] Application files found.
) else (
  echo  [FAIL] Application files are incomplete.
  echo         Expected: CMMS-Plant-Server.exe  and  web\dist\index.html
  echo         Copy the WHOLE install folder, not just single files.
)
echo.

REM ---- 4. Nothing external is required -----------------------------------
echo  [ OK ] Node.js      : NOT required
echo  [ OK ] .NET         : NOT required
echo  [ OK ] Visual C++   : NOT required
echo  [ OK ] Any database : NOT required
echo  [ OK ] Internet     : NOT required
echo.

REM ---- 5. Port 8080 availability -----------------------------------------
echo  Checking port 8080 ...
set PORTBUSY=0
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do set PORTBUSY=1
if "%PORTBUSY%"=="1" (
  echo.
  echo  [WARN] Port 8080 is currently in use.
  echo         If the server does not start, close any running copy first.
) else (
  echo  [ OK ] Port 8080 is free.
)
echo.

REM ---- 6. Local IP addresses ---------------------------------------------
echo  Network addresses for other plant computers:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
  for /f "tokens=* delims= " %%b in ("%%a") do echo     http://%%b:8080
)
echo.

REM ---- Summary -----------------------------------------------------------
echo ===========================================================================
if "%FILESOK%"=="1" (
  echo   RESULT: Ready to run.
  echo   Double-click the start-server file in the parent folder to launch.
) else (
  echo   RESULT: NOT ready - installation is incomplete.
)
echo ===========================================================================
echo.
pause
