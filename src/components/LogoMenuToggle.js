import React from "react";
import { List } from "react-bootstrap-icons";
import logo from "../assets/Ministry_of_Innovation_and_Technology_(Ethiopia).png";

const FIXED_WIDTH = 250;
const BLACK = "#000000ff";

function LogoMenuToggle({ collapsed, setCollapsed }) {
const handleToggle = () => {
  setCollapsed(!collapsed);
};


  return (
    <div
      className="d-flex align-items-center"
      style={{
        width: FIXED_WIDTH,
        padding: "0 16px",
        gap: "15px",
      }}
    >
  
      <div
        style={{
          padding: "8px",
          borderRadius: "50%",
          cursor: "pointer",
          transition: "background-color 0.2s ease",
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.backgroundColor = "rgba(25,135,84,0.1)")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.backgroundColor = "transparent")
        }
        onClick={handleToggle}
      >
        <List size={25} style={{ color: BLACK }} />
      </div>

 
      <img
        src={logo}
        alt="Logo"
        style={{
          width: 28,
          height: 28,
        }}
      />
    </div>
  );
}

export default LogoMenuToggle;
