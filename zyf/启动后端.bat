@echo off
chcp 65001 >nul
title zyf903 科技新闻速览系统 - 后端服务
cd /d "%~dp0backend"

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js 后重试。
  pause
  exit /b 1
)

if not exist node_modules (
  echo [1/2] 未检测到依赖，正在安装（优先 cnpm，失败则用 npm）...
  call cnpm i
  if errorlevel 1 (
    call npm i
  )
  if errorlevel 1 (
    echo [错误] 依赖安装失败，请检查网络环境后重试。
    pause
    exit /b 1
  )
)

echo ================================================================
echo   zyf903 科技新闻速览系统 - 后端服务
echo ----------------------------------------------------------------
echo   服务地址：http://localhost:8903
echo   首页地址：http://localhost:8903/index.html
echo   正在启动，请稍候...
echo ================================================================
echo.

rem 检测 8903 端口是否已被占用（避免重复启动）
netstat -ano | findstr ":8903" | findstr "LISTENING" >nul
if not errorlevel 1 (
  echo [提示] 8903 端口已在监听，后端服务可能已经启动。
  echo        将直接打开首页；如需重启，请先关闭已运行的后端窗口或在其中按 Ctrl+C。
  echo.
  start "" http://localhost:8903
  pause
  exit /b 0
)

rem 延迟 3 秒后在隐藏窗口中打开首页，避免额外弹出一个窗口
powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://localhost:8903'" >nul 2>nul

rem 在当前窗口直接运行后端，启动信息与关闭提示都显示在同一窗口
node app.js

echo.
echo ================================================================
echo   后端服务已停止，端口 8903 已释放。
echo   如需重新启动，请再次双击本脚本。
echo ================================================================
pause
