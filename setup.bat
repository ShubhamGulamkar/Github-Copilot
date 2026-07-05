@echo off
echo Installing Expense Management App...

echo.
echo Installing backend dependencies...
cd backend
call npm install

if %ERRORLEVEL% NEQ 0 (
    echo Error installing backend dependencies!
    exit /b 1
)

cd ..

echo.
echo Copy .env.example to .env and update with your configuration
copy backend\.env.example backend\.env

echo.
echo Installation complete!
echo.
echo To start the server, run:
echo   npm start
echo or for development mode with auto-reload:
echo   npm run dev
echo.
echo The application will be available at http://localhost:5000
