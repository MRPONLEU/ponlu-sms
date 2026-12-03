@echo off
chcp 65001 > nul
title សាលាបឋមសិក្សាបុស្សធំ - ប្រព័ន្ធគ្រប់គ្រងសាលារៀន និងថ្នាក់រៀន

echo ====================================================================
echo      សាលាបឋមសិក្សាបុស្សធំ (BOS THOM PRIMARY SCHOOL)
echo      ប្រព័ន្ធគ្រប់គ្រងសាលារៀន និងថ្នាក់រៀន (SMS V1.0 PRO)
echo ====================================================================
echo.
echo កំពុងចាប់ផ្តើមដំណើរការប្រព័ន្ធ... សូមរង់ចាំបន្តិច...

cd /d "%~dp0"

:: Start the background Vite server if not already running
start "" /b npm run dev

:: Wait 2 seconds for the server to spin up
timeout /t 2 /nobreak > nul

:: Launch MS Edge or Chrome in standalone Native App mode (windowed without address bar)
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

echo.
echo ប្រព័ន្ធត្រូវបានបើកដំណើរការដោយជោគជ័យ!
exit
