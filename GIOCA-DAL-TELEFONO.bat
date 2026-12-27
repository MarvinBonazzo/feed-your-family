@echo off
title Feed your Family sul telefono
cd /d "%~dp0"
chcp 65001 >nul
echo.
echo   Feed your Family: preparo il gioco per il telefono...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0strumenti\avvio.ps1" strumenti/servi.mjs --telefono
