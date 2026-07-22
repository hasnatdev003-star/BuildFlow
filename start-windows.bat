@echo off
if not exist .env (
  copy .env.example .env
  echo Created .env from .env.example. Add your Firebase values before continuing. Use start-netlify-windows.bat for Cloudinary uploads.
  pause
)
npm install
npm run dev
