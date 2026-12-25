@echo off
cd /d "%~dp0"
if not exist "ClaudePet-Setup.exe" (
  echo Khong thay ClaudePet-Setup.exe canh file nay.
  pause
  exit /b 1
)
echo Dang tat Claude Pet...
taskkill /IM claude-pet.exe /F >nul 2>&1
timeout /t 2 /nobreak >nul
echo Dang cap nhat...
start /wait "" "ClaudePet-Setup.exe" /S
echo Xong! Dang mo Claude Pet...
start "" "%LOCALAPPDATA%\Claude Pet\claude-pet.exe"
timeout /t 2 /nobreak >nul
