const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const XLSX = require("xlsx");
const multer = require("multer");
const path = require("path");

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;
const JWT_SECRET =
  process.env.JWT_SECRET || "your-secret-key-change-in-production";

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use("/uploads", express.static("uploads"));

// File upload configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});
const upload = multer({ storage: storage });

// Auth middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Routes

// Auth routes
app.post("/api/login", async (req, res) => {
  try {
    const { username, password, vesselId } = req.body;

    let user;
    if (vesselId === "office") {
      // Office account login (no specific vessel)
      user = await prisma.user.findFirst({
        where: {
          username,
          role: { in: ["office", "admin"] },
          vesselId: null,
        },
      });
    } else {
      // Regular vessel user login
      user = await prisma.user.findFirst({
        where: {
          username,
          vesselId: parseInt(vesselId),
        },
      });
    }

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        department: user.department,
        role: user.role,
        vesselId: user.vesselId,
      },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        department: user.department,
        role: user.role,
        vesselId: user.vesselId,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
});

// Vessel routes
app.get("/api/vessels", async (req, res) => {
  try {
    const vessels = await prisma.vessel.findMany();
    res.json(vessels);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch vessels" });
  }
});

// Daily logs routes
app.get("/api/logs", authenticateToken, async (req, res) => {
  try {
    const { date, month, year, search, department, markedForHandover, tripId } =
      req.query;
    const vesselId = req.user.vesselId;

    let dateFilter = {};
    let searchFilter = {};

    if (date) {
      // Single day
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      dateFilter = {
        date: {
          gte: startDate,
          lt: endDate,
        },
      };
    } else if (month && year) {
      // Monthly view
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 1);
      dateFilter = {
        date: {
          gte: startDate,
          lt: endDate,
        },
      };
    }

    // Search functionality
    if (search) {
      searchFilter = {
        content: {
          contains: search,
          mode: "insensitive",
        },
      };
    }

    // Additional filters
    let additionalFilters = {};
    if (department) additionalFilters.department = department;
    if (markedForHandover === "true")
      additionalFilters.markedForHandover = true;
    if (tripId) additionalFilters.tripId = parseInt(tripId);

    const logs = await prisma.dailyLog.findMany({
      where: {
        vesselId,
        ...dateFilter,
        ...searchFilter,
        ...additionalFilters,
      },
      include: {
        user: {
          select: { username: true, department: true },
        },
        trip: {
          select: { name: true, id: true },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    res.json(logs);
  } catch (error) {
    console.error("Fetch logs error:", error);
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

app.post("/api/logs", authenticateToken, async (req, res) => {
  try {
    const { date, content, department, markedForHandover, tripId } = req.body;
    const userId = req.user.userId;
    const vesselId = req.user.vesselId;

    const log = await prisma.dailyLog.create({
      data: {
        date: new Date(date),
        content,
        department: department || req.user.department,
        markedForHandover: markedForHandover || false,
        tripId: tripId ? parseInt(tripId) : null,
        userId,
        vesselId,
      },
      include: {
        user: {
          select: { username: true, department: true },
        },
        trip: {
          select: { name: true, id: true },
        },
      },
    });

    res.status(201).json(log);
  } catch (error) {
    console.error("Create log error:", error);
    res.status(500).json({ error: "Failed to create log" });
  }
});

app.put("/api/logs/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { content, markedForHandover, tripId } = req.body;
    const userId = req.user.userId;
    const userRole = req.user.role;

    // Check permissions
    const existingLog = await prisma.dailyLog.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existingLog) {
      return res.status(404).json({ error: "Log not found" });
    }

    // Users can only edit their own logs, admins can edit all
    if (userRole !== "admin" && existingLog.userId !== userId) {
      return res.status(403).json({ error: "Permission denied" });
    }

    const updatedLog = await prisma.dailyLog.update({
      where: { id: parseInt(id) },
      data: {
        content,
        ...(markedForHandover !== undefined && { markedForHandover }),
        ...(tripId !== undefined && {
          tripId: tripId ? parseInt(tripId) : null,
        }),
      },
      include: {
        user: {
          select: { username: true, department: true },
        },
        trip: {
          select: { name: true, id: true },
        },
      },
    });

    res.json(updatedLog);
  } catch (error) {
    console.error("Update log error:", error);
    res.status(500).json({ error: "Failed to update log" });
  }
});

// Trip management routes (chief/admin only)
app.get("/api/trips", authenticateToken, async (req, res) => {
  try {
    if (!["chief", "admin"].includes(req.user.role)) {
      return res.status(403).json({ error: "Chief or admin access required" });
    }

    const vesselId = req.user.vesselId;

    const trips = await prisma.trip.findMany({
      where: { vesselId },
      include: {
        creator: {
          select: { username: true },
        },
        _count: {
          select: { dailyLogs: true },
        },
      },
      orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
    });

    res.json(trips);
  } catch (error) {
    console.error("Fetch trips error:", error);
    res.status(500).json({ error: "Failed to fetch trips" });
  }
});

app.post("/api/trips", authenticateToken, async (req, res) => {
  try {
    if (!["chief", "admin"].includes(req.user.role)) {
      return res.status(403).json({ error: "Chief or admin access required" });
    }

    const { name, startDate, endDate, description, isActive } = req.body;
    const userId = req.user.userId;
    const vesselId = req.user.vesselId;

    // If setting as active, deactivate other active trips
    if (isActive) {
      await prisma.trip.updateMany({
        where: { vesselId, isActive: true },
        data: { isActive: false },
      });
    }

    const trip = await prisma.trip.create({
      data: {
        name,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        description,
        isActive: isActive || false,
        vesselId,
        createdBy: userId,
      },
      include: {
        creator: {
          select: { username: true },
        },
      },
    });

    res.status(201).json(trip);
  } catch (error) {
    console.error("Create trip error:", error);
    res.status(500).json({ error: "Failed to create trip" });
  }
});

app.put("/api/trips/:id", authenticateToken, async (req, res) => {
  try {
    if (!["chief", "admin"].includes(req.user.role)) {
      return res.status(403).json({ error: "Chief or admin access required" });
    }

    const { id } = req.params;
    const { name, startDate, endDate, description, isActive } = req.body;
    const vesselId = req.user.vesselId;

    // If setting as active, deactivate other active trips
    if (isActive) {
      await prisma.trip.updateMany({
        where: { vesselId, isActive: true, id: { not: parseInt(id) } },
        data: { isActive: false },
      });
    }

    const trip = await prisma.trip.update({
      where: { id: parseInt(id) },
      data: {
        name,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        description,
        isActive: isActive || false,
      },
      include: {
        creator: {
          select: { username: true },
        },
      },
    });

    res.json(trip);
  } catch (error) {
    console.error("Update trip error:", error);
    res.status(500).json({ error: "Failed to update trip" });
  }
});

// Search functionality
app.get("/api/search", authenticateToken, async (req, res) => {
  try {
    const { query, department, dateFrom, dateTo, markedForHandover } =
      req.query;
    const vesselId = req.user.vesselId;

    if (!query || query.trim().length < 2) {
      return res.json([]);
    }

    let filters = {
      vesselId,
      content: {
        contains: query.trim(),
        mode: "insensitive",
      },
    };

    // Add optional filters
    if (department) filters.department = department;
    if (markedForHandover === "true") filters.markedForHandover = true;

    if (dateFrom || dateTo) {
      filters.date = {};
      if (dateFrom) filters.date.gte = new Date(dateFrom);
      if (dateTo) filters.date.lte = new Date(dateTo);
    }

    const results = await prisma.dailyLog.findMany({
      where: filters,
      include: {
        user: {
          select: { username: true, department: true },
        },
        trip: {
          select: { name: true, id: true },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 50, // Limit results for performance
    });

    res.json(results);
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

// Handover report generation
app.get("/api/handover/:tripId", authenticateToken, async (req, res) => {
  try {
    if (!["chief", "admin"].includes(req.user.role)) {
      return res.status(403).json({ error: "Chief or admin access required" });
    }

    const { tripId } = req.params;
    const vesselId = req.user.vesselId;

    // Get trip details
    const trip = await prisma.trip.findFirst({
      where: { id: parseInt(tripId), vesselId },
    });

    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    // Get all logs marked for handover within trip dates
    const logs = await prisma.dailyLog.findMany({
      where: {
        vesselId,
        markedForHandover: true,
        date: {
          gte: trip.startDate,
          ...(trip.endDate && { lte: trip.endDate }),
        },
      },
      include: {
        user: {
          select: { username: true, department: true },
        },
      },
      orderBy: [{ date: "asc" }, { department: "asc" }],
    });

    // Group by date and department for handover report
    const handoverData = {
      trip,
      logs,
      generatedBy: req.user.username,
      generatedAt: new Date(),
      logCount: logs.length,
      departments: [...new Set(logs.map((log) => log.department))],
      dateRange: {
        from: trip.startDate,
        to: trip.endDate || new Date(),
      },
    };

    res.json(handoverData);
  } catch (error) {
    console.error("Handover report error:", error);
    res.status(500).json({ error: "Failed to generate handover report" });
  }
});

// Mark/unmark logs for handover
app.patch("/api/logs/:id/handover", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { markedForHandover } = req.body;
    const userId = req.user.userId;
    const userRole = req.user.role;

    // Check permissions - users can mark their own logs, chiefs/admins can mark any
    const existingLog = await prisma.dailyLog.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existingLog) {
      return res.status(404).json({ error: "Log not found" });
    }

    if (
      !["chief", "admin"].includes(userRole) &&
      existingLog.userId !== userId
    ) {
      return res.status(403).json({ error: "Permission denied" });
    }

    const updatedLog = await prisma.dailyLog.update({
      where: { id: parseInt(id) },
      data: { markedForHandover: Boolean(markedForHandover) },
      include: {
        user: {
          select: { username: true, department: true },
        },
        trip: {
          select: { name: true, id: true },
        },
      },
    });

    res.json(updatedLog);
  } catch (error) {
    console.error("Update handover marker error:", error);
    res.status(500).json({ error: "Failed to update handover marker" });
  }
});

// Department info routes
app.get(
  "/api/department-info/:department",
  authenticateToken,
  async (req, res) => {
    try {
      const { department } = req.params;
      const vesselId = req.user.vesselId;

      const info = await prisma.departmentInfo.findFirst({
        where: {
          department,
          vesselId,
        },
      });

      res.json(info || { department, content: {} });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch department info" });
    }
  }
);

app.put(
  "/api/department-info/:department",
  authenticateToken,
  async (req, res) => {
    try {
      const { department } = req.params;
      const { content } = req.body;
      const userId = req.user.userId;
      const vesselId = req.user.vesselId;
      const userRole = req.user.role;

      // Check permissions (crew or admin can edit)
      if (!["crew", "admin"].includes(userRole)) {
        return res.status(403).json({ error: "Permission denied" });
      }

      const info = await prisma.departmentInfo.upsert({
        where: {
          vesselId_department: {
            vesselId,
            department,
          },
        },
        update: {
          content,
          updatedBy: userId,
        },
        create: {
          department,
          content,
          vesselId,
          updatedBy: userId,
        },
      });

      res.json(info);
    } catch (error) {
      console.error("Update department info error:", error);
      res.status(500).json({ error: "Failed to update department info" });
    }
  }
);

// Excel export (enhanced with handover support)
app.get("/api/export/logs", authenticateToken, async (req, res) => {
  try {
    const { month, year, type, tripId } = req.query; // type: daily, weekly, monthly, handover
    const vesselId = req.user.vesselId;

    // Check permissions (crew or above can export regular reports, chief+ can export handover)
    if (!["crew", "chief", "admin"].includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }

    if (type === "handover" && !["chief", "admin"].includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: "Chief or admin access required for handover reports" });
    }

    let startDate, endDate, logs;
    let filename = "daily-logs";

    if (type === "handover" && tripId) {
      // Handover report for specific trip
      const trip = await prisma.trip.findFirst({
        where: { id: parseInt(tripId), vesselId },
      });

      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }

      logs = await prisma.dailyLog.findMany({
        where: {
          vesselId,
          markedForHandover: true,
          date: {
            gte: trip.startDate,
            ...(trip.endDate && { lte: trip.endDate }),
          },
        },
        include: {
          user: {
            select: { username: true, department: true },
          },
          trip: {
            select: { name: true },
          },
        },
        orderBy: [{ date: "asc" }, { department: "asc" }],
      });

      filename = `handover-${trip.name.replace(/[^a-zA-Z0-9]/g, "-")}`;
    } else {
      // Regular monthly/date range export
      if (month && year) {
        startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
        endDate = new Date(parseInt(year), parseInt(month), 1);
        filename = `daily-logs-${year}-${month.padStart(2, "0")}`;
      } else {
        // Default to current month
        const now = new Date();
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        filename = `daily-logs-${now.getFullYear()}-${(now.getMonth() + 1)
          .toString()
          .padStart(2, "0")}`;
      }

      logs = await prisma.dailyLog.findMany({
        where: {
          vesselId,
          date: {
            gte: startDate,
            lt: endDate,
          },
        },
        include: {
          user: {
            select: { username: true, department: true },
          },
          trip: {
            select: { name: true },
          },
        },
        orderBy: [{ date: "asc" }, { department: "asc" }],
      });
    }

    // Create Excel workbook
    const workbook = XLSX.utils.book_new();

    // Group logs by date
    const logsByDate = logs.reduce((acc, log) => {
      const dateKey = log.date.toISOString().split("T")[0];
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(log);
      return acc;
    }, {});

    // Create worksheet data
    const worksheetData = [];

    // Add headers
    if (type === "handover") {
      worksheetData.push(["=== HANDOVER REPORT ===", "", "", "", ""]);
      worksheetData.push([
        "Trip:",
        tripId ? `Trip ID ${tripId}` : "All marked entries",
        "",
        "",
        "",
      ]);
      worksheetData.push([
        "Generated:",
        new Date().toISOString().split("T")[0],
        "",
        "",
        "",
      ]);
      worksheetData.push(["By:", req.user.username, "", "", ""]);
      worksheetData.push(["", "", "", "", ""]);
    }

    worksheetData.push([
      "Date",
      "Department",
      "User",
      "Content",
      "Handover",
      "Trip",
    ]);

    Object.entries(logsByDate).forEach(([date, dayLogs]) => {
      // Add date header
      worksheetData.push([`=== ${date} ===`, "", "", "", "", ""]);

      // Add department logs
      dayLogs.forEach((log) => {
        worksheetData.push([
          date,
          log.department,
          log.user.username,
          log.content,
          log.markedForHandover ? "YES" : "NO",
          log.trip?.name || "",
        ]);
      });

      // Add empty row for spacing
      worksheetData.push(["", "", "", "", "", ""]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      type === "handover" ? "Handover Report" : "Daily Logs"
    );

    // Generate buffer
    const excelBuffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}.xlsx"`
    );
    res.send(excelBuffer);
  } catch (error) {
    console.error("Export error:", error);
    res.status(500).json({ error: "Failed to export logs" });
  }
});

// Enhanced Excel import with handover and trip support
app.post(
  "/api/import/logs",
  authenticateToken,
  upload.single("excel"),
  async (req, res) => {
    try {
      if (!["admin", "chief"].includes(req.user.role)) {
        return res
          .status(403)
          .json({ error: "Admin or chief access required" });
      }

      const workbook = XLSX.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      let importedCount = 0;
      let currentDate = null;
      const results = {
        imported: 0,
        skipped: 0,
        errors: [],
      };

      for (let i = 0; i < data.length; i++) {
        const row = data[i];

        try {
          if (row[0] && row[0].toString().startsWith("===")) {
            // Extract date from header like "=== 2025-01-15 ==="
            const dateMatch = row[0].match(/(\d{4}-\d{2}-\d{2})/);
            if (dateMatch) {
              currentDate = new Date(dateMatch[1]);
            }
          } else if (
            row.length >= 4 &&
            row[0] &&
            row[1] &&
            row[2] &&
            currentDate
          ) {
            // Handle both old format (4 columns) and new format (6 columns)
            const [
              dateOrDept,
              userOrDept,
              contentOrUser,
              createdAtOrContent,
              handoverFlag,
              tripName,
            ] = row;

            let department,
              username,
              content,
              markedForHandover = false;

            if (row.length >= 6) {
              // New format with date, department, user, content, handover, trip
              department = userOrDept?.toString();
              username = contentOrUser?.toString();
              content = createdAtOrContent?.toString();
              markedForHandover =
                handoverFlag?.toString().toLowerCase() === "yes";
            } else {
              // Old format: department, user, content, timestamp
              department = dateOrDept?.toString();
              username = userOrDept?.toString();
              content = contentOrUser?.toString();
            }

            if (!department || !username || !content) {
              results.skipped++;
              continue;
            }

            // Find user
            const user = await prisma.user.findFirst({
              where: {
                username: username,
                vesselId: req.user.vesselId,
              },
            });

            if (!user) {
              results.errors.push(`Row ${i + 1}: User "${username}" not found`);
              results.skipped++;
              continue;
            }

            // Check if log already exists (avoid duplicates)
            const existingLog = await prisma.dailyLog.findFirst({
              where: {
                date: currentDate,
                content: content,
                userId: user.id,
                vesselId: req.user.vesselId,
              },
            });

            if (existingLog) {
              results.skipped++;
              continue;
            }

            // Create the log entry
            await prisma.dailyLog.create({
              data: {
                date: currentDate,
                content: content,
                department: department,
                markedForHandover: markedForHandover,
                userId: user.id,
                vesselId: req.user.vesselId,
              },
            });

            results.imported++;
          }
        } catch (rowError) {
          results.errors.push(`Row ${i + 1}: ${rowError.message}`);
          results.skipped++;
        }
      }

      res.json({
        message: `Import completed: ${results.imported} imported, ${results.skipped} skipped`,
        results,
      });
    } catch (error) {
      console.error("Import error:", error);
      res.status(500).json({ error: "Failed to import logs" });
    }
  }
);

// Vessel management routes (admin only)
app.get("/api/admin/vessels", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    const vessels = await prisma.vessel.findMany({
      include: {
        _count: {
          select: { users: true, dailyLogs: true },
        },
      },
    });

    res.json(vessels);
  } catch (error) {
    console.error("Fetch vessels error:", error);
    res.status(500).json({ error: "Failed to fetch vessels" });
  }
});

