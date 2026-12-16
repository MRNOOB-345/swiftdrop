@echo off
title SwiftDrop First-Time Setup
echo ======================================================
echo   SwiftDrop - First-Time Setup (Server + Mobile)
echo ======================================================
echo.

if exist "%~dp0nodejs\npm.cmd" set "PATH=%~dp0nodejs;%PATH%"
if exist "C:\Program Files\nodejs\npm.cmd" set "PATH=C:\Program Files\nodejs;%PATH%"
where npm >nul 2>&1
if not errorlevel 1 goto :node_ready

echo [0/5] Node.js / npm not found. Downloading portable Node.js v22 LTS...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-node.ps1"
if errorlevel 1 goto :no_node

if exist "%~dp0nodejs\npm.cmd" set "PATH=%~dp0nodejs;%PATH%"
where npm >nul 2>&1
if errorlevel 1 goto :no_node

:node_ready
echo [1/5] Installing Backend Server dependencies...
cd /d "%~dp0server"
call npm install
if errorlevel 1 goto :error

echo.
echo [2/5] Creating database schema and seeding demo data...
call npx prisma db push
if errorlevel 1 goto :error
call npm run seed
if errorlevel 1 goto :error

echo.
echo [3/5] Verifying Backend TypeScript build...
call npm run build
if errorlevel 1 goto :error

echo.
echo [4/5] Installing Mobile App dependencies...
cd /d "%~dp0mobile"
call npm install
if errorlevel 1 goto :error
call npx expo install react-dom react-native-web @expo/metro-runtime react-native-svg expo-camera expo-image-picker react-native-safe-area-context
if errorlevel 1 goto :error

echo.
echo [5/5] Checking your local IPv4 address (for Expo Go on real phone)...
ipconfig | findstr /i "IPv4"
echo.
echo NOTE: If your Wi-Fi IPv4 differs from 192.168.100.64,
echo       update SERVER_HOST in C:\Term4\Hybrid-app\mobile\src\api\config.ts
echo       (For Web Browser testing on this PC, localhost works automatically!)
echo.
echo ======================================================
echo   SETUP COMPLETED SUCCESSFULLY!
echo   Next:
echo     1. Double-click start-server.bat
echo     2. Double-click start-mobile.bat (press 'w' for Web)
echo ======================================================
pause
exit /b 0

:no_node
echo.
echo [ERROR] Could not install portable Node.js automatically.
echo         Please check your internet connection or download the ZIP from https://nodejs.org
goto :error

:error
echo.
echo [ERROR] Setup failed. Please read the error message above.
pause
exit /b 1
