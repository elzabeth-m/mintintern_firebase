import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";
import logo from "../assets/1755373786646-removebg-preview.png";
import moon from "../assets/moon.png";
import sun from "../assets/sun.png";
import browse from "../assets/browse.png";
import AlertMessage from "./AlertMessage.js"; 
import { auth, db } from "../firebase.js";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";

const uid = () => Math.random().toString(36).slice(2, 9);

function Register() {
  const [darkMode, setDarkMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    university: "",
    department: "",
    password: "",
    confirmPassword: "",
    cv: null,
  });

  const [formMessage, setFormMessage] = useState({ type: "", text: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark-theme", !darkMode);
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData({ ...formData, [name]: files ? files[0] : value });
    setFieldErrors({ ...fieldErrors, [name]: "" });
  };

  const handleSubmit = async (e) => {
  e.preventDefault();

  let errors = {};
  if (!formData.name.trim()) errors.name = "Full Name is required.";
  if (!formData.email.trim()) errors.email = "Email is required.";
  if (!formData.university.trim()) errors.university = "University is required.";
  if (!formData.department.trim()) errors.department = "Department is required.";
  if (!formData.password) errors.password = "Password is required.";
  if (!formData.confirmPassword)
    errors.confirmPassword = "Confirm your password.";
  if (!formData.cv) errors.cv = "Please upload your CV.";

  if (
    formData.password &&
    formData.confirmPassword &&
    formData.password !== formData.confirmPassword
  ) {
    errors.confirmPassword = "Passwords do not match!";
  }
  if (
    formData.password &&
    (formData.password.length < 8 || !/\d/.test(formData.password))
  ) {
    errors.password =
      "Password must be at least 8 characters and contain a number.";
  }

  if (Object.keys(errors).length) {
    setFieldErrors(errors);
    return;
  }

  try {
    const cred = await createUserWithEmailAndPassword(
      auth,
      formData.email,
      formData.password
    );

  await setDoc(doc(db, "users", cred.user.uid), {
  name: formData.name,
  email: formData.email,
  university: formData.university,
  department: formData.department,
  role: "Intern",
  status: "pending",       
  cvFileName: formData.cv.name,
});


    setFormMessage({
      type: "success",
      text: "Registration submitted. Awaiting admin approval.",
    });

    setTimeout(() => {
      navigate("/login", {
        state: { message: "Registration submitted. Awaiting admin approval." },
      });
    }, 2000);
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

      <div className="container">
        <div className="p-4 rounded-4 register-card">
          <h3 className="mb-3 text-center">Intern Registration</h3>

          <div className="field-message">
            {formMessage.text && (
              <AlertMessage
                type={formMessage.type}
                message={formMessage.text}
                onClose={() => setFormMessage({ type: "", text: "" })}
              />
            )}
          </div>

          <form onSubmit={handleSubmit}>
          
            <div className="mb-3 form-group">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                className="form-control"
                onChange={handleChange}
              />
              <div className="field-message">
                {fieldErrors.name && (
                  <AlertMessage
                    type="error"
                    message={fieldErrors.name}
                    onClose={() => setFieldErrors({ ...fieldErrors, name: "" })}
                  />
                )}
              </div>
            </div>

           
            <div className="mb-3 form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                className="form-control"
                onChange={handleChange}
              />
              <div className="field-message">
                {fieldErrors.email && (
                  <AlertMessage
                    type="error"
                    message={fieldErrors.email}
                    onClose={() =>
                      setFieldErrors({ ...fieldErrors, email: "" })
                    }
                  />
                )}
              </div>
            </div>

            <div className="row">
              <div className="col-md-6 mb-3 form-group">
                <label>University</label>
                <input
                  type="text"
                  name="university"
                  className="form-control"
                  onChange={handleChange}
                />
                <div className="field-message">
                  {fieldErrors.university && (
                    <AlertMessage
                      type="error"
                      message={fieldErrors.university}
                      onClose={() =>
                        setFieldErrors({ ...fieldErrors, university: "" })
                      }
                    />
                  )}
                </div>
              </div>

              <div className="col-md-6 mb-3 form-group">
                <label>Department</label>
                <input
                  type="text"
                  name="department"
                  className="form-control"
                  onChange={handleChange}
                />
                <div className="field-message">
                  {fieldErrors.department && (
                    <AlertMessage
                      type="error"
                      message={fieldErrors.department}
                      onClose={() =>
                        setFieldErrors({ ...fieldErrors, department: "" })
                      }
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="mb-3 form-group" style={{ position: "relative" }}>
              <label>Password</label>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="form-control"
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
              <div className="field-message">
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
            </div>

            <div className="mb-3 form-group" style={{ position: "relative" }}>
              <label>Confirm Password</label>
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                className="form-control"
                onChange={handleChange}
                style={{ paddingRight: "40px" }}
              />
              <i
                className={`bi ${showConfirmPassword ? "bi-eye" : "bi-eye-slash"}`}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  cursor: "pointer",
                  color: "#198754",
                }}
              ></i>
              <div className="field-message">
                {fieldErrors.confirmPassword && (
                  <AlertMessage
                    type="error"
                    message={fieldErrors.confirmPassword}
                    onClose={() =>
                      setFieldErrors({ ...fieldErrors, confirmPassword: "" })
                    }
                  />
                )}
              </div>
            </div>


            <div className="mb-3 form-group">
              <label>Upload CV (PDF/DOC)</label>
              <label className="img-icon form-control w-50 d-flex align-items-center justify-content-between px-3 text-muted">
                <span>{formData.cv ? formData.cv.name : "Choose file..."}</span>
                <img
                  src={browse}
                  alt="browse"
                  className="img-icon"
                  style={{ width: 22, height: 22, cursor: "pointer" }}
                />
                <input
                  type="file"
                  name="cv"
                  accept=".pdf,.doc,.docx"
                  hidden
                  onChange={handleChange}
                />
              </label>
              <div className="field-message">
                {fieldErrors.cv && (
                  <AlertMessage
                    type="error"
                    message={fieldErrors.cv}
                    onClose={() => setFieldErrors({ ...fieldErrors, cv: "" })}
                  />
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-success rounded-pill same-btn"
            >
              Register
            </button>

            <p className="mt-3 text-center">
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-success"
                style={{ textDecoration: "none" }}
              >
                Login here
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
export default Register;
