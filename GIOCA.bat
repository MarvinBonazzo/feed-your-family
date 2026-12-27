@echo off
title Feed your Family
cd /d "%~dp0"
chcp 65001 >nul
echo.
echo   Feed your Family: accendo il gioco...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0strumenti\avvio.ps1" strumenti/servi.mjs --apri
