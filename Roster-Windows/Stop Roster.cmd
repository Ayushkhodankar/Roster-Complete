@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$exe=(Resolve-Path '.\runtime\bin\java.exe').Path; $demo=Get-CimInstance Win32_Process -Filter \"Name='java.exe'\" | Where-Object { $_.ExecutablePath -eq $exe -and $_.CommandLine.EndsWith('-jar roster.jar --spring.profiles.active=demo') }; if ($demo) { $demo | ForEach-Object { Stop-Process -Id $_.ProcessId }; Write-Host 'Stopped the local Roster demo.' } else { Write-Host 'No Roster demo running from this folder.' }"
