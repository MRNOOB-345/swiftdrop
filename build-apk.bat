@echo off
title SwiftDrop - Build Android APK
if exist "%~dp0nodejs\npm.cmd" set "PATH=%~dp0nodejs;%PATH%"
if exist "C:\Program Files\nodejs\npm.cmd" set "PATH=C:\Program Files\nodejs;%PATH%"
if exist "C:\Program Files\Git\cmd\git.exe" set "PATH=C:\Program Files\Git\cmd;%PATH%"
if exist "C:\Program Files (x86)\Git\cmd\git.exe" set "PATH=C:\Program Files (x86)\Git\cmd;%PATH%"
if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "PATH=%LOCALAPPDATA%\Programs\Git\cmd;%PATH%"
cd /d "%~dp0mobile"

echo ======================================================
echo   SwiftDrop - Build Android APK via Expo EAS
echo ======================================================
echo.

where npx >nul 2>&1
if errorlevel 1 goto :no_node

findstr /c:"expo-camera" "%~dp0mobile\package.json" >nul 2>&1
if errorlevel 1 goto :install_camera_deps
findstr /c:"expo-image-picker" "%~dp0mobile\package.json" >nul 2>&1
if errorlevel 1 goto :install_camera_deps
findstr /c:"react-native-safe-area-context" "%~dp0mobile\package.json" >nul 2>&1
if errorlevel 1 goto :install_camera_deps
if not exist "%~dp0mobile\node_modules\expo-camera\package.json" goto :repair_camera_deps
if not exist "%~dp0mobile\node_modules\expo-image-picker\package.json" goto :repair_camera_deps
if not exist "%~dp0mobile\node_modules\react-native-safe-area-context\package.json" goto :repair_camera_deps
goto :check_url

:install_camera_deps
echo [0/2] Cleaning stale folders and installing camera and safe-area packages...
if exist "%~dp0mobile\node_modules\expo-camera" rmdir /s /q "%~dp0mobile\node_modules\expo-camera"
if exist "%~dp0mobile\node_modules\expo-image-picker" rmdir /s /q "%~dp0mobile\node_modules\expo-image-picker"
if exist "%~dp0mobile\node_modules\react-native-safe-area-context" rmdir /s /q "%~dp0mobile\node_modules\react-native-safe-area-context"
for /d %%D in ("%~dp0mobile\node_modules\.expo-camera-*") do rmdir /s /q "%%~D"
for /d %%D in ("%~dp0mobile\node_modules\.expo-image-picker-*") do rmdir /s /q "%%~D"
for /d %%D in ("%~dp0mobile\node_modules\.react-native-safe-area-context-*") do rmdir /s /q "%%~D"
call npx expo install expo-camera expo-image-picker react-native-safe-area-context
if errorlevel 1 goto :error
goto :check_url

:repair_camera_deps
echo [0/2] Repairing camera and safe-area packages in node_modules...
if exist "%~dp0mobile\node_modules\expo-camera" rmdir /s /q "%~dp0mobile\node_modules\expo-camera"
if exist "%~dp0mobile\node_modules\expo-image-picker" rmdir /s /q "%~dp0mobile\node_modules\expo-image-picker"
if exist "%~dp0mobile\node_modules\react-native-safe-area-context" rmdir /s /q "%~dp0mobile\node_modules\react-native-safe-area-context"
for /d %%D in ("%~dp0mobile\node_modules\.expo-camera-*") do rmdir /s /q "%%~D"
for /d %%D in ("%~dp0mobile\node_modules\.expo-image-picker-*") do rmdir /s /q "%%~D"
for /d %%D in ("%~dp0mobile\node_modules\.react-native-safe-area-context-*") do rmdir /s /q "%%~D"
call npm install --no-audit --no-fund
if errorlevel 1 goto :error

:check_url
if not "%EXPO_PUBLIC_API_URL%"=="" goto :url_ready
findstr /c:"CLOUD_SERVER_URL = process.env.EXPO_PUBLIC_API_URL || '';" "%~dp0mobile\src\api\config.ts" >nul 2>&1
if not errorlevel 1 goto :missing_url

:url_ready
echo [1/2] Checking Expo login status...
call npx eas-cli@latest whoami
if not errorlevel 1 goto :run_build

echo.
echo Please sign in with your Expo account:
call npx eas-cli@latest login
if errorlevel 1 goto :error

:run_build
echo.
echo [2/2] Starting Android APK cloud build on Expo EAS...
call npx eas-cli@latest build -p android --profile preview
if errorlevel 1 goto :error

echo.
echo ======================================================
echo   APK BUILD FINISHED!
echo   Download the .apk from the link or QR shown above.
echo ======================================================
pause
exit /b 0

:missing_url
echo.
echo [WARNING] CLOUD_SERVER_URL is still empty!
echo           Please deploy server to Render first, then paste your
echo           Render HTTPS URL into:
echo           C:\Term4\Hybrid-app\mobile\src\api\config.ts
echo           e.g. export const CLOUD_SERVER_URL = 'https://swiftdrop-xxxx.onrender.com';
echo           Or set EXPO_PUBLIC_API_URL before running this script.
pause
exit /b 1

:no_node
echo.
echo [ERROR] Node.js / npx not found. Please run setup.bat first.
goto :error

:error
echo.
echo [ERROR] Build failed. Please read the error message above.
pause
exit /b 1
