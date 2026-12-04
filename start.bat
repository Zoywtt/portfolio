@echo off
chcp 65001 >nul
rem 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
rem 功能：一键启动后端服务，并自动在浏览器打开前端首页
title 鸿蒙智能家居嵌入式介绍 - 本地服务

cd /d "%~dp0backend"

if not exist node_modules (
    echo [提示] 首次运行，正在安装后端依赖...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        echo [错误] 依赖安装失败，请检查 Node.js 与网络连接。
        pause
        exit /b 1
    )
)

echo [信息] 正在启动后端服务：http://localhost:9903
echo [信息] 服务启动后将自动打开前端首页，关闭本窗口即可停止服务。
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:9903/'"

node zyf_app.js

echo [提示] 服务已停止。
pause
