@echo off
title Pubblica Feed your Family
cd /d "%~dp0"
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0strumenti\avvio.ps1" strumenti/pubblica.mjs
if not errorlevel 1 pause
