@echo off
if not exist .env (
  copy .env.example .env
  echo Created .env from .env.example. Add Firebase and Cloudinary values before continuing.
  pause
)
where netlify >nul 2>nul
if %errorlevel% neq 0 (
  echo Netlify CLI is not installed.
  echo Run: npm install -g netlify-cli
  pause
  exit /b 1
)
npm install
netlify dev
