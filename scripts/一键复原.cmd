@echo off
chcp 65001 >nul
setlocal EnableExtensions
net session >nul 2>&1
if errorlevel 1 (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
if not defined ATK_HUB_DIR if exist "%ProgramFiles%\ATK-LITE\ATK-LITE.exe" set "ATK_HUB_DIR=%ProgramFiles%\ATK-LITE"
if not defined ATK_HUB_DIR if exist "%ProgramFiles%\ATK HUB\ATK HUB.exe" set "ATK_HUB_DIR=%ProgramFiles%\ATK HUB"
if not defined ATK_HUB_DIR set "ATK_HUB_DIR=%ProgramFiles%\ATK-LITE"
set "NODE_EXE="
if exist "%~dp0runtime\node.exe" set "NODE_EXE=%~dp0runtime\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE_EXE for /f "delims=" %%i in ('where node 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%i"
if not defined NODE_EXE if exist "C:\Users\Administrator\AppData\Local\Doubao\User Data\sandbox_runtime\bases\443d029cf52a32ab98529bf54f395ce1\node\node.exe" set "NODE_EXE=C:\Users\Administrator\AppData\Local\Doubao\User Data\sandbox_runtime\bases\443d029cf52a32ab98529bf54f395ce1\node\node.exe"
if not defined NODE_EXE (
  echo 未找到 Node.js，无法执行复原。
  pause
  exit /b 1
)
taskkill /F /IM "ATK HUB.exe" >nul 2>nul
taskkill /F /IM "ATK-LITE.exe" >nul 2>nul
ping -n 3 127.0.0.1 >nul
"%NODE_EXE%" "%~dp0patch-atk-hub.js" restore
set "RC=%ERRORLEVEL%"
if not "%RC%"=="0" (
  echo.
  echo 原版复原失败，错误码：%RC%
  pause
  exit /b %RC%
)
if exist "%ATK_HUB_DIR%\ATK-LITE.exe" (
  powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath '%ATK_HUB_DIR%\ATK-LITE.exe'"
) else if exist "%ATK_HUB_DIR%\ATK HUB.exe" (
  powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath '%ATK_HUB_DIR%\ATK HUB.exe'"
)
echo.
echo 已恢复原版 ATK HUB。
pause
exit /b 0