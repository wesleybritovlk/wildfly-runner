@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "SOURCE_DIR=%SCRIPT_DIR%.."
if exist "%SCRIPT_DIR%wf.exe" (
  "%SCRIPT_DIR%wf.exe" %*
  exit /b %errorlevel%
)
where bun >nul 2>nul
if %errorlevel%==0 (
  bun run "%SOURCE_DIR%\src\cli.ts" %*
  exit /b %errorlevel%
)
if exist "%LOCALAPPDATA%\wf\bun\bun.exe" (
  "%LOCALAPPDATA%\wf\bun\bun.exe" run "%SOURCE_DIR%\src\cli.ts" %*
  exit /b %errorlevel%
)
if exist "%LOCALAPPDATA%\wf\git\bin\bash.exe" (
  "%LOCALAPPDATA%\wf\git\bin\bash.exe" "%SCRIPT_DIR%wf.bash" %*
  exit /b %errorlevel%
)
where bash >nul 2>nul
if %errorlevel%==0 (
  bash "%SCRIPT_DIR%wf.bash" %*
  exit /b %errorlevel%
)
echo wf: bun/bun.exe/bash not found. Run install.ps1 first. >&2
exit /b 1
