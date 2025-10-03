import React, { useState, useEffect } from "react";
import { auth } from "../firebase.js";
import { loadCurrentUser, saveDoc } from "../utils/storage.js";
import { updatePassword } from "firebase/auth";
import browse from "../assets/browse.png";
import AlertMessage from "./AlertMessage.js";

export default function ProfileEditModal({ onClose }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    university: "",
    department: "",
    role: "Intern",
    password: "",
    confirmPassword: "",
    cv: null,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formMessage, setFormMessage] = useState({ type: "", text: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    async function fetchUser() {
      const userData = await loadCurrentUser();
      if (userData) {
        setCurrentUser(userData);
        setForm({
          name: userData.name || "",
          email: userData.email || "",
          university: userData.university || "",
          department: userData.department || "",
          role: userData.role || "Intern",
          password: "",
          confirmPassword: "",
          cv: null,
        });
      }
    }
    fetchUser();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setForm({ ...form, [name]: files ? files[0] : value });
    setFieldErrors({ ...fieldErrors, [name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let errors = {};


    if (!form.name.trim()) errors.name = "Full name is required.";
    if (!form.email.trim()) errors.email = "Email is required.";
    if (!/\S+@\S+\.\S+/.test(form.email))
      errors.email = "Please enter a valid email address.";
    if (!form.university.trim()) errors.university = "University is required.";
    if (!form.department.trim()) errors.department = "Department is required.";

    if (form.password) {
      if (form.password.length < 8 || !/\d/.test(form.password)) {
        errors.password =
          "Password must be at least 8 characters and contain a number.";
      }
      if (!form.confirmPassword) {
        errors.confirmPassword = "Confirm your password.";
      } else if (form.password !== form.confirmPassword) {
        errors.confirmPassword = "Passwords do not match!";
      }
    }

    if (form.cv && !/\.(pdf|doc|docx)$/i.test(form.cv.name)) {
      errors.cv = "Please upload your CV (PDF or DOC only).";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormMessage({
        type: "error",
        text: "Please fix the highlighted errors.",
      });
      return;
    }

    try {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("User not authenticated");

      let updatedUser = {
        ...currentUser,
        name: form.name,
        email: form.email,
        university: form.university,
        department: form.department,
        role: form.role,
        cv: form.cv ? form.cv.name : currentUser.cv || null,
      };

  
      if (form.password) {
        await updatePassword(auth.currentUser, form.password);
        setFormMessage({
          type: "success",
          text: "Password updated successfully!",
        });
      }

      await saveDoc("users", uid, updatedUser);

      setFormMessage({ type: "success", text: "Profile updated successfully!" });

      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      console.error("Profile update failed:", err);
      setFormMessage({ type: "error", text: err.message });
    }
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ background: "rgba(0,0,0,0.5)", zIndex: 5000 }}
    >
      <div
        className="bg-white p-4 rounded-4 shadow-lg"
        style={{ maxWidth: 600, width: "90%", color: "#000" }}
      >
        <h5 className="fw-bold mb-3">Edit Profile</h5>

    
        {formMessage.text && (
          <div className="mb-3">
            <AlertMessage
              type={formMessage.type}
              message={formMessage.text}
              onClose={() => setFormMessage({ type: "", text: "" })}
            />
          </div>
        )}

        <form onSubmit={handleSubmit}>
        
          <div className="mb-3 form-group">
            <label className="form-label">Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              className="form-control"
            />
            {fieldErrors.name && (
              <AlertMessage
                type="error"
                message={fieldErrors.name}
                onClose={() => setFieldErrors({ ...fieldErrors, name: "" })}
              />
            )}
          </div>

          <div className="mb-3 form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              className="form-control"
              readOnly
            />
          </div>

          <div className="row mb-3">
            <div className="col form-group">
              <label className="form-label">University</label>
              <input
                type="text"
                name="university"
                value={form.university}
                onChange={handleChange}
                className="form-control"
              />
            </div>
            <div className="col form-group">
              <label className="form-label">Department</label>
              <input
                type="text"
                name="department"
                value={form.department}
                onChange={handleChange}
                className="form-control"
              />
            </div>
          </div>


          <div className="mb-3 form-group position-relative">
            <label className="form-label">Password</label>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={form.password}
              onChange={handleChange}
              className="form-control"
            />
            <i
              className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"} position-absolute`}
              style={{
                right: "12px",
                top: "40px",
                cursor: "pointer",
                fontSize: "1.2rem",
              }}
              onClick={() => setShowPassword(!showPassword)}
            />
          </div>

          <div className="mb-3 form-group position-relative">
            <label className="form-label">Confirm Password</label>
            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              className="form-control"
            />
            <i
              className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"} position-absolute`}
              style={{
                right: "12px",
                top: "40px",
                cursor: "pointer",
                fontSize: "1.2rem",
              }}
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            />
          </div>

 
          <div className="mb-3 form-group">
            <label className="form-label">Upload CV</label>
            <label className="img-icon form-control w-50 d-flex align-items-center justify-content-between px-3 text-muted">
              <span>{form.cv ? form.cv.name : "Choose file..."}</span>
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
          </div>

      
          <div className="d-flex justify-content-end gap-2 mt-3">
            <button
              type="submit"
              className="btn btn-success px-4 rounded-pill logout-button"
            >
              Save
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
