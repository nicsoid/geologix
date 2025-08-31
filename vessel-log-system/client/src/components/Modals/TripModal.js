// FILE: client/src/components/Modals/TripModal.js
import React from "react";
import {
  Modal,
  Table,
  Button,
  Form,
  Input,
  DatePicker,
  Space,
  Tag,
  Typography,
  Divider,
  message,
} from "antd";
import { PlusOutlined, ExportOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { TextArea } = Input;

const TripModal = ({ visible, user, trips, api, onClose, onSuccess }) => {
  const [tripForm] = Form.useForm();

  const handleCreateTrip = async (values) => {
    try {
      const tripData = {
        name: values.name,
        startDate: values.startDate.format("YYYY-MM-DD"),
        endDate: values.endDate ? values.endDate.format("YYYY-MM-DD") : null,
        description: values.description,
        isActive: values.isActive || false,
      };

      await api.post("/api/trips", tripData);
      tripForm.resetFields();
      onSuccess();
      message.success("Trip created successfully");
    } catch (error) {
      console.error("Create trip error:", error);
      message.error("Failed to create trip");
    }
  };

  const handleExportHandover = async (tripId) => {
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

  const columns = [
    {
      title: "Trip Name",
      dataIndex: "name",
      key: "name",
      render: (name, record) => (
        <Space>
          <Text strong>🚢 {name}</Text>
          {record.isActive && <Tag color="green">ACTIVE</Tag>}
        </Space>
      ),
    },
    {
      title: "Dates",
      key: "dates",
      render: (_, record) => (
        <div>
          <Text>{dayjs(record.startDate).format("MMM D, YYYY")}</Text>
          <br />
          <Text type="secondary">
            to{" "}
            {record.endDate
              ? dayjs(record.endDate).format("MMM D, YYYY")
              : "Ongoing"}
          </Text>
        </div>
      ),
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
      render: (_, trip) => (
        <Space>
          <Button
            icon={<ExportOutlined />}
            onClick={() => handleExportHandover(trip.id)}
            size="small"
            type="dashed"
          >
            📋 Handover
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <Modal
      title="🚢 Trip Management"
      open={visible}
      onCancel={() => {
        tripForm.resetFields();
        onClose();
      }}
      footer={null}
      width={900}
    >
      <div>
        <div style={{ marginBottom: "16px", textAlign: "right" }}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              tripForm.resetFields();
              // Auto-fill start date with today
              tripForm.setFieldsValue({
                startDate: dayjs(),
                isActive: !trips.find((t) => t.isActive),
              });
            }}
            size="large"
          >
            Add New Trip
          </Button>
        </div>

        <Table
          dataSource={trips}
          columns={columns}
          rowKey="id"
          pagination={false}
          size="small"
        />

        <Divider />

        <Title level={4}>Create New Trip</Title>

        <Form form={tripForm} onFinish={handleCreateTrip} layout="vertical">
          <Form.Item
            name="name"
            label="Trip Name"
            rules={[{ required: true, message: "Please enter trip name" }]}
          >
            <Input placeholder="e.g. Survey 2025-001" size="large" />
          </Form.Item>

          <Space style={{ width: "100%" }} size="large">
            <Form.Item
              name="startDate"
              label="Start Date"
              rules={[{ required: true, message: "Please select start date" }]}
            >
              <DatePicker size="large" />
            </Form.Item>

            <Form.Item name="endDate" label="End Date (Optional)">
              <DatePicker size="large" placeholder="Leave empty if ongoing" />
            </Form.Item>

            <Form.Item name="isActive" valuePropName="checked">
              <label style={{ whiteSpace: "nowrap" }}>
                <input type="checkbox" style={{ marginRight: "8px" }} />
                🎯 Set as active trip
              </label>
            </Form.Item>
          </Space>

          <Form.Item
            name="description"
            label="Trip Description"
            help="This description will be included in handover reports"
          >
            <TextArea
              rows={3}
              placeholder="Detailed trip information for handover reports..."
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Button
              type="primary"
              htmlType="submit"
              icon={<PlusOutlined />}
              size="large"
            >
              Create Trip
            </Button>
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};

export default TripModal;