app.post("/api/admin/vessels", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { name, identifier, remoteUrl } = req.body;

    const vessel = await prisma.vessel.create({
      data: {
        name,
        identifier,
        remoteUrl: remoteUrl || null,
      },
    });

    res.status(201).json(vessel);
  } catch (error) {
    if (error.code === "P2002") {
      res.status(400).json({ error: "Vessel identifier already exists" });
    } else {
      console.error("Create vessel error:", error);
      res.status(500).json({ error: "Failed to create vessel" });
    }
  }
});

app.put("/api/admin/vessels/:id", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { id } = req.params;
    const { name, identifier, remoteUrl } = req.body;

    const vessel = await prisma.vessel.update({
      where: { id: parseInt(id) },
      data: {
        name,
        identifier,
        remoteUrl: remoteUrl || null,
      },
    });

    res.json(vessel);
  } catch (error) {
    console.error("Update vessel error:", error);
    res.status(500).json({ error: "Failed to update vessel" });
  }
});

// Office account routes - cross-vessel access
app.get("/api/office/vessels", authenticateToken, async (req, res) => {
  try {
    if (!["admin", "office"].includes(req.user.role)) {
      return res.status(403).json({ error: "Office or admin access required" });
    }

    const vessels = await prisma.vessel.findMany({
      select: {
        id: true,
        name: true,
        identifier: true,
        remoteUrl: true,
        _count: {
          select: { dailyLogs: true },
        },
      },
    });

    res.json(vessels);
  } catch (error) {
    console.error("Fetch office vessels error:", error);
    res.status(500).json({ error: "Failed to fetch vessels" });
  }
});

