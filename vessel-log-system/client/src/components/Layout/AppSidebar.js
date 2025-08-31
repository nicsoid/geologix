// FILE: client/src/components/Layout/AppSidebar.js
import React from "react";
import {
  Layout,
  Card,
  Space,
  Select,
  DatePicker,
  Calendar,
  Button,
  Input,
  Typography,
} from "antd";
import {
  PlusOutlined,
  ExportOutlined,
  ImportOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

const { Sider } = Layout;
const { Option } = Select;
const { Text } = Typography;

const AppSidebar = ({
  user,
  viewMode,
  setViewMode,
  selectedDate,
  setSelectedDate,
  logs,
  groupedLogs,
  activeTrip,
  onOpenLogModal,
  onOpenTripModal,
  onOpenImportModal,
  onOpenSearchModal,
  onSearch,
  onExportHandover,
}) => {
  const onCalendarChange = (date) => {
    if (date) {
      setSelectedDate(date);
    }
  };

  return (
    <Sider
      width={340}
      style={{ background: "#fff", borderRight: "1px solid #f0f0f0" }}
    >
      <div style={{ padding: "16px" }}>
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          {/* Search Bar */}
          <Card size="small" title="🔍 Search Logs">
            <Input.Search
              placeholder="Search logs..."
              onSearch={(value) => {
                if (value.length >= 2) {
                  onSearch(value);
                }
              }}
              style={{ width: "100%" }}
            />
            <Button
              type="link"
              size="small"
              onClick={onOpenSearchModal}
              style={{ padding: 0, marginTop: "4px" }}
            >
              Advanced Search
            </Button>
          </Card>

          {/* View Mode Selector */}
          <Select
            value={viewMode}
            onChange={setViewMode}
            style={{ width: "100%" }}
            size="large"
          >
            <Option value="day">📅 Day View</Option>
            <Option value="month">📊 Month View</Option>
          </Select>

          {/* Date Picker for precise date selection */}
          <DatePicker
            value={selectedDate}
            onChange={(date) => {
              if (date) {
                setSelectedDate(date);
              }
            }}
            style={{ width: "100%" }}
            size="large"
            format="YYYY-MM-DD"
            placeholder="Select date"
          />

          {/* Calendar Component */}
          <Card
            title={`📅 ${selectedDate.format("MMMM YYYY")}`}
            size="small"
            style={{ width: "100%" }}
          >
            <Calendar
              fullscreen={false}
              value={selectedDate}
              onChange={onCalendarChange}
              onSelect={onCalendarChange}
              style={{
                border: "none",
                fontSize: "12px",
              }}
            />
          </Card>

          {/* Active Trip Display */}
          {activeTrip && ["chief", "admin"].includes(user?.role) && (
            <Card
              size="small"
              style={{ background: "#f0f9ff", border: "1px solid #1890ff" }}
            >
              <Text strong>🚢 Active Trip:</Text>
              <br />
              <Text style={{ fontSize: "14px" }}>{activeTrip.name}</Text>
              <br />
              <Text type="secondary" style={{ fontSize: "12px" }}>
                {dayjs(activeTrip.startDate).format("MMM D")} -{" "}
                {activeTrip.endDate
                  ? dayjs(activeTrip.endDate).format("MMM D, YYYY")
                  : "Ongoing"}
              </Text>
            </Card>
          )}

          {/* Quick Actions */}
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={onOpenLogModal}
            block
            size="large"
            style={{
              background: "#1890ff",
              borderColor: "#1890ff",
            }}
          >
            ➕ Add Log Entry
          </Button>

          <Space direction="vertical" style={{ width: "100%" }} size="small">
            <Button onClick={() => setSelectedDate(dayjs())} block size="large">
              📍 Go to Today
            </Button>

            {/* Trip Management for Chiefs/Admins */}
            {["chief", "admin"].includes(user?.role) && (
              <>
                <Button
                  icon={<PlusOutlined />}
                  onClick={onOpenTripModal}
                  block
                  type="dashed"
                >
                  🚢 Manage Trips
                </Button>

                {activeTrip && (
                  <Button
                    icon={<ExportOutlined />}
                    onClick={() => onExportHandover(activeTrip.id)}
                    block
                    type="dashed"
                    style={{ color: "#722ed1", borderColor: "#722ed1" }}
                  >
                    📋 Export Handover
                  </Button>
                )}
              </>
            )}

            {/* Import Logs */}
            {["admin", "chief"].includes(user?.role) && (
              <Button
                icon={<ImportOutlined />}
                onClick={onOpenImportModal}
                block
                type="dashed"
              >
                📂 Import Logs
              </Button>
            )}
          </Space>

          {/* Selected Date Display */}
          <Card size="small" style={{ background: "#f6f8fa" }}>
            <Text strong>📅 Selected Date:</Text>
            <br />
            <Text style={{ fontSize: "14px", color: "#1890ff" }}>
              {selectedDate.format("dddd, MMMM D, YYYY")}
            </Text>
          </Card>

          {/* Log Count for Selected Period */}
          <Card size="small" style={{ background: "#f0f9ff" }}>
            <Text strong>📊 Log Count:</Text>
            <br />
            <Text style={{ fontSize: "16px", color: "#1890ff" }}>
              {viewMode === "day"
                ? logs.length
                : Object.keys(groupedLogs).length}
              {viewMode === "day" ? " entries today" : " days with logs"}
            </Text>
            {logs.filter((log) => log.markedForHandover).length > 0 && (
              <>
                <br />
                <Text style={{ fontSize: "14px", color: "#722ed1" }}>
                  📋 {logs.filter((log) => log.markedForHandover).length} marked
                  for handover
                </Text>
              </>
            )}
          </Card>
        </Space>
      </div>
    </Sider>
  );
};

export default AppSidebar;
