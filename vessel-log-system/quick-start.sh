#!/bin/bash

# Vessel Daily Log System - Quick Start Script
# This script sets up and launches the entire system

set -e  # Exit on any error

echo "🚢 Vessel Daily Log System - Quick Start"
echo "======================================="

# Check prerequisites
echo "📋 Checking prerequisites..."

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Create project structure
#echo "📁 Creating project structure..."
#mkdir -p vessel-log-system/{server/prisma,client/src}
#cd vessel-log-system

#echo "✅ Project structure created"

# Setup environment
echo "🔧 Setting up environment..."
if [ ! -f .env ]; then
    cp .env.template .env
    echo "✅ Environment file created (please customize .env for production)"
fi

# Start database
echo "🗄️  Starting database..."
docker-compose up database -d

echo "⏳ Waiting for database to be ready..."
sleep 10

# Setup backend
echo "🔧 Setting up backend..."
cd server

# Install dependencies if not already installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    npm install
fi

# Setup database schema
echo "🗄️  Setting up database schema..."
npm run setup

# Start API server
echo "🚀 Starting API server..."
npm run dev &
SERVER_PID=$!

cd ..

# Setup client
echo "🔧 Setting up client..."
cd client

# Install dependencies if not already installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing client dependencies..."
    npm install
fi

# Start Electron app
echo "🚀 Starting Electron client..."
npm run electron-dev &
CLIENT_PID=$!

cd ..

echo ""
echo "🎉 System started successfully!"
echo ""
echo "📍 Access Information:"
echo "   • Desktop App: Should open automatically"
echo "   • API Server: http://localhost:3001"
echo "   • Database: localhost:5432"
echo ""
echo "🔑 Default Login:"
echo "   • Username: admin"
echo "   • Password: admin123"
echo "   • Vessel: Default Vessel"
echo ""
echo "⚠️  IMPORTANT: Change the default admin password in production!"
echo ""
echo "🛑 To stop the system:"
echo "   • Close the Electron app"
echo "   • Press Ctrl+C to stop this script"
echo "   • Run: docker-compose down"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down system..."
    
    # Kill background processes
    if kill -0 $SERVER_PID 2>/dev/null; then
        kill $SERVER_PID
        echo "✅ API server stopped"
    fi
    
    if kill -0 $CLIENT_PID 2>/dev/null; then
        kill $CLIENT_PID
        echo "✅ Client stopped"
    fi
    
    echo "🗄️  To stop database: docker-compose down"
    echo "👋 Goodbye!"
}

# Set trap to cleanup on script exit
trap cleanup EXIT INT TERM

# Keep script running
echo "💡 Press Ctrl+C to stop all services"
wait $SERVER_PID $CLIENT_PID