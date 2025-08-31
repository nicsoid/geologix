// FILE: client/src/components/Modals/ImportModal.js
import React from "react";
import { Modal, Form, Upload, Button, Typography, message } from "antd";

const { Title, Text } = Typography;

const ImportModal = ({ visible, user, api, onClose, onSuccess }) => {
  const [importForm] = Form.useForm();

  const handleImportLogs = async (values) => {
    try {
      const formData = new FormData();
      formData.append("excel", values.file.file.originFileObj);

      const response = await api.post("/api/import/logs", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      importForm.resetFields();
      onSuccess();

      message.success(response.data.message);

      if (response.data.results && response.data.results.errors.length > 0) {
        Modal.info({
          title: "Import Details",
          content: (
            <div>
              <p>✅ Imported: {response.data.results.imported}</p>
              <p>⏭️ Skipped: {response.data.results.skipped}</p>
              {response.data.results.errors.length > 0 && (
                <div>
                  <p>⚠️ Errors:</p>
                  <ul style={{ maxHeight: "200px", overflow: "auto" }}>
                    {response.data.results.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ),
          width: 600,
        });
      }

      onClose();
    } catch (error) {
      console.error("Import error:", error);
      message.error("Failed to import logs");
    }
  };

  return (
    <Modal
      title="📂 Import Logs from Excel"
      open={visible}
      onCancel={() => {
        importForm.resetFields();
        onClose();
      }}
      footer={null}
      width={600}
    >
      <Form form={importForm} onFinish={handleImportLogs} layout="vertical">
        <Form.Item
          name="file"
          label="Excel File"
          rules={[{ required: true, message: "Please select Excel file" }]}
        >
          <Upload accept=".xlsx,.xls" beforeUpload={() => false} maxCount={1}>
            <Button icon="📎" size="large">
              Select Excel File
            </Button>
          </Upload>
        </Form.Item>

        <div
          style={{
            background: "#f6f8fa",
            padding: "12px",
            borderRadius: "4px",
            marginBottom: "16px",
          }}
        >
          <Title level={5}>📋 Excel Format Requirements:</Title>
          <ul style={{ fontSize: "12px", margin: 0, paddingLeft: "16px" }}>
            <li>
              <strong>Date headers:</strong> === YYYY-MM-DD ===
            </li>
            <li>
              <strong>Log rows:</strong> Department, Username, Content,
              (Optional: Handover Flag)
            </li>
            <li>
              <strong>Supported formats:</strong> Old 4-column and new 6-column
              with handover
            </li>
            <li>
              <strong>User validation:</strong> Users must exist in the system
            </li>
            <li>
              <strong>Duplicate handling:</strong> Duplicate entries will be
              automatically skipped
            </li>
          </ul>

          <div style={{ marginTop: "8px", fontSize: "11px", color: "#666" }}>
            <Text type="secondary">
              <strong>Example format:</strong>
              <br />
              === 2025-08-31 ===
              <br />
              technician | tech | Equipment check completed | YES | Survey
              2025-001
            </Text>
          </div>
        </div>

        <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
          <Button type="primary" htmlType="submit" icon="📂" size="large">
            Import Logs
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ImportModal;
