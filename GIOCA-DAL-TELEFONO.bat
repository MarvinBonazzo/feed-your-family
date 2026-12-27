@echo off
title Wanna Kiss sul telefono
cd /d "%~dp0"
chcp 65001 >nul
echo.
echo   Wanna Kiss: preparo il gioco per il telefono...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0strumenti\avvio.ps1" strumenti/servi.mjs --telefono
