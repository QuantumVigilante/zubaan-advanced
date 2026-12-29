@echo off
setlocal
cd /d "%~dp0"
if not exist "requirements.txt" (
  echo Extract the complete ZIP before running this launcher.
  pause
  exit /b 1
)
if not exist ".env" copy /y ".env.example" ".env" >nul
if not exist ".venv\Scripts\python.exe" (
  py -3.12 -m venv .venv
  if errorlevel 1 (
    echo Install 64-bit Python 3.12 from python.org and try again.
    pause
    exit /b 1
  )
)
echo Installing or checking dependencies. First launch may take several minutes.
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 (
  echo Installation failed. Keep this error message for troubleshooting.
  pause
  exit /b 1
)
echo Open http://127.0.0.1:8000 in your browser after the server starts.
echo Keep this window open while using Zubaan. Press Ctrl+C to stop.
".venv\Scripts\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --no-access-log
pause
