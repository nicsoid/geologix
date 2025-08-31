// FILE: client/src/components/UserManagement/VesselUserManagement.js
import React, { useState, useEffect } from "react";
import {
  Tabs,
  Table,
  Button,
  Form,
  Input,
  Select,
  Modal,
  message,
  Space,
  Typography,
  Tag,
  Divider,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  GlobalOutlined,
  TeamOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

const { TabPane } = Tabs;
const { Text, Title } = Typography;
const { Option } = Select;

const VesselUserManagement = ({ user, api }) => {
  const [users, setUsers] = useState([]);
  const [vessels, setVessels] = useState([]);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddVessel, setShowAddVessel] = useState(false);
  const [editingVessel, setEditingVessel] = useState(null);
  const [userForm] = Form.useForm();
  const [vesselForm] = Form.useForm();

  useEffect(() => {
    fetchUsers();
    if (user.role === "admin") {
      fetchVessels();
    }
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get("/api/users");
      setUsers(response.data);
    } catch (error) {
      console.error("Fetch users error:", error);
      message.error("Failed to fetch users");
    }
  };

  const fetchVessels = async () => {
    try {
      const response = await api.get("/api/admin/vessels");
      setVessels(response.data);
    } catch (error) {
      console.error("Fetch vessels error:", error);
      message.error("Failed to fetch vessels");
    }
  };

  const handleCreateUser = async (values) => {
    try {
      await api.post("/api/users", values);
      setShowAddUser(false);
      userForm.resetFields();
      fetchUsers();
      message.success("User created successfully");
    } catch (error) {
      console.error("Create user error:", error);
      message.error(error.response?.data?.error || "Failed to create user");
    }
  };

  const handleCreateVessel = async (values) => {
    try {
      if (editingVessel) {
        await api.put(`/api/admin/vessels/${editingVessel.id}`, values);
        message.success("Vessel updated successfully");
      } else {
        await api.post("/api/admin/vessels", values);
        message.success("Vessel created successfully");
      }

      setShowAddVessel(false);
      setEditingVessel(null);
      vesselForm.resetFields();
      fetchVessels();
    } catch (error) {
      console.error("Vessel operation error:", error);
      message.error(error.response?.data?.error || "Failed to save vessel");
    }
  };

  const handleDownloadClient = async () => {
    try {
      const response = await api.get("/api/download/electron-client");

      Modal.info({
        title: "📥 Electron Client Setup",
        content: (
          <div>
            <Title level={5}>Server Configuration:</Title>
            <div
              style={{
                background: "#f5f5f5",
                padding: "12px",
                borderRadius: "4px",
                margin: "8px 0",
                fontFamily: "monospace",
                fontSize: "12px",
              }}
            >
              {response.data.serverUrl}
            </div>
            <Text type="secondary">
              1. Build the Electron client with: <code>npm run dist</code>
              <br />
              2. Configure clients to connect to the server URL above
              <br />
              3. For external access, setup ngrok or configure vessel's remote
              URL
            </Text>
          </div>
        ),
        width: 600,
      });
    } catch (error) {
      message.error("Failed to get client download info");
    }
  };

  const userColumns = [
    {
      title: "Username",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "Department",
      dataIndex: "department",
      key: "department",
      render: (dept) => {
        const icons = {
          technician: "🔧",
          navigation: "🧭",
          mechanical: "⚙️",
          administration: "📋",
          office: "🏢",
        };
        return `${icons[dept] || ""} ${
          dept.charAt(0).toUpperCase() + dept.slice(1)
        }`;
      },
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role) => {
        const colors = {
          user: "blue",
          crew: "green",
          chief: "orange",
          admin: "red",
          office: "purple",
        };
        return <Tag color={colors[role]}>{role.toUpperCase()}</Tag>;
      },
    },
    {
      title: "Vessel",
      dataIndex: "vesselId",
      key: "vesselId",
      render: (vesselId) =>
        vesselId ? `Vessel ${vesselId}` : <Tag color="purple">All Vessels</Tag>,
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => dayjs(date).format("MMM D, YYYY"),
    },
  ];

  const vesselColumns = [
    {
      title: "Vessel Name",
      dataIndex: "name",
      key: "name",
      render: (name) => `🚢 ${name}`,
    },
    {
      title: "Identifier",
      dataIndex: "identifier",
      key: "identifier",
      render: (id) => <Tag color="blue">{id}</Tag>,
    },
    {
      title: "Remote URL",
      dataIndex: "remoteUrl",
      key: "remoteUrl",
      render: (url) =>
        url ? (
          <Text copyable style={{ fontSize: "12px" }}>
            {url}
          </Text>
        ) : (
          <Text type="secondary">Not configured</Text>
        ),
    },
    {
      title: "Users",
      dataIndex: "_count",
      key: "userCount",
      render: (count) => `${count?.users || 0} users`,
    },
    {
      title: "Logs",
      dataIndex: "_count",
      key: "logCount",
      render: (count) => `${count?.dailyLogs || 0} logs`,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, vessel) => (
        <Button
          icon={<EditOutlined />}
          onClick={() => {
            setEditingVessel(vessel);
            vesselForm.setFieldsValue({
              name: vessel.name,
              identifier: vessel.identifier,
              remoteUrl: vessel.remoteUrl,
            });
            setShowAddVessel(true);
          }}
          size="small"
        >
          Edit
        </Button>
      ),
    },
  ];

  const getRoleOptions = () => {
    if (user.role === "chief") {
      return [
        <Option key="user" value="user">
          👤 User (View Only)
        </Option>,
        <Option key="crew" value="crew">
          👷 Crew (Can Edit Own Logs)
        </Option>,
      ];
    } else if (user.role === "admin") {
      return [
        <Option key="user" value="user">
          👤 User (View Only)
        </Option>,
        <Option key="crew" value="crew">
          👷 Crew (Can Edit Own Logs)
        </Option>,
        <Option key="chief" value="chief">
          👨‍✈️ Chief (Reports + Edit)
        </Option>,
        <Option key="admin" value="admin">
          👑 Admin (Full Access)
        </Option>,
        <Option key="office" value="office">
          🏢 Office (Multi-vessel Access)
        </Option>,
      ];
    }
    return [];
  };

  return (
    <div>
      <Tabs defaultActiveKey="users">
        <TabPane
          tab={
            <span>
              <TeamOutlined />
              Users
            </span>
          }
          key="users"
        >
          <div
            style={{
              marginBottom: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Title level={4} style={{ margin: 0 }}>
              👥 User Management
            </Title>
            <Space>
              {user.role === "admin" && (
                <Button
                  icon={<DownloadOutlined />}
                  onClick={handleDownloadClient}
                >
                  📥 Client Setup
                </Button>
              )}
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setShowAddUser(true)}
                size="large"
              >
                Add User
              </Button>
            </Space>
          </div>

          <Table
            dataSource={users}
            columns={userColumns}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            size="small"
          />
        </TabPane>

        {user.role === "admin" && (
          <TabPane
            tab={
              <span>
                <GlobalOutlined />
                Vessels
              </span>
            }
            key="vessels"
          >
            <div
              style={{
                marginBottom: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Title level={4} style={{ margin: 0 }}>
                🚢 Vessel Management
              </Title>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setShowAddVessel(true)}
                size="large"
              >
                Add Vessel
              </Button>
            </div>

            <Table
              dataSource={vessels}
              columns={vesselColumns}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              size="small"
            />
          </TabPane>
        )}
      </Tabs>

      {/* Add/Edit User Modal */}
      <Modal
        title="➕ Add New User"
        open={showAddUser}
        onCancel={() => {
          setShowAddUser(false);
          userForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form form={userForm} onFinish={handleCreateUser} layout="vertical">
          <Form.Item
            name="username"
            label="Username"
            rules={[
              { required: true, message: "Please enter username" },
              { min: 3, message: "Username must be at least 3 characters" },
            ]}
          >
            <Input placeholder="Enter username" size="large" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Password"
            rules={[
              { required: true, message: "Please enter password" },
              { min: 6, message: "Password must be at least 6 characters" },
            ]}
          >
            <Input.Password placeholder="Enter secure password" size="large" />
          </Form.Item>

          <Form.Item
            name="department"
            label="Department"
            rules={[{ required: true, message: "Please select department" }]}
          >
            <Select placeholder="Select department" size="large">
              <Option value="technician">🔧 Technician</Option>
              <Option value="navigation">🧭 Navigation</Option>
              <Option value="mechanical">⚙️ Mechanical</Option>
              <Option value="administration">📋 Administration</Option>
              {user.role === "admin" && (
                <Option value="office">🏢 Office</Option>
              )}
            </Select>
          </Form.Item>

          <Form.Item
            name="role"
            label="Access Level"
            rules={[{ required: true, message: "Please select role" }]}
            help={
              user.role === "chief"
                ? "Chiefs can only create User and Crew level accounts"
                : ""
            }
          >
            <Select placeholder="Select access level" size="large">
              {getRoleOptions()}
            </Select>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button
                onClick={() => {
                  setShowAddUser(false);
                  userForm.resetFields();
                }}
              >
                Cancel
              </Button>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                Create User
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Add/Edit Vessel Modal */}
      <Modal
        title={editingVessel ? "✏️ Edit Vessel" : "➕ Add New Vessel"}
        open={showAddVessel}
        onCancel={() => {
          setShowAddVessel(false);
          setEditingVessel(null);
          vesselForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form form={vesselForm} onFinish={handleCreateVessel} layout="vertical">
          <Form.Item
            name="name"
            label="Vessel Name"
            rules={[{ required: true, message: "Please enter vessel name" }]}
          >
            <Input placeholder="e.g. Seismic Explorer" size="large" />
          </Form.Item>

          <Form.Item
            name="identifier"
            label="Vessel Identifier"
            rules={[
              { required: true, message: "Please enter vessel identifier" },
              {
                pattern: /^[A-Z0-9]+$/,
                message: "Use uppercase letters and numbers only",
              },
            ]}
          >
            <Input placeholder="e.g. VESSEL002" size="large" />
          </Form.Item>

          <Form.Item
            name="remoteUrl"
            label="Remote Access URL (Optional)"
            help="ngrok URL or external IP for office access"
          >
            <Input
              placeholder="e.g. https://abc123.ngrok.io or http://192.168.1.100:3001"
              size="large"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button
                onClick={() => {
                  setShowAddVessel(false);
                  setEditingVessel(null);
                  vesselForm.resetFields();
                }}
              >
                Cancel
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                icon={editingVessel ? <EditOutlined /> : <PlusOutlined />}
              >
                {editingVessel ? "Update" : "Create"} Vessel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default VesselUserManagement;
