@echo off
title SwiftDrop - Push to GitHub
cd /d "%~dp0"
echo ======================================================
echo   SwiftDrop - Push Project to GitHub
echo ======================================================
echo.

if exist "C:\Program Files\Git\cmd\git.exe" set "PATH=C:\Program Files\Git\cmd;%PATH%"
if exist "C:\Program Files (x86)\Git\cmd\git.exe" set "PATH=C:\Program Files (x86)\Git\cmd;%PATH%"
if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "PATH=%LOCALAPPDATA%\Programs\Git\cmd;%PATH%"

where git >nul 2>&1
if not errorlevel 1 goto :check_repo

echo [0/4] Git not found. Installing Git for Windows to C:\Program Files\Git via winget...
winget install -e --id Git.Git --location "C:\Program Files\Git" --accept-source-agreements --accept-package-agreements
if exist "C:\Program Files\Git\cmd\git.exe" set "PATH=C:\Program Files\Git\cmd;%PATH%"
if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "PATH=%LOCALAPPDATA%\Programs\Git\cmd;%PATH%"
where git >nul 2>&1
if errorlevel 1 goto :no_git

:check_repo
if not exist ".git" goto :init_git
goto :git_ready

:init_git
echo [1/4] Initializing Git repository on branch main...
git init -b main
if errorlevel 1 git init
git branch -M main

:git_ready
git config user.name >nul 2>&1
if errorlevel 1 git config user.name "MRNOOB-345"
git config user.email >nul 2>&1
if errorlevel 1 git config user.email "mrnoob345@users.noreply.github.com"

git remote get-url origin >nul 2>&1
if errorlevel 1 goto :add_remote
git remote set-url origin https://github.com/MRNOOB-345/swiftdrop.git
goto :stage_files

:add_remote
git remote add origin https://github.com/MRNOOB-345/swiftdrop.git

:stage_files
echo [2/4] Staging files with .gitignore rules...
git add .
if errorlevel 1 goto :error

echo.
echo Files tracked for commit:
git status --short
echo.

echo [3/4] Committing changes...
git diff --cached --quiet
if not errorlevel 1 goto :nothing_to_commit
git commit -m "Configure SwiftDrop for Neon PostgreSQL, Render, and Expo EAS"
if errorlevel 1 goto :error
goto :push_remote

:nothing_to_commit
echo No new staged changes to commit. Proceeding to push...

:push_remote
echo [4/4] Pushing to GitHub origin/main...
git push -u origin main
if errorlevel 1 goto :error

echo.
echo ======================================================
echo   PUSHED TO GITHUB SUCCESSFULLY!
echo   Repo: https://github.com/MRNOOB-345/swiftdrop
echo ======================================================
pause
exit /b 0

:no_git
echo.
echo [ERROR] Git is not installed or not in PATH.
echo         Please install Git manually from https://git-scm.com/downloads/win
echo         (or close and reopen push-github.bat if winget just finished installing).
goto :error

:error
echo.
echo [ERROR] Push to GitHub failed. Please read the error message above.
pause
exit /b 1
