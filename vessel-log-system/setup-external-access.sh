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
