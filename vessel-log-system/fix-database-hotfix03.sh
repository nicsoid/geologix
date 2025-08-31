#!/bin/bash

# Quick fix for the database vesselId null issue
# FILE: server/fix-database-hotfix.sh

echo "🔧 Fixing database vesselId null issue..."

cd server

# Create proper initialization script
cat > init-database-fixed.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔧 Initializing database with fixed queries...');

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
      where: { 
        username: 'admin', 
        vesselId: vessel.id 
      }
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
      where: { 
        username: 'tech', 
        vesselId: vessel.id 
      }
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
      where: { 
        username: 'chief', 
        vesselId: vessel.id 
      }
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

    // Create office account (FIXED: properly handle null vesselId)
    const officeUser = await prisma.user.findFirst({
      where: { 
        username: 'office',
        vesselId: null
      }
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

    // Create a sample trip for testing
    const existingTrip = await prisma.trip.findFirst({
      where: { vesselId: vessel.id }
    });

    if (!existingTrip) {
      const trip = await prisma.trip.create({
        data: {
          name: 'Survey 2025-001',
          startDate: new Date('2025-08-01'),
          endDate: new Date('2025-09-15'),
          description: 'Seismic survey in North Sea area. Multi-vessel operation with advanced equipment deployment.',
          isActive: true,
          vesselId: vessel.id,
          createdBy: adminUser ? adminUser.id : chiefUser.id
        }
      });
      console.log('✅ Sample trip created for testing');
    }

    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

initializeDatabase();
EOF

# Run the fixed initialization
echo "🚀 Running fixed database initialization..."
node init-database-fixed.js

# Clean up
rm init-database-fixed.js

echo "✅ Database hotfix completed!"
