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
