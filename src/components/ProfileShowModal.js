import React from "react";
import { useState,useEffect } from "react";
import AvatarLetter from "./AvatarLetter.js";
import { auth } from "../firebase.js";
import { loadCurrentUser } from "../utils/storage.js";
export default function ProfileShowModal({ onClose, onEdit }) {
 const [user, setUser] = useState(null);
 useEffect(() => {
  async function fetchUser() {
    if (auth.currentUser) {
      const profile = await loadCurrentUser();
      setUser(profile);
    }
  }
  fetchUser();
}, []);
  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ background: "rgba(0,0,0,0.5)", zIndex: 5000 }}
    >
      <div
        className="bg-white p-4 rounded-4 shadow-lg"
        style={{ maxWidth: 450, width: "90%", color: "#000" }}
      >
      
        <div className="text-center mb-3">
          <div className="d-flex justify-content-center mb-2">
            <AvatarLetter
              name={user?.name || "User"}
              role={user?.role || "Unknown"}
              size={80}
            />
          </div>
          <h5 className="fw-bold mb-0">{user?.name || "Unknown User"}</h5>
          <small className="text-muted">{user?.role}</small>
        </div>

    
        <div className="mb-3">
          <label className="form-label fw-bold">Email</label>
          <div className="form-control-plaintext">{user?.email || "-"}</div>
        </div>

        {user?.role === "Intern" && (
          <>
            <div className="mb-3">
              <label className="form-label fw-bold">University</label>
              <div className="form-control-plaintext">
                {user?.university || "-"}
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-bold">Department</label>
              <div className="form-control-plaintext">
                {user?.department || "-"}
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-bold">CV</label>
              <div className="form-control-plaintext">
                {user?.cv ? (
                  <a
                    href="#"
                    onClick={() => alert("File storage not supported in demo")}
                    style={{ color: "#198754", textDecoration: "none" }}
                  >
                    {user.cv}
                  </a>
                ) : (
                  "No CV uploaded"
                )}
              </div>
            </div>
          </>
        )}

        {user?.role === "Supervisor" && (
          <div className="mb-3">
            <label className="form-label fw-bold">
              Organization Department
            </label>
            <div className="form-control-plaintext">
              {user?.department || "Not Assigned"}
            </div>
          </div>
        )}

        <div className="d-flex justify-content-end gap-2 mt-3">
          {user?.role === "Intern" && (
            <button
              className="btn btn-success px-4 rounded-pill logout-button"
              onClick={onEdit}
            >
              Edit
            </button>
          )}
          <button
            className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
