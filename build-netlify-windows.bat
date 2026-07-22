@echo off
npm install
npm run build
if %errorlevel% neq 0 exit /b %errorlevel%
echo.
echo Build complete. Upload the dist folder for a manual Netlify deployment.
pause
