import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import LandingPage from "./components/LandingPage.js";
import Login from "./components/Login.js";
import Register from "./components/Register.js";
import InternDashboard from "./components/InternDashboard.js";
import SupervisorDashboard from "./components/SupervisorDashboard.js";
import AdminDashboard from "./components/AdminDashboard.js";
import ProtectedRoute from "./components/ProtectedRoute.js";
import ForgotPassword from "./components/ForgotPassword.js";

import { autoFillAbsences } from "./utils/attendanceUtils.js";
import { loadAll } from "./utils/storage.js";

function App() {
useEffect(() => {
  const runAutoFill = async () => {
    const users = await loadAll("users"); 
    const approved = users.filter(
      (u) => u.role === "Intern" && u.startDate && u.endDate,
    );
    autoFillAbsences(approved);
  };

  runAutoFill();
  const interval = setInterval(runAutoFill, 1000 * 60 * 60 * 24);
  return () => clearInterval(interval);
}, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route
          path="/intern-dashboard"
          element={
            <ProtectedRoute role="Intern">
              <InternDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/supervisor-dashboard"
          element={
            <ProtectedRoute role="Supervisor">
              <SupervisorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute role="Admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

      
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
