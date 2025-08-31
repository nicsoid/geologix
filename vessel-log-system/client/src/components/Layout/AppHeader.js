// FILE: client/src/components/Layout/AppHeader.js
import React from "react";
import { Layout, Space, Button, Select, Typography } from "antd";
import {
  SettingOutlined,
  ExportOutlined,
  LogoutOutlined,
} from "@ant-design/icons";

const { Header } = Layout;
const { Title, Text } = Typography;
const { Option } = Select;

const AppHeader = ({
  user,
  vessels,
  selectedVesselId,
  setSelectedVesselId,
  onExport,
  onShowUserModal,
  onLogout,
}) => {
  return (
    <Header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "0 24px",
        background: "#001529",
      }}
    >
      <Space>
        <Title level={3} style={{ color: "white", margin: 0 }}>
          🚢 Vessel Daily Logs
        </Title>

        {/* Office account vessel selector */}
        {user && user.role === "office" && (
          <Select
            value={selectedVesselId}
            onChange={setSelectedVesselId}
            style={{ minWidth: "200px" }}
            placeholder="Select vessel to view"
          >
            {vessels.map((vessel) => (
              <Option key={vessel.id} value={vessel.id}>
                🚢 {vessel.name} ({vessel.identifier})
              </Option>
            ))}
          </Select>
        )}
      </Space>

      {user && (
        <Space size="middle">
          <div style={{ textAlign: "right" }}>
            <Text style={{ color: "#87ceeb", display: "block" }}>
              {user.username}
            </Text>
            <Text style={{ color: "#bbb", fontSize: "12px" }}>
              {user.role === "office" ? "🏢 Office" : `${user.department}`}
              {user.role === "office" &&
                selectedVesselId &&
                vessels.length > 0 && (
                  <span>
                    {" "}
                    → {vessels.find((v) => v.id === selectedVesselId)?.name}
                  </span>
                )}
            </Text>
          </div>
          {(user.role === "admin" || user.role === "chief") && (
            <Button
              type="primary"
              ghost
              icon={<SettingOutlined />}
              onClick={onShowUserModal}
              size="small"
            >
              {user.role === "admin" ? "Manage" : "Users"}
            </Button>
          )}
          <Button
            type="primary"
            ghost
            icon={<ExportOutlined />}
            onClick={onExport}
            disabled={!["crew", "chief", "admin"].includes(user.role)}
            size="small"
          >
            Export
          </Button>
          <Button
            ghost
            icon={<LogoutOutlined />}
            onClick={onLogout}
            size="small"
            style={{
              color: "white",
              borderColor: "white",
              minWidth: "70px",
            }}
          >
            Logout
          </Button>
        </Space>
      )}
    </Header>
  );
};

export default AppHeader;
