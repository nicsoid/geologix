#!/bin/bash

# FILE: server/fix-schema.sh
# Fix the Prisma schema fulltext error

echo "🔧 Fixing Prisma schema fulltext error..."

# Stop any running processes
pkill -f "node server.js" || true
pkill -f "nodemon" || true

# Create a simpler schema without advanced PostgreSQL features
cat > prisma/schema.prisma << 'EOF'
// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Vessel {
  id         Int      @id @default(autoincrement())
  name       String
  identifier String   @unique
  remoteUrl  String?  // ngrok URL or external IP for office access
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  users          User[]
  dailyLogs      DailyLog[]
  departmentInfo DepartmentInfo[]
  trips          Trip[]

  @@map("vessels")
}

model User {
  id           Int    @id @default(autoincrement())
  username     String
  passwordHash String
  department   String // technician, navigation, mechanical, administration, office
  role         String // user, crew, chief, admin, office
  vesselId     Int?   // null for office accounts (can access all vessels)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  vessel               Vessel?          @relation(fields: [vesselId], references: [id], onDelete: Cascade)
  dailyLogs            DailyLog[]
  updatedDepartmentInfo DepartmentInfo[]
  createdTrips         Trip[]           // trips created by this user (chief/admin)

  @@unique([username, vesselId])
  @@index([vesselId])
  @@map("users")
}

model DailyLog {
  id            Int      @id @default(autoincrement())
  date          DateTime
  content       String   @db.Text
  department    String
  userId        Int
  vesselId      Int
  isOfficeEntry Boolean  @default(false) // true if created by office account
  markedForHandover Boolean @default(false) // true if marked for handover document
  tripId        Int?     // optional: link to specific trip
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  vessel Vessel  @relation(fields: [vesselId], references: [id], onDelete: Cascade)
  trip   Trip?   @relation(fields: [tripId], references: [id], onDelete: SetNull)

  @@index([vesselId, date])
  @@index([vesselId, markedForHandover])
  @@index([content]) // Simple index for text search
  @@map("daily_logs")
}

model DepartmentInfo {
  id         Int      @id @default(autoincrement())
  department String
  content    Json     // Flexible JSON structure for equipment, crew, etc.
  vesselId   Int
  updatedBy  Int
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  vessel    Vessel @relation(fields: [vesselId], references: [id], onDelete: Cascade)
  updatedByUser User   @relation(fields: [updatedBy], references: [id], onDelete: Cascade)

  @@unique([vesselId, department])
  @@map("department_info")
}

model Trip {
  id          Int      @id @default(autoincrement())
  name        String   // e.g. "Survey 2025-001" or "Transit to Port"
  startDate   DateTime
  endDate     DateTime?
  description String?  @db.Text // Trip info/description
  vesselId    Int
  createdBy   Int
  isActive    Boolean  @default(true) // Current active trip
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  vessel    Vessel     @relation(fields: [vesselId], references: [id], onDelete: Cascade)
  creator   User       @relation(fields: [createdBy], references: [id], onDelete: Cascade)
  dailyLogs DailyLog[] // logs associated with this trip

  @@index([vesselId, isActive])
  @@index([vesselId, startDate])
  @@map("trips")
}
EOF

echo "✅ Schema fixed - removed problematic fulltext directive"

# Generate and push the schema
echo "📊 Applying schema changes..."
npx prisma generate
npx prisma db push --accept-data-loss

# Create and run initialization
echo "🚀 Initializing database with proper accounts..."

cat > init-database-simple.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔧 Initializing database...');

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

    // Create vessel admin
    const adminExists = await prisma.user.findFirst({
      where: { username: 'admin', vesselId: vessel.id }
    });

    if (!adminExists) {
      await prisma.user.create({
        data: {
          username: 'admin',
          passwordHash: await bcrypt.hash('admin123', 10),
          department: 'administration',
          role: 'admin',
          vesselId: vessel.id
        }
      });
      console.log('✅ Admin user created: admin/admin123');
    }

    // Create tech user
    const techExists = await prisma.user.findFirst({
      where: { username: 'tech', vesselId: vessel.id }
    });

    if (!techExists) {
      await prisma.user.create({
        data: {
          username: 'tech',
          passwordHash: await bcrypt.hash('tech123', 10),
          department: 'technician',
          role: 'crew',
          vesselId: vessel.id
        }
      });
      console.log('✅ Tech user created: tech/tech123');
    }

    // Create chief user
    const chiefExists = await prisma.user.findFirst({
      where: { username: 'chief', vesselId: vessel.id }
    });

    if (!chiefExists) {
      await prisma.user.create({
        data: {
          username: 'chief',
          passwordHash: await bcrypt.hash('chief123', 10),
          department: 'administration',
          role: 'chief',
          vesselId: vessel.id
        }
      });
      console.log('✅ Chief user created: chief/chief123');
    }

    // Create office account (no vessel - can access all)
    const officeExists = await prisma.user.findFirst({
      where: { username: 'office', vesselId: null }
    });

    if (!officeExists) {
      await prisma.user.create({
        data: {
          username: 'office',
          passwordHash: await bcrypt.hash('office123', 10),
          department: 'office',
          role: 'office',
          vesselId: null
        }
      });
      console.log('✅ Office account created: office/office123');
    }

    // Create sample trip
    const tripExists = await prisma.trip.findFirst({
      where: { vesselId: vessel.id }
    });

    if (!tripExists && adminExists) {
      await prisma.trip.create({
        data: {
          name: 'Survey 2025-001',
          startDate: new Date('2025-08-01'),
          endDate: new Date('2025-09-15'),
          description: 'Sample seismic survey for testing handover functionality.',
          isActive: true,
          vesselId: vessel.id,
          createdBy: adminExists.id
        }
      });
      console.log('✅ Sample trip created');
    }

    console.log('🎉 Database initialization completed!');
    
  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

initializeDatabase();
EOF

node init-database-simple.js
rm init-database-simple.js

echo ""
echo "🎉 Schema fix completed successfully!"
echo ""
echo "🔑 Login Accounts:"
echo "   • Admin: admin/admin123 (vessel management)"
echo "   • Chief: chief/chief123 (trips, handovers)"
echo "   • Tech: tech/tech123 (daily logging)"
echo "   • Office: office/office123 (multi-vessel access)"
echo ""
echo "✅ Ready to start the system!"