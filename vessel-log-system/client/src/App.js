// FILE: client/src/App.js
import React, { useState, useEffect } from "react";
import { Layout, message } from "antd";
import axios from "axios";
import dayjs from "dayjs";

// Import all components
import LoginModal from "./components/Modals/LoginModal";
import AppHeader from "./components/Layout/AppHeader";
import AppSidebar from "./components/Layout/AppSidebar";
import LogsContent from "./components/Layout/LogsContent";
import LogEntryModal from "./components/Modals/LogEntryModal";
import UserManagementModal from "./components/Modals/UserManagementModal";
import SearchModal from "./components/Modals/SearchModal";
import TripModal from "./components/Modals/TripModal";
import ImportModal from "./components/Modals/ImportModal";

import "./App.css";

// API configuration
const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:3001";

const api = axios.create({
  baseURL: API_BASE,
});

function App() {
  // State management
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vessels, setVessels] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [viewMode, setViewMode] = useState("day");
  const [selectedVesselId, setSelectedVesselId] = useState(null);
  const [trips, setTrips] = useState([]);
  const [activeTrip, setActiveTrip] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal states
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showTripModal, setShowTripModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingLog, setEditingLog] = useState(null);

  // Initialize auth token
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      fetchUserInfo();
    } else {
      setLoading(false);
      setShowLoginModal(true);
    }
  }, []);

  // Fetch vessels for login
  useEffect(() => {
    fetchVessels();
  }, []);

  // Fetch logs when date or user changes
  useEffect(() => {
    if (user) {
      fetchLogs();
    }
  }, [selectedDate, viewMode, user, selectedVesselId]);

  // Office accounts: fetch vessels they can access
  useEffect(() => {
    if (
      user &&
      (user.role === "office" || user.role === "admin") &&
      !user.vesselId
    ) {
      fetchOfficeVessels();
    }
  }, [user]);

  // Fetch trips for chiefs/admins
  useEffect(() => {
    if (user && ["chief", "admin"].includes(user.role)) {
      fetchTrips();
    }
  }, [user]);

  // API Functions
  const fetchVessels = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/vessels`);
      setVessels(response.data);
    } catch (error) {
      console.error("Failed to fetch vessels:", error);
    }
  };

  const fetchUserInfo = async () => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const payload = JSON.parse(atob(token.split(".")[1]));
        setUser({
          id: payload.userId,
          username: payload.username,
          department: payload.department,
          role: payload.role,
          vesselId: payload.vesselId,
        });
      }
      setLoading(false);
    } catch (error) {
      console.error("Failed to decode token:", error);
      logout();
    }
  };

  const fetchOfficeVessels = async () => {
    try {
      const response = await api.get("/api/office/vessels");
      setVessels(response.data);
      if (response.data.length > 0 && !selectedVesselId) {
        setSelectedVesselId(response.data[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch office vessels:", error);
    }
  };

  const fetchTrips = async () => {
    try {
      const response = await api.get("/api/trips");
      setTrips(response.data);

      const active = response.data.find((trip) => trip.isActive);
      setActiveTrip(active);
    } catch (error) {
      console.error("Failed to fetch trips:", error);
    }
  };

  const fetchLogs = async () => {
    if (!user) return;

    try {
      let params = {};
      let endpoint = "/api/logs";

      if (viewMode === "day") {
        params.date = selectedDate.format("YYYY-MM-DD");
      } else {
        params.month = selectedDate.month() + 1;
        params.year = selectedDate.year();
      }

      if (user.role === "office" && selectedVesselId) {
        endpoint = `/api/office/logs/${selectedVesselId}`;
      }

      const response = await api.get(endpoint, { params });
      setLogs(response.data);
    } catch (error) {
      console.error("Failed to fetch logs:", error);
      message.error("Failed to load logs");
    }
  };

  const handleLogin = async (values) => {
    try {
      const response = await axios.post(`${API_BASE}/api/login`, values);
      const { token, user } = response.data;

      localStorage.setItem("token", token);
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

      setUser(user);
      setShowLoginModal(false);
      message.success("Login successful");
    } catch (error) {
      console.error("Login error:", error);
      message.error("Login failed. Check your credentials.");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    delete api.defaults.headers.common["Authorization"];
    setUser(null);
    setLogs([]);
    setShowLogModal(false);
    setShowUserModal(false);
    setEditingLog(null);
    setShowLoginModal(true);
    message.success("Logged out successfully");
  };

  const handleExport = async () => {
    try {
      if (!["crew", "chief", "admin"].includes(user.role)) {
        message.error("Insufficient permissions for export");
        return;
      }

      const params = {
        month: selectedDate.month() + 1,
        year: selectedDate.year(),
        type: "monthly",
      };

      const response = await api.get("/api/export/logs", {
        params,
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `daily-logs-${selectedDate.format("YYYY-MM")}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      message.success("Report exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      message.error("Failed to export report");
    }
  };

  // Group logs by date for monthly view
  const groupedLogs = logs.reduce((acc, log) => {
    const date = dayjs(log.date).format("YYYY-MM-DD");
    if (!acc[date]) acc[date] = [];
    acc[date].push(log);
    return acc;
  }, {});

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          background: "#f5f5f5",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h2 style={{ color: "#1890ff" }}>🚢 Vessel Daily Logs</h2>
          <p>Loading system...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout style={{ height: "100vh" }}>
      <AppHeader
        user={user}
        vessels={vessels}
        selectedVesselId={selectedVesselId}
        setSelectedVesselId={setSelectedVesselId}
        onExport={handleExport}
        onShowUserModal={() => setShowUserModal(true)}
        onLogout={logout}
      />

      <Layout>
        <AppSidebar
          user={user}
          viewMode={viewMode}
          setViewMode={setViewMode}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          logs={logs}
          groupedLogs={groupedLogs}
          activeTrip={activeTrip}
          onOpenLogModal={() => setShowLogModal(true)}
          onOpenTripModal={() => setShowTripModal(true)}
          onOpenImportModal={() => setShowImportModal(true)}
          onOpenSearchModal={() => setShowSearchModal(true)}
          onSearch={(query) => {
            setSearchQuery(query);
            setShowSearchModal(true);
          }}
          onExportHandover={(tripId) => {
            // Handle handover export
            handleExportHandover(tripId);
          }}
        />

        <LogsContent
          user={user}
          viewMode={viewMode}
          selectedDate={selectedDate}
          logs={logs}
          groupedLogs={groupedLogs}
          onEditLog={(log) => {
            setEditingLog(log);
            setShowLogModal(true);
          }}
          onToggleHandover={(logId, currentState) => {
            toggleHandoverMark(logId, currentState);
          }}
          onOpenLogModal={() => setShowLogModal(true)}
        />
      </Layout>

      {/* Modals */}
      <LoginModal
        visible={showLoginModal}
        vessels={vessels}
        onLogin={handleLogin}
      />

      <LogEntryModal
        visible={showLogModal}
        editingLog={editingLog}
        selectedDate={selectedDate}
        activeTrip={activeTrip}
        user={user}
        api={api}
        onClose={() => {
          setShowLogModal(false);
          setEditingLog(null);
        }}
        onSuccess={() => {
          fetchLogs();
          setShowLogModal(false);
          setEditingLog(null);
        }}
      />

      <UserManagementModal
        visible={showUserModal}
        user={user}
        api={api}
        onClose={() => setShowUserModal(false)}
      />

      <SearchModal
        visible={showSearchModal}
        user={user}
        selectedVesselId={selectedVesselId}
        api={api}
        onClose={() => {
          setShowSearchModal(false);
          setSearchResults([]);
          setSearchQuery("");
        }}
      />

      <TripModal
        visible={showTripModal}
        user={user}
        trips={trips}
        api={api}
        onClose={() => setShowTripModal(false)}
        onSuccess={() => {
          fetchTrips();
        }}
      />

      <ImportModal
        visible={showImportModal}
        user={user}
        api={api}
        onClose={() => setShowImportModal(false)}
        onSuccess={() => {
          fetchLogs();
        }}
      />
    </Layout>
  );
}

// Helper functions moved to separate file
const handleExportHandover = async (tripId, api, message) => {
  try {
    const params = {
      type: "handover",
      tripId: tripId,
    };

    const response = await api.get("/api/export/logs", {
      params,
      responseType: "blob",
    });

    const blob = new Blob([response.data], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `handover-report-trip-${tripId}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    message.success("Handover report exported successfully");
  } catch (error) {
    console.error("Export handover error:", error);
    message.error("Failed to export handover report");
  }
};

const toggleHandoverMark = async (
  logId,
  currentState,
  api,
  fetchLogs,
  message
) => {
  try {
    await api.patch(`/api/logs/${logId}/handover`, {
      markedForHandover: !currentState,
    });

    await fetchLogs();
    message.success(
      !currentState ? "Marked for handover" : "Unmarked from handover"
    );
  } catch (error) {
    console.error("Toggle handover error:", error);
    message.error("Failed to update handover status");
  }
};

export default App;
