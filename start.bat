@echo off
cd /d "%~dp0"

echo Starting backend (Docker)...
docker compose up -d --build

echo.
echo Login: admin@church.local / password
echo.

echo Starting frontend (Vite dev server)...
cd frontend
npm run dev
