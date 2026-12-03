@echo off
chcp 65001 > nul
title Bos Thom Primary School - SMS Desktop Launcher

cd /d "%~dp0"
start "" /b npm run dev
timeout /t 2 /nobreak > nul

where msedge >nul 2>nul
if %errorlevel% equ 0 (
    start "" msedge --app=http://localhost:5173 --window-size=1366,768
) else (
    where chrome >nul 2>nul
    if %errorlevel% equ 0 (
        start "" chrome --app=http://localhost:5173 --window-size=1366,768
    ) else (
        start http://localhost:5173
    )
)
exit
