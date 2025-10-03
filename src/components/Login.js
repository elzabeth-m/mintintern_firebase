import React, { useState, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./styles.css";
import logo from "../assets/1755373786646-removebg-preview.png";
import moon from "../assets/moon.png";
import sun from "../assets/sun.png";
import AlertMessage from "./AlertMessage.js"; 

import { doc, getDoc } from "firebase/firestore";
import { setPersistence, browserLocalPersistence, browserSessionPersistence, signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase.js";

function Login() {
  const [darkMode, setDarkMode] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    role: "Intern",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [formMessage, setFormMessage] = useState({ type: "", text: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.state?.message) {
      setFormMessage({ type: "success", text: location.state.message });
      window.history.replaceState({}, document.title); 
    }
  }, [location]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFieldErrors({ ...fieldErrors, [e.target.name]: "" });
  };

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark-theme", !darkMode);
  };

const handleSubmit = async (e) => {
  e.preventDefault();

  let errors = {};
  if (!formData.email) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!formData.password) errors.password = "Password is required.";

  if (Object.keys(errors).length) {
    setFieldErrors(errors);
    setFormMessage({ type: "", text: "" });
    return;
  }

 try {
   
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);


    const cred = await signInWithEmailAndPassword(auth, formData.email, formData.password);

    const snap = await getDoc(doc(db, "users", cred.user.uid));
    if (!snap.exists()) throw new Error("User profile missing.");
    const userData = snap.data();


    if (userData.role !== formData.role) throw new Error(`This account is not a ${formData.role}.`);
   if (userData.role === "Intern" && userData.status !== "active") {
  throw new Error("Your registration is still pending admin approval.");
}

    setFormMessage({ type: "success", text: "Login successful! Redirecting..." });

    setTimeout(() => {
      if (userData.role === "Intern") navigate("/intern-dashboard");
      if (userData.role === "Supervisor") navigate("/supervisor-dashboard");
      if (userData.role === "Admin") navigate("/admin-dashboard");
    }, 1500);
  } catch (err) {
    setFormMessage({ type: "error", text: err.message });
  }
};
  return (
    <div>
      <div className="top-bar d-flex justify-content-between align-items-center px-4 py-2">
        <Link to="/" style={{ textDecoration: "none" }}>
          <img
            alt="logo"
            src={logo}
            className="logo"
            style={{ cursor: "pointer", height: "80px" }}
          />
        </Link>

        <button onClick={toggleTheme} className="theme-toggle-btn">
          <img src={darkMode ? sun : moon} alt="theme toggle" />
        </button>
      </div>

      <div className="container login-container">
        <div className="p-4 rounded-4 auth-card position-relative">
          <h3 className="mb-4 text-center">Login</h3>

          {formMessage.text && (
            <div className={`form-global-message ${formMessage.type}`}>
              <AlertMessage
                type={formMessage.type}
                message={formMessage.text}
                onClose={() => setFormMessage({ type: "", text: "" })}
              />
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                className="form-control"
                value={formData.email}
                onChange={handleChange}
              />

              {fieldErrors.email && (
                <AlertMessage
                  type="error"
                  message={fieldErrors.email}
                  onClose={() => setFieldErrors({ ...fieldErrors, email: "" })}
                />
              )}
            </div>

         
            <div className="form-group">
              <label>Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  className="form-control"
                  value={formData.password}
                  onChange={handleChange}
                  style={{ paddingRight: "40px" }}
                />
                <i
                  className={`bi ${showPassword ? "bi-eye" : "bi-eye-slash"}`}
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    cursor: "pointer",
                    color: "#198754",
                  }}
                ></i>
              </div>

              {fieldErrors.password && (
                <AlertMessage
                  type="error"
                  message={fieldErrors.password}
                  onClose={() =>
                    setFieldErrors({ ...fieldErrors, password: "" })
                  }
                />
              )}
            </div>

     
            <div className="form-group">
              <label>Role</label>
              <select
                name="role"
                className="form-select"
                value={formData.role}
                onChange={handleChange}
              >
                <option>Intern</option>
                <option>Supervisor</option>
                <option>Admin</option>
              </select>
            </div>

           
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ accentColor: "green" }}
                />
                <label htmlFor="rememberMe" className="ms-2">
                  Remember me
                </label>
              </div>
              <Link
                to="/forgot-password"
                className="text-success"
                style={{ textDecoration: "none" }}
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="btn btn-success rounded-pill same-btn"
            >
              Login
            </button>
         
            {formData.role === "Intern" && (
              <p className="mt-3 text-center">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="text-success "
                  style={{ textDecoration: "none" }}
                >
                  Register here
                </Link>
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
export default Login;
