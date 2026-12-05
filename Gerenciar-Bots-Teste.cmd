@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0bot\preview\windows\Manage-TestBots.ps1"
pause
