@echo off
title Hermes
cd /d "%~dp0"
node preparar.js
if errorlevel 1 (pause & exit /b 1)
call code --new-window --extensionDevelopmentPath="%cd%" "%cd%\prueba"
if errorlevel 1 pause
