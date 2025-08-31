// FILE: client/src/components/Layout/LogsContent.js
import React from "react";
import { Layout, Card, Button, Space, Typography, Tag, Divider } from "antd";
import { PlusOutlined, EditOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

const { Content } = Layout;
const { Title, Text } = Typography;

const LogsContent = ({
  user,
  viewMode,
  selectedDate,
  logs,
  groupedLogs,
  onEditLog,
  onToggleHandover,
  onOpenLogModal,
}) => {
  const canEditLog = (log) => {
    return user?.role === "admin" || log.userId === user?.id;
  };

  const canMarkForHandover = (log) => {
    return ["chief", "admin"].includes(user?.role) || log.userId === user?.id;
  };

  return (
    <Content
      style={{ padding: "24px", overflow: "auto", background: "#f5f5f5" }}
    >
      {viewMode === "day" ? (
        // Day view
        <div>
          <Title level={2} style={{ marginBottom: "24px" }}>
            📅 Daily Logs - {selectedDate.format("dddd, MMMM D, YYYY")}
          </Title>

          <div style={{ display: "grid", gap: "16px" }}>
            {logs.length > 0 ? (
              logs.map((log) => (
                <Card
                  key={log.id}
                  title={
                    <Space>
                      <Text strong style={{ color: "#1890ff" }}>
                        {log.department.toUpperCase()}
                      </Text>
                      <Text type="secondary">by {log.user.username}</Text>
                      <Text type="secondary">
                        {dayjs(log.createdAt).format("HH:mm")}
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
                  extra={
                    <Space>
                      {canMarkForHandover(log) && (
                        <Button
                          icon={log.markedForHandover ? "📋" : "📄"}
                          onClick={() =>
                            onToggleHandover(log.id, log.markedForHandover)
                          }
                          size="small"
                          type={log.markedForHandover ? "primary" : "default"}
                          style={{
                            background: log.markedForHandover
                              ? "#722ed1"
                              : "transparent",
                            borderColor: log.markedForHandover
                              ? "#722ed1"
                              : "#d9d9d9",
                          }}
                          title={
                            log.markedForHandover
                              ? "Remove from handover"
                              : "Mark for handover"
                          }
                        >
                          {log.markedForHandover ? "Unmark" : "Mark"}
                        </Button>
                      )}
                      {canEditLog(log) && (
                        <Button
                          icon={<EditOutlined />}
                          onClick={() => onEditLog(log)}
                          size="small"
                          type="link"
                        >
                          Edit
                        </Button>
                      )}
                    </Space>
                  }
                  size="small"
                  hoverable
                  style={{
                    border: log.isOfficeEntry
                      ? "1px solid #f0e6ff"
                      : log.markedForHandover
                      ? "1px solid #ffeaa7"
                      : "1px solid #e6f7ff",
                    borderLeft: log.isOfficeEntry
                      ? "4px solid #722ed1"
                      : log.markedForHandover
                      ? "4px solid #fab005"
                      : "4px solid #1890ff",
                    background: log.isOfficeEntry
                      ? "#fafafa"
                      : log.markedForHandover
                      ? "#fffbf0"
                      : "#fff",
                  }}
                >
                  <div
                    style={{
                      whiteSpace: "pre-wrap",
                      lineHeight: "1.6",
                      fontSize: "14px",
                    }}
                  >
                    {log.content}
                  </div>
                </Card>
              ))
            ) : (
              <Card style={{ textAlign: "center", padding: "40px" }}>
                <div style={{ color: "#999", fontSize: "16px" }}>
                  📝 No logs for {selectedDate.format("MMMM D, YYYY")}
                </div>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={onOpenLogModal}
                  style={{ marginTop: "16px" }}
                  size="large"
                >
                  Add First Log Entry
                </Button>
              </Card>
            )}
          </div>
        </div>
      ) : (
        // Month view
        <div>
          <Title level={2} style={{ marginBottom: "24px" }}>
            📊 Monthly Logs - {selectedDate.format("MMMM YYYY")}
          </Title>

          <div style={{ display: "grid", gap: "24px" }}>
            {Object.entries(groupedLogs)
              .sort(([a], [b]) => (dayjs(a).isAfter(dayjs(b)) ? 1 : -1))
              .map(([date, dayLogs]) => (
                <div key={date}>
                  <Divider orientation="left">
                    <Title level={4} style={{ margin: 0, color: "#1890ff" }}>
                      📅 {dayjs(date).format("dddd, MMMM D, YYYY")}
                    </Title>
                  </Divider>

                  <div
                    style={{ display: "grid", gap: "8px", marginLeft: "24px" }}
                  >
                    {dayLogs.map((log) => (
                      <Card
                        key={log.id}
                        size="small"
                        title={
                          <Space>
                            <Text strong style={{ color: "#1890ff" }}>
                              {log.department.toUpperCase()}
                            </Text>
                            <Text type="secondary">by {log.user.username}</Text>
                            <Text type="secondary">
                              {dayjs(log.createdAt).format("HH:mm")}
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
                        extra={
                          <Space>
                            {canMarkForHandover(log) && (
                              <Button
                                icon={log.markedForHandover ? "📋" : "📄"}
                                onClick={() =>
                                  onToggleHandover(
                                    log.id,
                                    log.markedForHandover
                                  )
                                }
                                size="small"
                                type={
                                  log.markedForHandover ? "primary" : "default"
                                }
                                style={{
                                  background: log.markedForHandover
                                    ? "#722ed1"
                                    : "transparent",
                                  borderColor: log.markedForHandover
                                    ? "#722ed1"
                                    : "#d9d9d9",
                                }}
                              >
                                {log.markedForHandover ? "Unmark" : "Mark"}
                              </Button>
                            )}
                            {canEditLog(log) && (
                              <Button
                                icon={<EditOutlined />}
                                onClick={() => onEditLog(log)}
                                size="small"
                                type="link"
                              >
                                Edit
                              </Button>
                            )}
                          </Space>
                        }
                        hoverable
                        style={{
                          border: log.isOfficeEntry
                            ? "1px solid #f0e6ff"
                            : log.markedForHandover
                            ? "1px solid #ffeaa7"
                            : "1px solid #e6f7ff",
                          borderLeft: log.isOfficeEntry
                            ? "4px solid #722ed1"
                            : log.markedForHandover
                            ? "4px solid #fab005"
                            : "4px solid #1890ff",
                          background: log.isOfficeEntry
                            ? "#fafafa"
                            : log.markedForHandover
                            ? "#fffbf0"
                            : "#fff",
                        }}
                      >
                        <div
                          style={{
                            whiteSpace: "pre-wrap",
                            lineHeight: "1.6",
                            fontSize: "14px",
                          }}
                        >
                          {log.content}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}

            {Object.keys(groupedLogs).length === 0 && (
              <Card style={{ textAlign: "center", padding: "40px" }}>
                <div style={{ color: "#999", fontSize: "16px" }}>
                  📝 No logs for {selectedDate.format("MMMM YYYY")}
                </div>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={onOpenLogModal}
                  style={{ marginTop: "16px" }}
                  size="large"
                >
                  Add First Log Entry
                </Button>
              </Card>
            )}
          </div>
        </div>
      )}
    </Content>
  );
};

export default LogsContent;
