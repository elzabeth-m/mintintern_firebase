import React, { useState } from "react";
import { Link } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";
import logo from "../assets/1755373786646-removebg-preview.png";
import moon from "../assets/moon.png";
import sun from "../assets/sun.png";

function LandingPage() {
  const [darkMode, setDarkMode] = useState(false);

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark-theme", !darkMode);
  };

  return (
    <div className={darkMode ? "dark-theme" : ""}>
     
      <div className="top-bar d-flex justify-content-between align-items-center px-4 py-2">
        <Link to="/" style={{ textDecoration: "none" }}>
          <img
            alt="logo of mint"
            src={logo}
            className="logo"
            style={{ cursor: "pointer", height: "80px" }}
          />
        </Link>

        <button onClick={toggleTheme} className="theme-toggle-btn">
          <img src={darkMode ? sun : moon} alt="theme toggle" />
        </button>
      </div>

      <div className="landing-wrapper">
        <div className="p-4 rounded-4 landing-card">
          <h2 className="text-center mb-3">MINT Intern Management System</h2>
          <p className="text-center custom-color">
            Welcome! Please login to continue. Interns can also register.
          </p>
          <div className="d-flex justify-content-center gap-3 landing-botton">
            <Link
              to="/login"
              className="btn btn-success rounded-pill flex-fill text-center same-btn"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="btn btn-outline-success rounded-pill flex-fill text-center same-btn"
            >
              Register
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LandingPage;
