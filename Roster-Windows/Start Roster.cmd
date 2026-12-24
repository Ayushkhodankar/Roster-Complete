@echo off
setlocal
cd /d "%~dp0"
if exist "roster.next.jar" (
  move /y "roster.next.jar" "roster.jar" >nul
  if errorlevel 1 (
    echo Could not apply the update. If Roster is open, save your work,
    echo stop Roster and launch it again. The update will wait here.
    pause
    exit /b 1
  )
)
echo Roster demo - after startup, open http://127.0.0.1:8080
echo Keep this window open. Press Ctrl+C to stop.
echo.
"runtime\bin\java.exe" -jar roster.jar --spring.profiles.active=demo
if errorlevel 1 (
 echo If Roster is already running, open http://127.0.0.1:8080 instead.
 pause
)
