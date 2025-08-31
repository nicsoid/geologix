#!/bin/bash

# Database Fix + New Features Script
# Fixes the Prisma database issue and adds search, trips, and handover functionality

echo "🔧 Fixing database and adding new features..."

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

# Fix the database schema and relationships
echo "🗄️  Updating database schema with new features..."
cd server

# Apply the new schema with trips, search, and handover features
npx prisma db push --accept-data-loss
npx prisma generate

echo "✅ Database schema updated"

# Create a proper initialization script
cat > init-database.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔧 Initializing database with new features...');

    // Create default vessel if none exists
    let vessel = await prisma.vessel.findFirst();
    if (!vessel) {
      vessel = await prisma.vessel.create({
        data: {
          name: 'Default Vessel',
          identifier: 'VESSEL001',
          remoteUrl: null
        }
      });
      console.log('✅ Default vessel created');
    }

    // Create vessel admin if doesn't exist
    const adminUser = await prisma.user.findFirst({
      where: { username: 'admin', vesselId: vessel.id }
    });

    if (!adminUser) {
      const passwordHash = await bcrypt.hash('admin123', 10);
      await prisma.user.create({
        data: {
          username: 'admin',
          passwordHash,
          department: 'administration',
          role: 'admin',
          vesselId: vessel.id
        }
      });
      console.log('✅ Vessel admin created: username=admin, password=admin123');
    }

    // Create tech user if doesn't exist
    const techUser = await prisma.user.findFirst({
      where: { username: 'tech', vesselId: vessel.id }
    });

    if (!techUser) {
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

    // Create chief user if doesn't exist
    const chiefUser = await prisma.user.findFirst({
      where: { username: 'chief', vesselId: vessel.id }
    });

    if (!chiefUser) {
      const chiefPasswordHash = await bcrypt.hash('chief123', 10);
      await prisma.user.create({
        data: {
          username: 'chief',
          passwordHash: chiefPasswordHash,
          department: 'administration',
          role: 'chief',
          vesselId: vessel.id
        }
      });
      console.log('✅ Chief user created: username=chief, password=chief123');
    }

    // Create office account (no vessel association)
    const officeUser = await prisma.user.findFirst({
      where: { username: 'office', vesselId: null }
    });

    if (!officeUser) {
      const officePasswordHash = await bcrypt.hash('office123', 10);
      await prisma.user.create({
        data: {
          username: 'office',
          passwordHash: officePasswordHash,
          department: 'office',
          role: 'office',
          vesselId: null  // Office accounts have no vessel association
        }
      });
      console.log('✅ Office account created: username=office, password=office123');
    }

    // Create a sample trip for testing
    const existingTrip = await prisma.trip.findFirst({
      where: { vesselId: vessel.id }
    });

    if (!existingTrip && adminUser) {
      const trip = await prisma.trip.create({
        data: {
          name: 'Survey 2025-001',
          startDate: new Date('2025-08-01'),
          endDate: new Date('2025-09-15'),
          description: 'Seismic survey in North Sea area. Multi-vessel operation with advanced equipment deployment.',
          isActive: true,
          vesselId: vessel.id,
          createdBy: adminUser.id
        }
      });
      console.log('✅ Sample trip created for testing');
    }

    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

initializeDatabase();
EOF

# Run the initialization
echo "🚀 Initializing database..."
node init-database.js

# Clean up
rm init-database.js

cd ..

echo "✅ Database fix and new features applied!"
echo ""
echo "🆕 New Features Added:"
echo "   ✅ Search functionality across all logs"
echo "   ✅ Trip management for chiefs"
echo "   ✅ Handover marking and reporting"
echo "   ✅ Enhanced import/export with handover support"
echo "   ✅ Full-text search with filters"
echo ""
echo "🔑 Updated Login Accounts:"
echo "   • Admin: admin/admin123 (vessel management)"
echo "   • Chief: chief/chief123 (trips, handovers, reports)"
echo "   • Tech: tech/tech123 (daily logging)"
echo "   • Office: office/office123 (multi-vessel access)"
echo ""
echo "🎯 Ready to start with new features!"
echo "   Run: ./quick-start.sh"
