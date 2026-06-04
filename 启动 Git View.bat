@echo off
cd /d "%~dp0"
title Git View

echo.
echo  ========================================
echo           Git View Launcher
echo  ========================================
echo.

:: Kill stale processes on our ports
echo  [cleanup] Checking ports...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3001.*LISTENING" 2^>nul') do (
    echo  [cleanup] Killing stale process on port 3001 (PID %%p)
    taskkill /F /PID %%p >nul 2>&1
)
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":5173.*LISTENING" 2^>nul') do (
    echo  [cleanup] Killing stale process on port 5173 (PID %%p)
    taskkill /F /PID %%p >nul 2>&1
)

echo  [check] node ...
node -v
if errorlevel 1 goto noNode

echo  [check] npm ...
call npm -v
if errorlevel 1 goto noNpm

if not exist "node_modules" goto installRoot
goto skipRoot

:installRoot
echo.
echo  [1/3] installing root dependencies ...
call npm install
if errorlevel 1 goto installFail

:skipRoot
if not exist "client\node_modules" goto installClient
goto skipClient

:installClient
echo.
echo  [2/3] installing client dependencies ...
cd client
call npm install
cd ..
if errorlevel 1 goto installFail

:skipClient
if not exist "server\node_modules" goto installServer
goto skipServer

:installServer
echo.
echo  [3/3] installing server dependencies ...
cd server
call npm install
cd ..
if errorlevel 1 goto installFail

:skipServer
echo.
echo  ========================================
echo   Frontend:  http://localhost:5173
echo   Backend:   http://localhost:3001
echo  ========================================
echo   Press Ctrl+C to stop, then any key to exit.
echo  ========================================
echo.

call npx concurrently --names "server,client" --prefix-colors "cyan,green" "cd server && npx tsx src/index.ts" "cd client && npx vite --open"

echo.
echo  Services stopped.
goto end

:noNode
echo  [ERROR] Node.js not found.
echo  Download: https://nodejs.org
goto end

:noNpm
echo  [ERROR] npm not available.
goto end

:installFail
echo  [ERROR] Dependency installation failed.
goto end

:end
echo.
pause
