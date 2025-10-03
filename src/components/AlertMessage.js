import { useEffect } from "react";
import "./styles.css";
const AlertMessage = ({ type, message, onClose }) => {
  useEffect(() => {
    if (!message) return;

    if (type === "info" || type === "success") {
      const timer = setTimeout(() => {
        onClose();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [type, message, onClose]);

  if (!message) return null;

  return (
    <div className={`field-message ${type}`}>
      <span className="message-text">{message}</span>
      <button
        type="button"
        className="field-close"
        onClick={onClose}
        aria-label="Close"
      >
        ×
      </button>
    </div>
  );
};

export default AlertMessage;
