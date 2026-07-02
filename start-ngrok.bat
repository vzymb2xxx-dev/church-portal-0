@echo off
cd /d "%~dp0"

echo Starting backend (Docker)...
docker compose up -d --build

echo.
echo Building frontend for production...
cd frontend
call npm run build
if %errorlevel% neq 0 (
  echo Build failed. Fix errors above and try again.
  pause
  exit /b 1
)

echo.
echo Starting frontend preview server (production build)...
start "Vite Preview Server" cmd /k npm run preview -- --host 0.0.0.0 --port 5173
cd ..

echo.
echo Waiting for preview server to be ready...
timeout /t 4 /nobreak >nul

echo.
echo Starting ngrok tunnels...
echo  - Frontend (prod build) : http://localhost:5173
echo  - Backend API           : http://localhost:8000
echo.
ngrok start --all --config ngrok.yml
