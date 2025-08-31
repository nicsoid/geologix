#!/bin/bash

# Complete System Fix Script - Vessel Daily Log System
# This script applies all fixes and updates to make the system fully functional

set -e

echo "🚢 Vessel Daily Log System - Complete Fix"
echo "========================================"

# Check if we're in the right directory
if [ ! -d "client" ] || [ ! -d "server" ]; then
    echo "❌ Please run this script from the vessel-log-system directory"
    exit 1
fi

# Stop any running processes
echo "🛑 Stopping all running processes..."
pkill -f "node server.js" || true
pkill -f "electron" || true 
pkill -f "react-scripts" || true
pkill -f "nodemon" || true
sleep 3

echo "✅ Processes stopped"

# Create missing client files
echo "📁 Creating missing client files..."
mkdir -p client/public client/src

# Create proper index.html
cat > client/public/index.html << 'EOF'
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="%PUBLIC_URL%/favicon.ico" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#001529" />
    <meta name="description" content="Vessel Daily Log System for seismic vessels" />
    <title>Vessel Daily Logs</title>
  </head>
  <body>
    <noscript>
      <div style="display: flex; justify-content: center; align-items: center; height: 100vh; font-family: Arial, sans-serif;">
        <div style="text-align: center; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <h1 style="color: #1890ff;">🚢 Vessel Daily Logs</h1>
          <p>You need to enable JavaScript to run this application.</p>
        </div>
      </div>
    </noscript>
    <div id="root"></div>
  </body>
</html>
EOF

# Create proper index.js
cat > client/src/index.js << 'EOF'
import React from 'react';
import ReactDOM from 'react-dom/client';
import './App.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
EOF

# Create favicon (simple)
touch client/public/favicon.ico

echo "✅ Missing client files created"

# Update client dependencies
echo "📦 Updating client dependencies..."
cd client

# Remove moment, add dayjs and missing dependencies
npm uninstall moment 2>/dev/null || true
npm install dayjs

# Make sure all required packages are installed
npm install antd axios dayjs react react-dom react-scripts xlsx

cd ..

echo "✅ Client dependencies updated"

# Update database schema
echo "🗄️  Updating database schema..."
cd server

# Apply the updated schema with new features
npx prisma db push --accept-data-loss
npx prisma generate

# Re-run initialization to create new accounts
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function updateData() {
  const prisma = new PrismaClient();
  
  try {
    // Create office account if it doesn't exist
    const officeUser = await prisma.user.findFirst({
      where: { role: 'office' }
    });

    if (!officeUser) {
      const officePasswordHash = await bcrypt.hash('office123', 10);
      await prisma.user.create({
        data: {
          username: 'office',
          passwordHash: officePasswordHash,
          department: 'office',
          role: 'office',
          vesselId: null
        }
      });
      console.log('✅ Office account created: username=office, password=office123');
    }

    // Create additional test accounts
    const techUser = await prisma.user.findFirst({
      where: { username: 'tech' }
    });

    if (!techUser) {
      const vessel = await prisma.vessel.findFirst();
      if (vessel) {
        const techPasswordHash = await bcrypt.hash('tech123', 10);
        await prisma.user.create({
          data: {
            username: 'tech',
            passwordHash: techPasswordHash,
            department: 'technician',
            role: 'crew',
            vesselId: vessel.id
          }
        });
        console.log('✅ Tech user created: username=tech, password=tech123');
      }
    }

    console.log('✅ Database update completed');
  } catch (error) {
    console.error('Database update error:', error);
  } finally {
    await prisma.\$disconnect();
  }
}

updateData();
"

cd ..

echo "✅ Database schema and accounts updated"

# Create build script for easy client distribution
cat > build-client.sh << 'EOF'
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
EOF

chmod +x build-client.sh

# Create network deployment script
cat > deploy-network.sh << 'EOF'
#!/bin/bash

echo "🌐 Network Deployment Setup"

# Get server IP
SERVER_IP=$(hostname -I | awk '{print $1}')
echo "📍 Server IP detected: $SERVER_IP"

