import React, { useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";
const SettingsModal = ({ role, onClose }) => {
  const [activeTab, setActiveTab] = useState("general");

  const [settings, setSettings] = useState({
    email: "",
    phone: "",
    password: "",
    notifications: true,
    profileVisibility: true,
    dashboardView: "dashboard",
  });

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSave = () => {
    console.log("Saved settings for", role, settings);
    onClose();
  };

  
  const tabs = [
    { id: "general", label: "General", icon: "bi-sliders" },
    { id: "notifications", label: "Notifications", icon: "bi-bell" },
    { id: "security", label: "Security", icon: "bi-shield-lock" },
    { id: "account", label: "Account", icon: "bi-person-circle" },
  ];

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ background: "rgba(0,0,0,0.5)", zIndex: 5000 }}
    >
      <div
        className="bg-white rounded-4 shadow-lg d-flex"
        style={{
          width: "90%",
          maxWidth: 800,
          height: "500px",
          overflow: "hidden",
        }}
      >

        <div
          className="border-end p-3"
          style={{ width: "220px", background: "#f9f9f9" }}
        >
          <h6 className="mb-3 fw-bold">Settings</h6>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`settings-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <i className={`bi ${tab.icon} me-2`} /> {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-grow-1 p-4" style={{ overflowY: "auto" }}>
          {activeTab === "general" && (
            <>
              <h5>General</h5>
              {role !== "intern" && (
                <div className="mb-3">
                  <label className="form-label">Default Dashboard</label>
                  <select
                    name="dashboardView"
                    className="form-select"
                    value={settings.dashboardView}
                    onChange={handleChange}
                  >
                    {role === "admin" ? (
                      <>
                        <option value="dashboard">Dashboard</option>
                        <option value="reports">Reports</option>
                        <option value="users">Users</option>
                        <option value="notifications">Notifications</option>
                      </>
                    ) : (
                      <>
                        <option value="dashboard">Dashboard</option>
                        <option value="interns">Interns</option>
                        <option value="tasks">Tasks</option>
                        <option value="attendance">Attendance</option>
                        <option value="evaluations">Evaluations</option>
                        <option value="documents">Reports</option>
                        <option value="notifications">Notifications</option>
                      </>
                    )}
                  </select>
                </div>
              )}
              {role === "intern" && (
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    name="profileVisibility"
                    checked={settings.profileVisibility}
                    onChange={handleChange}
                  />
                  <label className="form-check-label">
                    Show my profile to others
                  </label>
                </div>
              )}
            </>
          )}

          {activeTab === "notifications" && (
            <>
              <h5>Notifications</h5>
              <div className="form-check mb-2">
                <input
                  className="form-check-input"
                  type="checkbox"
                  name="notifications"
                  checked={settings.notifications}
                  onChange={handleChange}
                />
                <label className="form-check-label">Enable notifications</label>
              </div>
            </>
          )}

          {activeTab === "security" && (
            <>
              <h5>Security</h5>
              <div className="mb-3">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-control"
                  name="password"
                  value={settings.password}
                  onChange={handleChange}
                  placeholder="Enter new password"
                />
              </div>
            </>
          )}

          {activeTab === "account" && (
            <>
              <h5>Account</h5>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  name="email"
                  value={settings.email}
                  onChange={handleChange}
                  placeholder="Update email"
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-control"
                  name="phone"
                  value={settings.phone}
                  onChange={handleChange}
                  placeholder="Update phone"
                />
              </div>
              {role === "intern" && (
                <button className="btn btn-outline-danger">
                  Delete Account
                </button>
              )}
            </>
          )}

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button
              className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="btn btn-success px-4 rounded-pill logout-button"
              onClick={handleSave}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
