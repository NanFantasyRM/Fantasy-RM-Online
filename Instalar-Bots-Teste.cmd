@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0bot\preview\windows\Install-TestBots.ps1"
pause
