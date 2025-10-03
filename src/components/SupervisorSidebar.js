import React, { useState, useRef, useEffect } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { loadCurrentUser } from "../utils/storage.js";

import AvatarLetter from "./AvatarLetter.js";
const WHITE = "#ffffff";
const GREEN = "#90EE90";
const BLACK = "#000000";

function MenuButton({ icon, label, active, onClick, collapsed }) {
  return (
    <button
      onClick={onClick}
      className="d-flex align-items-center border-0"
      style={{
        background: active ? "rgba(25,135,84,0.1)" : "transparent",
        color: BLACK,
        padding: "12px 15px",
        gap: 12,
        width: "calc(100% - 20px)",
        margin: "5px 10px",
        borderRadius: 8,
        cursor: "pointer",
        transition: "background-color 0.2s ease",
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.backgroundColor = "rgba(25,135,84,0.1)")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.backgroundColor = active
          ? "rgba(25,135,84,0.1)"
          : "transparent")
      }
    >
      <i
        className={`bi ${icon}`}
        style={{ fontSize: "1.2rem", minWidth: 24, textAlign: "center" }}
      />
      <span
        style={{
          whiteSpace: "nowrap",
          overflow: "hidden",
          transform: collapsed ? "translateX(-100%)" : "translateX(0)",
          opacity: collapsed ? 0 : 1,
          transition: "all .25s ease",
        }}
      >
        {label}
      </span>
    </button>
  );
}

function SupervisorSidebar({
  activePage,
  setActivePage,
  setShowSettingsModal,
  collapsed,
  setShowLogoutModal,
  setShowProfileShowModal,
  currentUser,
}) {
 const [user, setUser] = useState(null);

useEffect(() => {
  async function fetchUser() {
    const u = await loadCurrentUser();
    setUser(u);
  }
  fetchUser();
}, []);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: "bi-speedometer2" },
    { id: "interns", label: "Intern", icon: "bi-people" },
    { id: "tasks", label: "Task", icon: "bi-list-task" },
    { id: "attendance", label: "Attendance", icon: "bi-calendar-check" },
    { id: "evaluations", label: "Evaluations", icon: "bi-clipboard-check" },
    { id: "documents", label: "Reports", icon: "bi-file-earmark-text" },
    { id: "notifications", label: "Notifications", icon: "bi-bell" },
  ];

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      style={{
        width: collapsed ? 80 : 200,
        minHeight: "100vh", 
        position: "fixed",
        top: 0,
        left: 0,
        display: "flex",
        flexDirection: "column",
        zIndex: 1200,
        transition: "width .3s ease",
        background: WHITE,
      }}
    >

      <div style={{ height: "60px", flexShrink: 0 }} />

    
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>

        <ul className="nav flex-column mt-2" style={{ flexGrow: 1 }}>
          {menuItems.map((item) => (
            <li key={item.id} className="w-100">
              <MenuButton
                icon={item.icon}
                label={item.label}
                active={activePage === item.id}
                collapsed={collapsed}
                onClick={() => setActivePage(item.id)}
              />
            </li>
          ))}
        </ul>

        <div
          ref={profileRef}
          className="d-flex align-items-center"
          style={{
            margin: "5px 10px",
            background: "transparent",
            gap: 12,
            width: "calc(100% - 20px)",
            padding: "12px",
            borderRadius: 8,
            cursor: "pointer",
            transition: "background-color 0.2s ease",
            height: 64,
            marginTop: "auto", 
            
            position: "relative",
          }}
          onClick={() => setShowProfileMenu(!showProfileMenu)}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "rgba(25,135,84,0.1)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "transparent")
          }
        >
     
         <AvatarLetter
  name={user?.name || "User"}
  role={user?.role || "Supervisor"}
  size={40}
/>


    
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              whiteSpace: "nowrap",
              overflow: "hidden",
              transform: collapsed ? "translateX(-100%)" : "translateX(0)",
              opacity: collapsed ? 0 : 1,
              transition: "all .25s ease",
            }}
          >
            <div
  className="fw-bold"
  style={{ color: BLACK }}
  title={user?.name}
>
  {user?.name?.split(" ")[0] || "Supervisor"}
</div>
<div style={{ fontSize: "0.85rem", color: GREEN }}>
  {user?.role || "Supervisor"}
</div>

          </div>

          {showProfileMenu && (
            <div
              style={{
                position: "absolute",
                bottom: 70,
                left: 10,
                background: "#fff",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                borderRadius: 10,
                padding: "8px 10px",
                minWidth: 180,
                zIndex: 1300,
              }}
            >
              <button
                className="dropdown-item d-flex align-items-center gap-2"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowProfileShowModal(true);
                }}
              >
                <i className="bi bi-person-circle" /> Profile
              </button>

              <button
                className="dropdown-item d-flex align-items-center gap-2"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSettingsModal(true);
                }}
              >
                <i className="bi bi-gear" /> Settings
              </button>

              <button
                className="dropdown-item d-flex align-items-center gap-2 text-danger"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLogoutModal(true);
                }}
              >
                <i className="bi bi-box-arrow-right" /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SupervisorSidebar;
