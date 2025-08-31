// FILE: client/src/components/Modals/SearchModal.js
import React, { useState } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Button,
  Space,
  Typography,
  Card,
  Tag,
  message,
} from "antd";
import dayjs from "dayjs";

const { Option } = Select;
const { Title, Text } = Typography;

const SearchModal = ({ visible, user, selectedVesselId, api, onClose }) => {
  const [searchForm] = Form.useForm();
  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async (values) => {
    if (!values.query || values.query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setLoading(true);

    try {
      const params = {
        query: values.query.trim(),
        ...(values.department && { department: values.department }),
        ...(values.dateFrom && {
          dateFrom: values.dateFrom.format("YYYY-MM-DD"),
        }),
        ...(values.dateTo && { dateTo: values.dateTo.format("YYYY-MM-DD") }),
        ...(values.markedForHandover && { markedForHandover: "true" }),
      };

      let endpoint = "/api/search";
      if (user.role === "office" && selectedVesselId) {
        params.vesselId = selectedVesselId;
      }

      const response = await api.get(endpoint, { params });
      setSearchResults(response.data);
      setSearchQuery(values.query);
    } catch (error) {
      console.error("Search error:", error);
      message.error("Search failed");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSearchResults([]);
    setSearchQuery("");
    searchForm.resetFields();
    onClose();
  };

  return (
    <Modal
      title="🔍 Advanced Search"
      open={visible}
      onCancel={handleClose}
      footer={null}
      width={800}
    >
      <Form form={searchForm} onFinish={handleSearch} layout="vertical">
        <Form.Item
          name="query"
          label="Search Query"
          rules={[{ required: true, message: "Please enter search query" }]}
        >
          <Input placeholder="Search in log content..." size="large" />
        </Form.Item>

        <Space style={{ width: "100%" }} size="large" wrap>
          <Form.Item name="department" label="Department">
            <Select
              placeholder="All departments"
              allowClear
              style={{ width: 150 }}
            >
              <Option value="technician">🔧 Technician</Option>
              <Option value="navigation">🧭 Navigation</Option>
              <Option value="mechanical">⚙️ Mechanical</Option>
              <Option value="administration">📋 Administration</Option>
            </Select>
          </Form.Item>

          <Form.Item name="dateFrom" label="From Date">
            <DatePicker placeholder="Start date" />
          </Form.Item>

          <Form.Item name="dateTo" label="To Date">
            <DatePicker placeholder="End date" />
          </Form.Item>

          <Form.Item name="markedForHandover" valuePropName="checked">
            <label>
              <input type="checkbox" style={{ marginRight: "8px" }} />
              📋 Handover only
            </label>
          </Form.Item>
        </Space>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={loading}
          >
            🔍 Search
          </Button>
        </Form.Item>
      </Form>

      {searchResults.length > 0 && (
        <div style={{ marginTop: "16px" }}>
          <Title level={5}>
            Search Results ({searchResults.length}) for "{searchQuery}"
          </Title>
          <div style={{ maxHeight: "400px", overflow: "auto" }}>
            {searchResults.map((log) => (
              <Card
                key={log.id}
                size="small"
                style={{ marginBottom: "8px" }}
                title={
                  <Space>
                    <Text strong style={{ color: "#1890ff" }}>
                      {log.department.toUpperCase()}
                    </Text>
                    <Text type="secondary">by {log.user.username}</Text>
                    <Text type="secondary">
                      {dayjs(log.date).format("MMM D, YYYY")}
                    </Text>
                    {log.isOfficeEntry && (
                      <Tag color="purple" size="small">
                        🏢 OFFICE
                      </Tag>
                    )}
                    {log.markedForHandover && (
                      <Tag color="orange" size="small">
                        📋 HANDOVER
                      </Tag>
                    )}
                    {log.trip && (
                      <Tag color="blue" size="small">
                        🚢 {log.trip.name}
                      </Tag>
                    )}
                  </Space>
                }
              >
                <div style={{ fontSize: "14px", lineHeight: "1.6" }}>
                  {log.content}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {searchQuery && searchResults.length === 0 && !loading && (
        <div style={{ textAlign: "center", padding: "20px", color: "#999" }}>
          No results found for "{searchQuery}"
        </div>
      )}
    </Modal>
  );
};

export default SearchModal;
