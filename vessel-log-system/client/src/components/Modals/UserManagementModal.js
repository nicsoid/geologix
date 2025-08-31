// FILE: client/src/components/Modals/UserManagementModal.js
import React from "react";
import { Modal } from "antd";
import VesselUserManagement from "../UserManagement/VesselUserManagement";

const UserManagementModal = ({ visible, user, api, onClose }) => {
  return (
    <Modal
      title={
        user?.role === "admin"
          ? "👥 Users & Vessels Management"
          : "👥 User Management"
      }
      open={visible}
      onCancel={onClose}
      footer={null}
      width={1000}
    >
      <VesselUserManagement user={user} api={api} />
    </Modal>
  );
};

export default UserManagementModal;
