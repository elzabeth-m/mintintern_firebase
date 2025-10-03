import React, { useState, useRef, useEffect } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

function toYMD(date) {
  if (!date || isNaN(date.getTime())) return "";
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function CalendarInput({ label, value, onChange }) {
  const today = toYMD(new Date());
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState("bottom"); 
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!value && onChange) {
      onChange(today);
    }
  }, [value, onChange, today]);

  
  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

 
  useEffect(() => {
    if (open && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      if (spaceBelow < 300 && spaceAbove > spaceBelow) {
        setPosition("top"); 
      } else {
        setPosition("bottom"); 
      }
    }
  }, [open]);

  const inputStyles = {
    borderRadius: "20px",
    border: "1px solid #90EE90",
    background: "#fff",
    color: "#000",
    width: "100%",
    padding: "6px 35px 6px 10px",
    cursor: "pointer",
  };

  const iconStyles = {
    position: "absolute",
    right: "10px",
    top: "50%",
    transform: "translateY(-50%)",
    cursor: "pointer",
    color: "#198754",
    fontSize: "18px",
  };
const popupStyles = {
  position: "absolute",
  ...(position === "bottom"
    ? { top: "100%", marginTop: "6px" }
    : { bottom: "100%", marginBottom: "6px" }), 
  left: 0,
  zIndex: 9999,
  background: "#fff",
  border: "1px solid #90EE90",
  borderRadius: "12px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
  padding: "8px",
  width: "100%",
  maxWidth: "350px",
};


  return (
    <div style={{ position: "relative", width: "100%" }} ref={wrapperRef}>
      {label && <label className="form-label">{label}</label>}
      <div style={{ position: "relative", width: "100%" }}>
        <input
          type="text"
          value={value || today}
          readOnly
          style={inputStyles}
          placeholder="Select date"
          onClick={() => setOpen((o) => !o)}
        />
        <i
          className="bi bi-calendar"
          style={iconStyles}
          onClick={() => setOpen((o) => !o)}
        />
      </div>

      {open && (
        <div style={popupStyles}>
          <Calendar
            value={value ? new Date(value) : new Date()}
            onChange={(d) => {
              const formatted = toYMD(d);
              onChange(formatted);
              setOpen(false);
            }}
            prev2Label="«"
            next2Label="»"
          />
        </div>
      )}
    </div>
  );
}
