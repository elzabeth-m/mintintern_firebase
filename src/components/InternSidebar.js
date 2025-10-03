import React, { useState, useRef, useEffect } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import AvatarLetter from "./AvatarLetter.js";
import { auth} from "../firebase.js";
const WHITE = "#ffffff";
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

function InternSidebar({
  activePage,
  setActivePage,
  collapsed,
  setShowSettingsModal,
  setShowLogoutModal,
  setShowProfileShowModal,
  currentUser,
}) {
 const [user, setUser] = useState(null);

 useEffect(() => {
  async function fetchUser() {
    const { onAuthStateChanged } = await import("firebase/auth");
    const { loadCurrentUser } = await import("../utils/storage.js");

    onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await loadCurrentUser();
        setUser(profile);
      } else {
        setUser(null);
      }
    });
   }
  fetchUser();
 }, []);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: "bi-speedometer2" },
    { id: "tasks", label: "Tasks", icon: "bi-list-task" },
    { id: "attendance", label: "Attendance", icon: "bi-calendar-check" },
    { id: "evaluations", label: "Evaluations", icon: "bi-clipboard-check" },
    { id: "documents", label: "Documents", icon: "bi-file-earmark-text" },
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
        height: "100vh",
        position: "fixed",
        top: 0,
        left: 0,
        display: "flex",
        flexDirection: "column",
        zIndex: 1200,
        transition: "width .3s ease",
        background: "transparent",
      }}
    >
     
      <div
        style={{ height: "60px", background: "transparent", flexShrink: 0 }}
      />

  
      <div
        style={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          background: WHITE,
        }}
      >
   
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
          className="d-flex align-items-center border-0"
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
            role={user?.role || "intern"}
            size={40}
          />

          <div
            style={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              transform: collapsed ? "translateX(-100%)" : "translateX(0)",
              opacity: collapsed ? 0 : 1,
              transition: "all .25s ease",
            }}
          >
            {user && (
              <>
                <div className="fw-bold">
                  {user.name?.split(" ")[0] || "User"}
                </div>

                <div style={{ fontSize: "0.85rem", color: "#198754" }}>
                  {user.role}
                </div>
              </>
            )}
          </div>

          {showProfileMenu && (
            <div
              style={{
                position: "absolute",
                bottom: 60,
                left: 0,
                background: "#fff",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                borderRadius: 10,
                padding: "8px 10px",
                minWidth: 180,
                margin: "5px 10px",
                color: "#000",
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
                className="dropdown-item d-flex align-items-center gap-2 text-danger "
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

export default InternSidebar;
