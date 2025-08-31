# Electron Client Distribution Guide

## Overview

This guide explains how to build and distribute the Electron desktop client to multiple PCs on your vessel network.

## 🏗️ Building the Client

### Method 1: Local Build (Recommended)

```bash
# From the client directory
cd client

# Install dependencies (if not already done)
npm install

# Build the React app
npm run build

# Build Electron distributables
npm run dist

# Find built apps in:
# - Windows: dist/Vessel Daily Logs Setup.exe
# - macOS: dist/Vessel Daily Logs.dmg
# - Linux: dist/Vessel Daily Logs.AppImage
```

### Method 2: Platform-Specific Builds

```bash
# Build for specific platforms
npm run electron-builder -- --win    # Windows
npm run electron-builder -- --mac    # macOS
npm run electron-builder -- --linux  # Linux

# Build for all platforms (if on macOS/Linux)
npm run electron-builder -- --win --mac --linux
```

## 📡 Network Configuration

### Local Network Setup

1. **Find Server IP**:

   ```bash
   # On server machine, find IP address
   ip route get 1.2.3.4 | awk '{print $7}'
   # or
   hostname -I | awk '{print $1}'
   ```

2. **Update Client Configuration**:
   Create `.env` file in client directory:

   ```bash
   # client/.env
   REACT_APP_API_URL=http://192.168.1.100:3001
   ```

3. **Rebuild with Network Config**:
   ```bash
   npm run build
   npm run electron-build
   ```

### External Access (Office Connection)

#### Option A: ngrok (Easiest)

```bash
# Install ngrok on vessel server
npm install -g ngrok

# Expose port 3001 (replace with your auth token)
ngrok http 3001 --authtoken YOUR_NGROK_TOKEN

# Copy the https URL (e.g. https://abc123.ngrok.io)
# Update vessel remote URL in admin panel
```

#### Option B: Port Forwarding

1. Configure router to forward port 80 → vessel server port 3001
2. Update client configuration with external IP
3. Optional: Setup SSL certificate for secure access

## 📱 Client Installation Methods

### Method 1: Network Share

```bash
# Create shared folder on vessel network
mkdir /shared/vessel-apps

# Copy built installers
cp dist/* /shared/vessel-apps/

# Users install from: \\vessel-server\shared\vessel-apps\
```

### Method 2: Web Download

```bash
# Copy installers to server public directory
mkdir server/public/downloads
cp client/dist/* server/public/downloads/

# Access via: http://vessel-ip:3001/downloads/setup.exe
```

### Method 3: USB Distribution

1. Copy installer files to USB drive
2. Install manually on each PC
3. Configure server URL in each client

## ⚙️ Client Configuration

### Automatic Configuration

Add to `client/src/config.js`:

```javascript
// Auto-detect server URL based on environment
const getServerUrl = () => {
  if (window.location.hostname === "localhost") {
    return "http://localhost:3001";
  }

  // Try vessel local network first
  const vesselIp = localStorage.getItem("vesselServerIp");
  if (vesselIp) {
    return `http://${vesselIp}:3001`;
  }

  // Default to current hostname
  return `http://${window.location.hostname}:3001`;
};

export const API_BASE = getServerUrl();
```

### Manual Configuration

Users can set server URL in settings:

1. Login screen → Settings gear icon
2. Enter server IP: `192.168.1.100:3001`
3. Test connection before saving

## 🔧 Vessel Setup Checklist

### Server Machine Setup

- [ ] Docker containers running
- [ ] Firewall allows port 3001
- [ ] Static IP assigned to server
- [ ] Backup system configured

### Network Configuration

- [ ] All PCs can ping server IP
- [ ] Port 3001 accessible from clients
- [ ] Router firewall configured (if external access needed)

### Client Deployment

- [ ] Electron installers built for all platforms
- [ ] Server URL configured in clients
- [ ] Test login from each PC
- [ ] User accounts created for each department

### External Access (Optional)

- [ ] ngrok configured OR port forwarding setup
- [ ] SSL certificates installed (recommended)
- [ ] Office accounts created
- [ ] Remote URL updated in vessel settings

## 🚀 Quick Deployment Script

```bash
#!/bin/bash
# deploy-clients.sh

echo "🚀 Deploying Vessel Log Clients"

# Build client
cd client
npm run build
npm run dist

# Copy to shared location
mkdir -p ../deployment
cp dist/* ../deployment/

# Create installation instructions
cat > ../deployment/INSTALL.txt << 'EOF'
Vessel Daily Log System - Client Installation

1. Run the installer for your platform:
   - Windows: Vessel Daily Logs Setup.exe
   - macOS: Vessel Daily Logs.dmg
   - Linux: Vessel Daily Logs.AppImage

2. Configure server connection:
   - Server URL: http://VESSEL_SERVER_IP:3001
   - Replace VESSEL_SERVER_IP with actual vessel server IP

3. Default Login Accounts:
   - Vessel Admin: admin/admin123
   - Technician: tech/tech123
   - Office Access: office/office123

4. Contact vessel admin for your department credentials
EOF

echo "✅ Client deployment package ready in ./deployment/"
echo "📁 Share the deployment folder with your crew"
```

## 📊 User Account Types

| Account Type | Access Level        | Can Create Users    | Can Access Vessels                   |
| ------------ | ------------------- | ------------------- | ------------------------------------ |
| **User**     | View only           | ❌                  | Own vessel only                      |
| **Crew**     | Edit own logs       | ❌                  | Own vessel only                      |
| **Chief**    | Edit logs + reports | ✅ (User/Crew only) | Own vessel only                      |
| **Admin**    | Full access         | ✅ (All levels)     | Own vessel + manage all              |
| **Office**   | Multi-vessel view   | ❌                  | All vessels (read + labeled entries) |

## 🔒 Security Considerations

### Network Security

- Use strong passwords for all accounts
- Consider VPN access for external connections
- Regular security updates for server OS
- Monitor access logs

### Data Protection

- Regular database backups
- Encrypt sensitive communications (SSL/TLS)
- User access audit trails
- Data retention policies

## 🆘 Troubleshooting

### Client Can't Connect

```bash
# Test server connectivity
ping VESSEL_SERVER_IP
telnet VESSEL_SERVER_IP 3001

# Check server status
curl http://VESSEL_SERVER_IP:3001/health
```

### Installation Issues

- Run installer as administrator (Windows)
- Check antivirus software permissions
- Verify network connectivity
- Try different installer (portable vs setup)

### Authentication Problems

- Verify username/password
- Check vessel selection
- Clear app data and retry
- Contact vessel admin

This distribution system allows you to easily deploy the desktop client to all crew PCs while maintaining centralized data on the vessel server.
