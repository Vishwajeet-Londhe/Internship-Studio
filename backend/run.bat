@echo off
cd /d "%~dp0"
php start.php
if errorlevel 1 (
    echo.
    echo Press any key to exit...
    pause >nul
    exit /b 1
)
php -S localhost:8000 -t public
