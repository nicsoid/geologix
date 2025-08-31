#!/bin/bash

# FILE: vessel-log-system/restructure-app.sh
# Complete Code Restructure Script - Breaks down monolithic App.js into proper components

echo "🔧 Restructuring Vessel Daily Log System into proper components..."

# Check if we're in the right directory
if [ ! -d "client" ] || [ ! -d "server" ]; then
    echo "❌ Please run this script from the vessel-log-system directory"
    exit 1
fi

# Stop any running processes
echo "🛑 Stopping running processes..."
pkill -f "node server.js" || true
pkill -f "electron" || true 
pkill -f "react-scripts" || true
pkill -f "nodemon" || true
sleep 2

# Create proper component directory structure
echo "📁 Creating component directory structure..."
cd client/src

# Create all necessary directories
mkdir -p components/{Layout,Modals,UserManagement}

echo "✅ Directory structure created"

echo "📝 Component files have been prepared in the artifacts above"
echo "ℹ️  Please copy each component from the artifacts into their respective files:"
echo ""
echo "📂 Main App:"
echo "   → Copy 'Main App Component' to: client/src/App.js"
echo ""
echo "📂 Core Components:"
echo "   → Copy 'Login Modal Component' to: client/src/components/LoginModal.js"
echo ""
echo "📂 Layout Components:"
echo "   → Copy 'App Header Component' to: client/src/components/Layout/AppHeader.js"
echo "   → Copy 'App Sidebar Component' to: client/src/components/Layout/AppSidebar.js"
echo "   → Copy 'Logs Content Component' to: client/src/components/Layout/LogsContent.js"
echo ""
echo "📂 Modal Components:"
echo "   → Copy 'Log Entry Modal Component' to: client/src/components/Modals/LogEntryModal.js"
echo "   → Copy 'User Management Modal Component' to: client/src/components/Modals/UserManagementModal.js"
echo "   → Copy 'Search Modal Component' to: client/src/components/Modals/SearchModal.js"
echo "   → Copy 'Trip Modal Component' to: client/src/components/Modals/TripModal.js"
echo "   → Copy 'Import Modal Component' to: client/src/components/Modals/ImportModal.js"
echo ""
echo "📂 User Management:"
echo "   → Copy 'Vessel User Management Component' to: client/src/components/UserManagement/VesselUserManagement.js"
echo ""
echo "🗄️  Database Fix:"
echo "   → Copy 'Database Hotfix Script' to: server/fix-database-hotfix.sh"
echo "   → Run: cd server && chmod +x fix-database-hotfix.sh && ./fix-database-hotfix.sh"
echo ""
echo "🎯 After copying all files, run:"
echo "   ./quick-start.sh"
echo ""
echo "🔑 Login Accounts:"
echo "   • Admin: admin/admin123"
echo "   • Chief: chief/chief123" 
echo "   • Tech: tech/tech123"
echo "   • Office: office/office123"
echo ""
echo "✨ New Features Available:"
echo "   🔍 Advanced search with filters"
echo "   🚢 Trip management for chiefs"
echo "   📋 Handover marking and reports"
echo "   📂 Enhanced Excel import/export"
echo "   👥 Role-based user management"
echo "   🌐 Multi-vessel office access"
echo ""
echo "📋 Component Structure:"
echo "client/src/"
echo "├── App.js (Main application)"
echo "├── components/"
echo "│   ├── LoginModal.js"
echo "│   ├── Layout/"
echo "│   │   ├── AppHeader.js"
echo "│   │   ├── AppSidebar.js"
echo "│   │   └── LogsContent.js"
echo "│   ├── Modals/"
echo "│   │   ├── LogEntryModal.js"
echo "│   │   ├── UserManagementModal.js"
echo "│   │   ├── SearchModal.js"
echo "│   │   ├── TripModal.js"
echo "│   │   └── ImportModal.js"
echo "│   └── UserManagement/"
echo "│       └── VesselUserManagement.js"
echo "└── App.css"

cd ../..

echo ""
echo "🎉 Component restructuring guide complete!"
echo "📖 All component code is provided in the artifacts above"
echo "🔧 Copy each component to its designated file path and run the system"
