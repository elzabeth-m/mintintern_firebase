import React from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import LogoMenuToggle from "./LogoMenuToggle.js";

function Navbar({ setCollapsed, collapsed }) {
  return (
    <nav
      className="navbar navbar-light bg-white"
      style={{
        height: "60px",
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 2001, 
        padding: 0,
      }}
    >
      <LogoMenuToggle collapsed={collapsed} setCollapsed={setCollapsed} />
    </nav>
  );
}

export default Navbar;
