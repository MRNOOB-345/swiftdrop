@echo off
title SwiftDrop Mobile App (Expo)
if exist "%~dp0nodejs\npm.cmd" set "PATH=%~dp0nodejs;%PATH%"
if exist "C:\Program Files\nodejs\npm.cmd" set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0mobile"
echo ==============================================
echo   Starting SwiftDrop Mobile Hybrid Application
echo ==============================================
echo [Tip] Press 'w' to run in Web Browser, or scan QR with Expo Go on your phone!
call npm run start
pause
