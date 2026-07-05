#!/bin/bash

echo "Installing Expense Management App..."
echo ""
echo "Installing backend dependencies..."
cd backend
npm install

if [ $? -ne 0 ]; then
    echo "Error installing backend dependencies!"
    exit 1
fi

cd ..

echo ""
echo "Copying .env.example to .env"
cp backend/.env.example backend/.env

echo ""
echo "Installation complete!"
echo ""
echo "To start the server, run:"
echo "  npm start"
echo "or for development mode with auto-reload:"
echo "  npm run dev"
echo ""
echo "The application will be available at http://localhost:5000"
