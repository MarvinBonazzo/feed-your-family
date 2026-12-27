@echo off
title Wanna Kiss
cd /d "%~dp0"
echo.
echo   Wanna Kiss: accendo il gioco...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0strumenti\avvio.ps1" strumenti/servi.mjs --apri