app.get("/api/office/logs/:vesselId", authenticateToken, async (req, res) => {
  try {
    if (!["admin", "office"].includes(req.user.role)) {
      return res.status(403).json({ error: "Office or admin access required" });
    }

    const { vesselId } = req.params;
    const { date, month, year } = req.query;

    let dateFilter = {};

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      dateFilter = {
        date: {
          gte: startDate,
          lt: endDate,
        },
      };
    } else if (month && year) {
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 1);
      dateFilter = {
        date: {
          gte: startDate,
          lt: endDate,
        },
      };
    }

    const logs = await prisma.dailyLog.findMany({
      where: {
        vesselId: parseInt(vesselId),
        ...dateFilter,
      },
      include: {
        user: {
          select: { username: true, department: true },
        },
        vessel: {
          select: { name: true, identifier: true },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    res.json(logs);
  } catch (error) {
    console.error("Fetch office logs error:", error);
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

// Office log creation (marked as office entry)
app.post("/api/office/logs/:vesselId", authenticateToken, async (req, res) => {
  try {
    if (!["admin", "office"].includes(req.user.role)) {
      return res.status(403).json({ error: "Office or admin access required" });
    }

    const { vesselId } = req.params;
    const { date, content, department } = req.body;
    const userId = req.user.userId;

    const log = await prisma.dailyLog.create({
      data: {
        date: new Date(date),
        content: `[OFFICE ENTRY] ${content}`,
        department,
        userId,
        vesselId: parseInt(vesselId),
        isOfficeEntry: true,
      },
      include: {
        user: {
          select: { username: true, department: true },
        },
        vessel: {
          select: { name: true, identifier: true },
        },
      },
    });

    res.status(201).json(log);
  } catch (error) {
    console.error("Create office log error:", error);
    res.status(500).json({ error: "Failed to create office log entry" });
  }
});

// Electron app generation and download
app.get(
  "/api/download/electron-client",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "Admin access required" });
      }

      // In a real implementation, this would generate a customized Electron app
      // For now, we'll return instructions and a download link
      res.json({
        message: "Electron client generation",
        instructions:
          "Download and install the pre-built Electron client for your platform",
        downloadUrls: {
          windows: "/downloads/vessel-logs-setup.exe",
          mac: "/downloads/vessel-logs.dmg",
          linux: "/downloads/vessel-logs.AppImage",
        },
        serverUrl: `http://${req.get("host")}`,
        vesselId: req.user.vesselId,
      });
    } catch (error) {
      console.error("Electron download error:", error);
      res.status(500).json({ error: "Failed to generate client download" });
    }
  }
);
app.get("/api/users", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    const users = await prisma.user.findMany({
      where: { vesselId: req.user.vesselId },
      select: {
        id: true,
        username: true,
        department: true,
        role: true,
        createdAt: true,
      },
    });

    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

app.post("/api/users", authenticateToken, async (req, res) => {
  try {
    const { username, password, department, role } = req.body;
    const userRole = req.user.role;
    const vesselId = req.user.vesselId;

    // Check permissions
    if (userRole === "chief") {
      // Chiefs can only create crew and user level accounts
      if (!["user", "crew"].includes(role)) {
        return res
          .status(403)
          .json({
            error: "Chiefs can only create User and Crew level accounts",
          });
      }
    } else if (userRole !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins and chiefs can create users" });
    }

    // Admins can create office accounts (vesselId = null), others create vessel users
    const userData = {
      username,
      passwordHash: await bcrypt.hash(password, 10),
      department,
      role,
      vesselId: role === "office" ? null : vesselId,
    };

    const user = await prisma.user.create({
      data: userData,
      select: {
        id: true,
        username: true,
        department: true,
        role: true,
        vesselId: true,
        createdAt: true,
      },
    });

    res.status(201).json(user);
  } catch (error) {
    if (error.code === "P2002") {
      res
        .status(400)
        .json({ error: "Username already exists for this vessel" });
    } else {
      console.error("Create user error:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  }
});

// Initialize default data
async function initializeData() {
  try {
    // Create default vessel if none exists
    const vesselCount = await prisma.vessel.count();
    if (vesselCount === 0) {
      const vessel = await prisma.vessel.create({
        data: {
          name: "Default Vessel",
          identifier: "VESSEL001",
          remoteUrl: null,
        },
      });

      // Create default admin user for the vessel
      const passwordHash = await bcrypt.hash("admin123", 10);
      await prisma.user.create({
        data: {
          username: "admin",
          passwordHash,
          department: "administration",
          role: "admin",
          vesselId: vessel.id,
        },
      });

      // Create default tech user
      const techPasswordHash = await bcrypt.hash("tech123", 10);
      await prisma.user.create({
        data: {
          username: "tech",
          passwordHash: techPasswordHash,
          department: "technician",
          role: "crew",
          vesselId: vessel.id,
        },
      });

      console.log("Default vessel and users created");
      console.log(
        "Vessel admin credentials: username=admin, password=admin123"
      );
      console.log("Tech user credentials: username=tech, password=tech123");
    }

    // Create office account if none exists
    const officeUser = await prisma.user.findFirst({
      where: { role: "office" },
    });

    if (!officeUser) {
      const officePasswordHash = await bcrypt.hash("office123", 10);
      await prisma.user.create({
        data: {
          username: "office",
          passwordHash: officePasswordHash,
          department: "office",
          role: "office",
          vesselId: null, // Office accounts can access all vessels
        },
      });

      console.log(
        "Office account created: username=office, password=office123"
      );
    }
  } catch (error) {
    console.error("Initialization error:", error);
  }
}

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// Error handling
app.use((error, req, res, next) => {
  console.error("Unhandled error:", error);
  res.status(500).json({ error: "Internal server error" });
});

// Start server
async function startServer() {
  try {
    await prisma.$connect();
    await initializeData();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
