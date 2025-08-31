// FILE: client/src/components/LoginModal.js
import React from "react";
import { Modal, Form, Input, Select, Button, Typography, Divider } from "antd";
import { UserOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;
const { Option } = Select;

const LoginModal = ({ visible, vessels, onLogin }) => {
  const [form] = Form.useForm();

  return (
    <Modal
      title={
        <div style={{ textAlign: "center" }}>
          <Title level={3} style={{ margin: 0, color: "#1890ff" }}>
            🚢 Vessel Log System
          </Title>
          <Text type="secondary">Please login to continue</Text>
        </div>
      }
      open={visible}
      closable={false}
      footer={null}
      maskClosable={false}
      centered
    >
      <Form form={form} onFinish={onLogin} layout="vertical" size="large">
        <Form.Item
          name="vesselId"
          label="Access Type"
          rules={[{ required: true, message: "Please select access type" }]}
        >
          <Select placeholder="Select vessel or office access">
            <Option value="office">🏢 Office Access (All Vessels)</Option>
            <Option disabled>── Vessels ──</Option>
            {vessels.map((vessel) => (
              <Option key={vessel.id} value={vessel.id}>
                🚢 {vessel.name} ({vessel.identifier})
              </Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true, message: "Please enter username" }]}
        >
          <Input prefix={<UserOutlined />} placeholder="Your username" />
        </Form.Item>

        <Form.Item
          name="password"
          label="Password"
          rules={[{ required: true, message: "Please enter password" }]}
        >
          <Input.Password placeholder="Your password" />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0 }}>
          <Button type="primary" htmlType="submit" block size="large">
            🔑 Login
          </Button>
        </Form.Item>
      </Form>

      <Divider />

      <div style={{ textAlign: "center", fontSize: "12px", color: "#999" }}>
        <Text>Default accounts:</Text>
        <br />
        <Text>
          Admin: admin/admin123 | Chief: chief/chief123 | Tech: tech/tech123 |
          Office: office/office123
        </Text>
      </div>
    </Modal>
  );
};

export default LoginModal;
