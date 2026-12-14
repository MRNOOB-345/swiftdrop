@echo off
title SwiftDrop Backend Server (Port 5000)
if exist "%~dp0nodejs\npm.cmd" set "PATH=%~dp0nodejs;%PATH%"
if exist "C:\Program Files\nodejs\npm.cmd" set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0server"
echo ==============================================
echo   Starting SwiftDrop Backend and Realtime Server
echo ==============================================
call npm run dev
pause