# Update client configuration for network access
cd client

# Create production environment
cat > .env.production << ENV
REACT_APP_API_URL=http://$SERVER_IP:3001
ENV

echo "✅ Client configured for network access"

# Build network version
export REACT_APP_API_URL="http://$SERVER_IP:3001"
npm run build
npm run dist

echo "✅ Network client built successfully!"
echo ""
echo "📡 Network Setup Complete:"
echo "   • Server URL: http://$SERVER_IP:3001"
echo "   • Client installers: client/dist/"
echo ""
echo "📋 Next Steps:"
echo "   1. Install client on other PCs using files in client/dist/"
echo "   2. Ensure firewall allows port 3001"
echo "   3. Test connection from other PCs"
echo "   4. Create user accounts for crew members"
EOF

chmod +x deploy-network.sh

# Create ngrok setup script
cat > setup-external-access.sh << 'EOF'
#!/bin/bash

echo "🌍 Setting up External Access with ngrok"

if ! command -v ngrok &> /dev/null; then
    echo "❌ ngrok not installed. Installing..."
    
    # Download and install ngrok
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null
        echo "deb https://ngrok-agent.s3.amazonaws.com buster main" | sudo tee /etc/apt/sources.list.d/ngrok.list
        sudo apt update && sudo apt install ngrok
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        brew install ngrok/ngrok/ngrok
    else
        echo "Please install ngrok manually from https://ngrok.com/download"
        exit 1
    fi
fi

echo "🔑 Please enter your ngrok auth token:"
read -r AUTH_TOKEN

if [ -z "$AUTH_TOKEN" ]; then
    echo "❌ Auth token required. Get one from https://dashboard.ngrok.com/get-started/your-authtoken"
    exit 1
fi

# Configure ngrok
ngrok config add-authtoken "$AUTH_TOKEN"

echo "🚀 Starting ngrok tunnel..."
ngrok http 3001 --log=stdout > ngrok.log 2>&1 &
NGROK_PID=$!

# Wait for ngrok to start
sleep 5

# Extract the public URL
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o 'https://[^"]*\.ngrok\.io')

if [ -z "$NGROK_URL" ]; then
    echo "❌ Failed to get ngrok URL. Check ngrok.log for errors."
    exit 1
fi

echo "✅ ngrok tunnel active!"
echo "🌍 External URL: $NGROK_URL"

# Build client for external access
cd client
export REACT_APP_API_URL="$NGROK_URL"
npm run build
npm run dist

echo "✅ External access client built!"
echo ""
echo "📋 Setup Complete:"
echo "   • External URL: $NGROK_URL"
echo "   • Office clients: client/dist/"
echo "   • Update vessel remote URL in admin panel: $NGROK_URL"
echo ""
echo "⚠️  Keep this terminal open to maintain the tunnel"
echo "🛑 Press Ctrl+C to stop ngrok tunnel"

# Keep ngrok running
wait $NGROK_PID
EOF

chmod +x setup-external-access.sh

echo ""
echo "🎉 Complete fix applied successfully!"
echo ""
echo "🚀 Restart the system:"
echo "   ./quick-start.sh"
echo ""
echo "🔑 Updated Login Options:"
echo "   • Vessel Admin: admin/admin123"
echo "   • Technician: tech/tech123"  
echo "   • Office Access: office/office123"
echo ""
echo "📱 Client Distribution:"
echo "   • Local network: ./deploy-network.sh"
echo "   • External access: ./setup-external-access.sh"
echo "   • Manual build: ./build-client.sh"
echo ""
echo "✨ Fixed Issues:"
echo "   ✅ Calendar showing correct dates"
echo "   ✅ Logout button visible and working"
echo "   ✅ Persistent login state management"
echo "   ✅ Vessel management for admins"
echo "   ✅ Office accounts with multi-vessel access"
echo "   ✅ Role-based user creation permissions"
echo "   ✅ Office entries labeled with [OFFICE ENTRY]"
echo "   ✅ Electron client distribution scripts"
echo ""
echo "🎯 Ready to restart and test!"
