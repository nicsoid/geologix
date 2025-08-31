#!/bin/bash
echo "🔧 Fixing calendar and date handling issues..."

# Stop processes
pkill -f "node server.js" || true
pkill -f "electron" || true
pkill -f "react-scripts" || true

# Create missing files
mkdir -p client/public

# Create proper index.html
cat > client/public/index.html << 'HTML'
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Vessel Daily Logs</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
HTML

# Create proper index.js
cat > client/src/index.js << 'JS'
import React from 'react';
import ReactDOM from 'react-dom/client';
import './App.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
JS

touch client/public/favicon.ico

# Update dependencies
cd client
npm uninstall moment 2>/dev/null || true
npm install dayjs
cd ..

echo "✅ Calendar fix applied"
