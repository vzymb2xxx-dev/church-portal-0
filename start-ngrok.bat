@echo off
cd /d "%~dp0"

echo Starting backend (Docker)...
docker compose up -d --build

echo.
echo Starting frontend (Vite dev server in background)...
cd frontend
start "Vite Dev Server" cmd /k npm run dev
cd ..

echo.
echo Waiting for Vite to be ready...
timeout /t 5 /nobreak >nul

echo.
echo Starting ngrok tunnels...
echo  - Frontend  : http://localhost:5173
echo  - Backend   : http://localhost:8000
echo.
echo NOTE: Copy the ngrok HTTPS URL for the frontend and set it as
echo       VITE_API_URL in frontend/.env (or use the /api proxy).
echo.
ngrok start --all --config ngrok.yml
