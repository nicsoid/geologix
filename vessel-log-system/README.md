# Vessel Daily Log System

A comprehensive daily logging system for seismic vessels with multi-department support.

## Features
- Multi-department daily logging (Technician, Navigation, Mechanical)
- Role-based access control (User, Crew, Chief, Admin)
- Calendar interface with day/month views
- Excel import/export for legacy support
- Docker deployment for easy setup
- Multi-vessel support

## Quick Start

1. **Install dependencies:**
   ```bash
   cd server && npm install && cd ..
   cd client && npm install && cd ..
   ```

2. **Start the system:**
   ```bash
   chmod +x quick-start.sh
   ./quick-start.sh
   ```

3. **Login with default credentials:**
   - Username: admin
   - Password: admin123

## Manual Setup
See the detailed setup instructions in the artifacts.

## Support
Check the troubleshooting section in the setup instructions.




# Vessel Daily Log System - Setup Instructions

## Overview
This system consists of:
- **Backend API** (Node.js/Express/Prisma/PostgreSQL)
- **Desktop Client** (Electron + React)
- **Database** (PostgreSQL)
- **Docker deployment** for easy server setup

## Prerequisites

### Required Software
1. **Node.js** (v18 or higher) - [Download](https://nodejs.org)
2. **Docker & Docker Compose** - [Download](https://docker.com)
3. **Git** (optional, for version control)

### System Requirements
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 2GB for application, additional space for log data
- **Network**: Local network access for vessel deployment

## Installation Steps

### Step 1: Create Project Structure

```bash
# Create main project directory
mkdir vessel-log-system
cd vessel-log-system

# Create subdirectories
mkdir server client
```

### Step 2: Setup Backend Server

```bash
# Navigate to server directory
cd server

# Initialize npm and install dependencies
npm init -y
npm install express cors jsonwebtoken bcryptjs @prisma/client xlsx multer socket.io
npm install -D prisma nodemon

# Create the server files (copy from artifacts above):
# - server.js (Backend API Server)
# - package.json (Backend Package.json) 
# - prisma/schema.prisma (Database Schema)

# Create environment file
cp .env.template .env
# Edit .env file with your specific configuration
```

### Step 3: Setup Database

```bash
# From the server directory
# Initialize Prisma
npx prisma init

# Copy the schema.prisma file content (from artifacts above)

# Generate Prisma client
npx prisma generate

# Setup database (will be done via Docker)
```

### Step 4: Setup Electron Client

```bash
# Navigate to client directory
cd ../client

# Create React app
npx create-react-app . --template typescript
# Or if you prefer JavaScript: npx create-react-app .

# Install additional dependencies
npm install antd axios moment xlsx
npm install -D electron electron-builder concurrently wait-on

# Create the client files (copy from artifacts above):
# - main.js (Electron Main Process)
# - preload.js (Electron Preload Script)
# - src/App.js (Main React App Component)
# - src/App.css (App Styles)
# - package.json (Client Package.json)
```

### Step 5: Docker Setup

```bash
# From the main project directory (vessel-log-system/)
# Create Docker files (copy from artifacts above):
# - docker-compose.yml
# - nginx.conf
# - server/Dockerfile

# Create uploads directory
mkdir -p server/uploads
```

## Launch Instructions

### Option A: Development Mode (Recommended for testing)

#### 1. Start Database
```bash
# Start only the database
docker-compose up database -d

# Wait for database to be ready (check with)
docker-compose logs database
```

#### 2. Start Backend Server
```bash
cd server

# Copy environment template
cp .env.template .env

# Setup database schema
npm run setup

# Start server in development mode
npm run dev
```

#### 3. Start Electron Client
```bash
# In a new terminal
cd client

# Start the Electron app in development mode
npm run electron-dev
```

### Option B: Production Mode (Docker deployment)

#### 1. Build and Deploy Everything
```bash
# From the main project directory
# Start all services
docker-compose up -d

# Check that everything is running
docker-compose ps
docker-compose logs api
```

#### 2. Install and Run Desktop Client
```bash
cd client

# Build the React app
npm run build

# Build Electron app for distribution
npm run dist

# Or run from build
npm run electron-build
```

## Initial Setup and Configuration

### 1. First Login
- **Default credentials**: username=`admin`, password=`admin123`
- **Vessel**: Select "Default Vessel" 
- **Change default password immediately** in production

### 2. Create Users
1. Login as admin
2. Click "Users" button in top menu
3. Add users for each department with appropriate roles:
   - **user**: View only access
   - **crew**: Can edit own logs
   - **chief**: Can edit logs + generate reports  
   - **admin**: Full access + user management

### 3. Configure Vessel Information
- Update vessel name and identifier in the database
- Add department-specific information (equipment, crew, etc.)

## Network Configuration

### Local Network Access
- Server runs on port `3001`
- Database on port `5432`
- Nginx proxy on port `80`
- Desktop clients connect to `http://vessel-server-ip:3001`

### External Access (Internet)
1. Configure port forwarding on vessel's router:
   - Forward port `80` to server machine
   - Optional: Configure SSL/TLS for port `443`
2. Update client configuration:
   - Set `REACT_APP_API_URL=http://your-vessel-external-ip`
3. Security considerations:
   - Use strong passwords
   - Consider VPN access instead of direct internet exposure
   - Enable SSL/TLS certificates

## Usage Guide

### Daily Operations
1. **Login** with department credentials
2. **Select date** in calendar sidebar
3. **Add log entries** using the "Add Log Entry" button
4. **View logs** from other departments (read-only unless admin)
5. **Edit own logs** by clicking the edit button

### Monthly Reports
1. Login as **chief** or **admin**
2. Navigate to desired month in calendar
3. Click **"Export"** button to generate Excel report
4. Report includes all departments' logs organized by date

### Data Migration
- **Export legacy data**: Use monthly export feature
- **Import from Excel**: Admin can upload Excel files in the same format
- **Backup**: Regular database backups recommended

## Troubleshooting

### Common Issues

**1. Connection refused errors**
```bash
# Check if services are running
docker-compose ps

# Check API health
curl http://localhost:3001/health

# View logs
docker-compose logs api
docker-compose logs database
```

**2. Database connection issues**
```bash
# Reset database
docker-compose down
docker volume rm vessel-log-system_postgres_data
docker-compose up database -d

# Wait and then setup schema
cd server
npm run setup
```

**3. Client can't connect to server**
- Verify `REACT_APP_API_URL` in client `.env`
- Check network connectivity
- Ensure firewall allows traffic on port 3001

**4. Permission denied errors**
- Check user roles in database
- Verify JWT token is valid
- Try logging out and back in

### Development Tools

**Access Database directly**
```bash
cd server
npx prisma studio
# Opens web interface at http://localhost:5555
```

**View Logs**
```bash
# API server logs
docker-compose logs -f api

# Database logs  
docker-compose logs -f database

# All services
docker-compose logs -f
```

**Restart Services**
```bash
# Restart specific service
docker-compose restart api

# Restart all services
docker-compose restart

# Rebuild and restart
docker-compose up --build -d
```

## File Structure

```
vessel-log-system/
├── docker-compose.yml
├── nginx.conf
├── .env.template
├── server/
│   ├── package.json
│   ├── server.js
│   ├── Dockerfile
│   ├── .env
│   ├── prisma/
│   │   └── schema.prisma
│   └── uploads/
└── client/
    ├── package.json
    ├── main.js
    ├── preload.js
    ├── src/
    │   ├── App.js
    │   └── App.css
    └── build/ (after npm run build)
```

## Production Deployment Checklist

- [ ] Change default admin password
- [ ] Update JWT_SECRET in .env
- [ ] Configure vessel-specific identifier
- [ ] Setup SSL certificates for external access
- [ ] Configure firewall rules
- [ ] Setup automated backups
- [ ] Test Excel import/export functionality
- [ ] Train users on system usage
- [ ] Document vessel-specific procedures

## Support

For issues or questions:
1. Check logs: `docker-compose logs`
2. Verify network connectivity
3. Check user permissions and roles
4. Restart services if needed

**Default Login Credentials:**
- Username: `admin`
- Password: `admin123`
- **⚠️ CHANGE IMMEDIATELY IN PRODUCTION**
