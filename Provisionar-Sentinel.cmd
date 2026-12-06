@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0bot\preview\windows\Launch-SentinelProvision.ps1"
pause
