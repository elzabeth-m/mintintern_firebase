
import React from "react";

export default function PendingUserModal({ user, onClose }) {
  if (!user) return null;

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
          <div
            className="rounded-circle mb-2 d-flex align-items-center justify-content-center"
            style={{
              width: 80,
              height: 80,
              background: "#19875420",
              color: "#198754",
              fontSize: "2rem",
              fontWeight: "bold",
              margin: "0 auto",
            }}
          >
            {user.name?.[0] || "?"}
          </div>
          <h5 className="fw-bold mb-0">{user.name}</h5>
          <small className="text-muted">{user.role || "Intern"}</small>
        </div>

        <div className="mb-3">
          <label className="form-label fw-bold">Email</label>
          <div className="form-control-plaintext">{user.email || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="form-label fw-bold">University</label>
          <div className="form-control-plaintext">{user.university || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="form-label fw-bold">Department</label>
          <div className="form-control-plaintext">{user.department || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="form-label fw-bold">CV</label>
          <div className="form-control-plaintext">
            {user.cv ? (
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  alert("File storage not supported in this demo");
                }}
                style={{ color: "#198754", textDecoration: "none" }}
              >
                {user.cv}
              </a>
            ) : (
              "No CV uploaded"
            )}
          </div>
        </div>

        <div className="d-flex justify-content-end gap-2 mt-3">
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
