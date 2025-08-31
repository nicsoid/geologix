#!/bin/bash

echo "🏗️  Building Electron client for distribution..."

cd client

# Set production API URL (update this with your vessel's IP)
export REACT_APP_API_URL="http://localhost:3001"

# Build React app
echo "📦 Building React app..."
npm run build

# Build Electron distributables
echo "🔧 Building Electron distributables..."
npm run dist

echo "✅ Client build completed!"
echo ""
echo "📁 Find installers in: client/dist/"
echo "   • Windows: Vessel Daily Logs Setup.exe"
echo "   • macOS: Vessel Daily Logs.dmg" 
echo "   • Linux: Vessel Daily Logs.AppImage"
echo ""
echo "🌐 To build for external access:"
echo "   1. Update REACT_APP_API_URL with your external IP/ngrok URL"
echo "   2. Run this script again"
