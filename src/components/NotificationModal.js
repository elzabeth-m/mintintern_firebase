import React, { useEffect } from "react";
import { formatDate } from "../utils/dateUtils.js";
import { markAsRead } from "../utils/notifications.js"; 

export default function NotificationModal({ notif, onClose, currentUser }) {
 
  useEffect(() => {
    if (notif && currentUser) {
     
      markAsRead(notif.uid, currentUser.role); 
    }
  }, [notif, currentUser]);

  if (!notif) return null;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ background: "rgba(0,0,0,0.5)", zIndex: 5000 }}
    >
      <div
        className="bg-white p-4 rounded-4 shadow-lg"
        style={{ maxWidth: 500, width: "90%", color: "#000" }}
      >
        <h5 className="fw-bold mb-3">{notif.title}</h5>
        <p>{notif.message}</p>
       <div className="text-muted small">
  Date: {formatDate(notif.updatedAt || notif.createdAt)}
</div>

        <div className="d-flex justify-content-end gap-2 mt-3">
          <button
            type="button"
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
