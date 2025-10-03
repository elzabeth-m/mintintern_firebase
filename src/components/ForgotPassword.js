import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";
import logo from "../assets/1755373786646-removebg-preview.png";
import moon from "../assets/moon.png";
import sun from "../assets/sun.png";

function ForgotPassword() {
  const [darkMode, setDarkMode] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const navigate = useNavigate();

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark-theme", !darkMode);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let users = JSON.parse(localStorage.getItem("users")) || [];
    const savedUser = users.find((u) => u.email === email);

    if (!savedUser) {
      setMessage({ type: "danger", text: "No account found with this email!" });
      return;
    }

    setMessage({
      type: "success",
      text: `Password reset link sent to ${email} (simulation).`,
    });

    setTimeout(() => navigate("/login"), 2000);
  };

  return (
    <div>
      <div className={`position-relative ${darkMode ? "dark-theme" : ""}`}>
        <img alt="logo" src={logo} className="logo" />
        <button onClick={toggleTheme} className="theme-toggle-btn">
          <img src={darkMode ? sun : moon} alt="theme toggle" />
        </button>
      </div>

      <div className="container d-flex vh-100 align-items-center justify-content-center">
        <div className="p-4 rounded-4 auth-card">
          <h3 className="mb-3 text-center">Forgot Password</h3>

          {message.text && (
            <div className={`alert alert-${message.type}`} role="alert">
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label>Enter your email</label>
              <input
                type="email"
                className="form-control"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-success rounded-pill same-btn"
            >
              Send Reset Link
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
export default ForgotPassword;
