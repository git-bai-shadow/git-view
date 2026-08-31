@echo off
chcp 65001 >nul
title git-view · Git 可视化工作台
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [git-view] 未检测到 Node.js，请先安装：https://nodejs.org/
  pause
  exit /b 1
)

if not exist node_modules (
  echo [git-view] 首次运行，正在安装依赖（约 1-2 分钟）...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [git-view] 依赖安装失败，请检查网络后重试。
    pause
    exit /b 1
  )
)

if not exist web\dist\index.html (
  echo [git-view] 正在构建界面（仅首次，约 1 分钟）...
  call npm run build
  if errorlevel 1 (
    echo [git-view] 构建失败，请检查网络后重试。
    pause
    exit /b 1
  )
)

echo [git-view] 启动中，浏览器将自动打开 http://127.0.0.1:3789
echo [git-view] 关闭本窗口即可退出应用。
set GIT_VIEW_OPEN=1
call npm run start
pause
