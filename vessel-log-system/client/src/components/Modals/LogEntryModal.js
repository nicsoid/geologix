// FILE: client/src/components/Modals/LogEntryModal.js
import React, { useEffect } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  Button,
  Space,
  Typography,
  message,
} from "antd";
import { PlusOutlined, EditOutlined } from "@ant-design/icons";

const { Option } = Select;
const { TextArea } = Input;
const { Text } = Typography;

const LogEntryModal = ({
  visible,
  editingLog,
  selectedDate,
  activeTrip,
  user,
  api,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible) {
      if (editingLog) {
        form.setFieldsValue({
          content: editingLog.content,
          department: editingLog.department,
          markedForHandover: editingLog.markedForHandover || false,
        });
      } else {
        form.setFieldsValue({
          department: user?.department || "technician",
          markedForHandover: false,
        });
      }
    }
  }, [visible, editingLog, user, form]);

  const handleSubmit = async (values) => {
    try {
      if (editingLog) {
        // Update existing log
        const updateData = {
          content: values.content,
        };

        // Include handover flag if user has permission
        if (
          ["chief", "admin"].includes(user.role) ||
          editingLog.userId === user.id
        ) {
          updateData.markedForHandover = values.markedForHandover;
        }

        await api.put(`/api/logs/${editingLog.id}`, updateData);
        message.success("Log entry updated successfully");
      } else {
        // Create new log
        const logData = {
          content: values.content,
          date: selectedDate.format("YYYY-MM-DD"),
          department: values.department,
          markedForHandover: values.markedForHandover || false,
          tripId: activeTrip ? activeTrip.id : null,
        };

        let endpoint = "/api/logs";

        // Office accounts create entries on selected vessel
        if (user.role === "office" && user.selectedVesselId) {
          endpoint = `/api/office/logs/${user.selectedVesselId}`;
        }

        await api.post(endpoint, logData);
        message.success(
          user.role === "office"
            ? "Office log entry created successfully"
            : "Log entry created successfully"
        );
      }

      form.resetFields();
      onSuccess();
    } catch (error) {
      console.error("Log operation error:", error);
      message.error(`Failed to ${editingLog ? "update" : "create"} log entry`);
    }
  };

  return (
    <Modal
      title={
        <Space>
          <Text style={{ fontSize: "18px" }}>
            {editingLog ? "✏️ Edit Log Entry" : "➕ New Log Entry"}
          </Text>
          <Text type="secondary">
            for {selectedDate.format("MMMM D, YYYY")}
          </Text>
        </Space>
      }
      open={visible}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      footer={null}
      width={800}
    >
      <Form form={form} onFinish={handleSubmit} layout="vertical">
        {!editingLog && (
          <Form.Item
            name="department"
            label="Department"
            rules={[{ required: true, message: "Please select department" }]}
          >
            <Select size="large">
              <Option value="technician">🔧 Technician</Option>
              <Option value="navigation">🧭 Navigation</Option>
              <Option value="mechanical">⚙️ Mechanical</Option>
              <Option value="administration">📋 Administration</Option>
            </Select>
          </Form.Item>
        )}

        <Form.Item
          name="content"
          label="Log Content"
          rules={[{ required: true, message: "Please enter log content" }]}
        >
          <TextArea
            rows={8}
            placeholder="Enter your daily log entry for this department..."
            style={{ fontSize: "14px" }}
          />
        </Form.Item>

        {/* Handover Checkbox */}
        <Form.Item
          name="markedForHandover"
          valuePropName="checked"
          style={{ marginBottom: "8px" }}
        >
          <label>
            <input type="checkbox" style={{ marginRight: "8px" }} />
            📋 Mark for handover document
          </label>
        </Form.Item>

        {activeTrip && !editingLog && (
          <Form.Item style={{ marginBottom: "16px" }}>
            <Text type="secondary" style={{ fontSize: "12px" }}>
              🚢 This entry will be linked to:{" "}
              <Text strong>{activeTrip.name}</Text>
            </Text>
          </Form.Item>
        )}

        <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
          <Space>
            <Button
              onClick={() => {
                form.resetFields();
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={editingLog ? <EditOutlined /> : <PlusOutlined />}
            >
              {editingLog ? "Update Log" : "Create Log"}
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default LogEntryModal;
