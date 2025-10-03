
import React, { useMemo, useState, useEffect, useCallback } from "react";
import SettingsModal from "./SettingsModal.js";
import CalendarInput from "./CalendarInput.js";
import PendingUserModal from "./PendingUserModal.js"; 
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate } from "../utils/dateUtils.js"; 
import logo from "../assets/Ministry_of_Innovation_and_Technology_(Ethiopia).png";
import NotificationModal from "./NotificationModal.js"; 
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import AlertMessage from "./AlertMessage.js";
import { collection, query, onSnapshot, orderBy , addDoc,updateDoc,where} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { isWithinInternship } from "../utils/attendanceUtils.js";
import Navbar from "./Navbar.js";
import AdminSidebar from "./AdminSidebar.js";
import ProfileShowModal from "./ProfileShowModal.js";
import "./styles.css";
import { loadAll ,loadDoc } from "../utils/storage.js";
import { setDoc, doc, deleteDoc,getDoc ,serverTimestamp} from "firebase/firestore";
import { db } from "../firebase.js";
import { signOut } from "firebase/auth";
import { auth } from "../firebase.js";


import {
  getInbox,
  getSent,
  getTodays,
  markAsRead,
  unreadCount,
  subscribeNotifications
  ,sendNotification
} from "../utils/notifications.js";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const COLORS = ["#90EE90", "#198754", "#000"];

const uid = () => Math.random().toString(36).slice(2, 9);

const WHITE = "#ffffff";
const GREEN = "#90EE90";
const BLACK = "#000000";

const timeAgo = (createdAt, updatedAt = null) => {
  if (!createdAt) return "Unknown";

  const dateInput = updatedAt || createdAt; // prefer updatedAt if exists
  const date =
    typeof dateInput.toDate === "function"
      ? dateInput.toDate()
      : new Date(dateInput);

  if (isNaN(date)) return "Invalid date";

  const now = new Date();
  const diffMs = now - date;

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);

  let label;
  if (seconds < 5) label = "Just now";
  else if (seconds < 60) label = `${seconds} second${seconds !== 1 ? "s" : ""} ago`;
  else if (minutes < 60) label = `${minutes} minute${minutes !== 1 ? "s" : ""} ago`;
  else if (hours < 24) label = `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  else if (days < 7) label = `${days} day${days !== 1 ? "s" : ""} ago`;
  else label = date.toLocaleDateString();

  return updatedAt ? `edited ${label}` : label;
};



function AttendanceForm({ interns, onAdd }) {
  const [internId, setInternId] = useState("");
  const [date, setDate] = useState(formatDate(new Date()));
  const [status, setStatus] = useState("Present");

  const submit = (e) => {
    e.preventDefault();
    if (!internId) return;
    onAdd({ internId, date, status });
  };

  return (
    <form className="card mb-3 border-0" onSubmit={submit}>
      <div
        className="card-header border-0"
        style={{ background: WHITE, color: BLACK }}
      >
        Add Attendance
      </div>
      <div className="card-body d-flex flex-wrap gap-2">
        {/* Intern dropdown */}
        <div className="flex-fill">
          <select
            className="form-select"
            style={{ borderRadius: "20px", minWidth: "100%" }}
            value={internId}
            onChange={(e) => setInternId(e.target.value)}
          >
            <option value="">Select Intern</option>
            {interns.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>

        {/* Date picker */}
        <div className="flex-fill">
          <CalendarInput value={date} onChange={(d) => setDate(d)} />
        </div>

        {/* Status dropdown */}
        <div className="flex-fill">
          <select
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
             style={{ borderRadius: "20px", minWidth: "100%" }}
           
          >
            <option>Present</option>
            <option>Absent</option>
          </select>
        </div>

        {/* Add button */}
        <div className="d-grid">
          <button className="btn btn-success px-4 rounded-pill plogout-button">
            <i className="bi bi-plus-lg"></i> Add
          </button>
        </div>
      </div>
    </form>
  );
}


export default function AdminDashboard() {
  const [activePage, setActivePage] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [alertData, setAlertData] = useState({ type: "", message: "" });
const [users, setUsers] = useState([]);
const [pending, setPending] = useState([]);
const [currentUser, setCurrentUser] = useState(null);
 const [notifications, setNotifications] = useState([]);

useEffect(() => {
  const q = query(collection(db, "notifications"), orderBy("createdAt", "desc"));

  // live updates from Firestore
  const unsubscribe = onSnapshot(q, (snapshot) => {
    setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  });

  return () => unsubscribe();
}, []);


useEffect(() => {
  const unsubAuth = onAuthStateChanged(auth, (user) => {
    setCurrentUser(user ? { uid: user.uid, role: "Admin" } : null);
  });
  return () => unsubAuth();
}, []);

// Live listeners
useEffect(() => {
  const qActive = query(collection(db, "users"), where("status", "==", "active"));
  const unsubActive = onSnapshot(qActive, snap => {
    setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });

  const qPending = query(collection(db, "users"), where("status", "==", "pending"));
  const unsubPending = onSnapshot(qPending, snap => {
    setPending(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });

  return () => { unsubActive(); unsubPending(); };
}, []);
useEffect(() => {
  async function fetchUsers() {
    const allUsers = await loadAll("users");
    setUsers(allUsers.filter((u) => u.status === "active"));
    setPending(allUsers.filter((u) => u.status === "pending"));
  }
  fetchUsers();
}, []);
const [tasks, setTasks] = useState([]);

useEffect(() => {
  async function fetchTasks() {
    const allTasks = await loadAll("tasks");
    setTasks(allTasks);
  }
  fetchTasks();
}, []);


useEffect(() => {
  const q = query(collection(db, "tasks"), orderBy("createdAt", "desc"));

  const unsubscribe = onSnapshot(q, (snapshot) => {
    setTasks(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
  });

  return () => unsubscribe();
}, []);
const [attendance, setAttendance] = useState([]);
const [evaluations, setEvaluations] = useState([]);

useEffect(() => {
  const unsub = onSnapshot(
    query(collection(db, "attendance"), orderBy("date", "desc")),
    snap => setAttendance(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  );
  return () => unsub();
}, []);

useEffect(() => {
  const unsub = onSnapshot(
    query(collection(db, "evaluations"), orderBy("date", "desc")),
    snap => setEvaluations(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  );
  return () => unsub();
}, []);



useEffect(() => {
  if (!currentUser) return;
  // reuse your util
  return subscribeNotifications(currentUser,setNotifications);
}, [currentUser]);


// mark as read
const markAsReadAdmin= async (id) => {
  const userId = currentUser?.uid; // always uid

  if (!userId) return;

  try {
    await markAsRead(id, userId);
    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              readBy: n.readBy?.includes(userId)
                ? n.readBy
                : [...(n.readBy || []), userId],
            }
          : n
      )
    );
  } catch (err) {
    console.error("Failed to mark as read:", err);
  }
};

  const [notifTab, setNotifTab] = useState("all");
  const [selectedNotif, setSelectedNotif] = useState(null);
  useEffect(() => {
    console.log("AdminDashboard render - activePage:", activePage);
  }, [activePage]);

  useEffect(() => {
    console.log(
      "AdminDashboard render - notifications length:",
      notifications.length,
    );
  }, [notifications]);

useEffect(() => {
  const handleResize = () => {
    if (window.innerWidth < 1255) {
      setCollapsed(true);
    } else {
      setCollapsed(false);
    }
  };

  handleResize();
  window.addEventListener("resize", handleResize);
  return () => window.removeEventListener("resize", handleResize);
}, []);

 

 
  const supervisors = useMemo(
    () => users.filter((u) => u.role === "Supervisor" && u.status === "active"),
    [users],
  );
  const interns = useMemo(
    () => users.filter((u) => u.role === "Intern" && u.status === "active"),
    [users],
  );

async function approveUser(id, supervisorId = null, startDate, endDate) {
  const uRef = doc(db, "users", id);
  await updateDoc(uRef, {
    status: "active",      
    supervisorId: supervisorId || null,
    startDate: startDate || null,
    endDate: endDate || null,
    joinedDate: new Date().toISOString().split("T")[0],
  });
}



async function rejectUser(id) {
  const uRef = doc(db, "users", id);
  await updateDoc(uRef, { status: "rejected" });
}

async function changeRole(uidToChange, newRole) {
  await updateDoc(doc(db, "users", uidToChange), { role: newRole });
}

async function assignSupervisor(internId, supervisorId) {
  await updateDoc(doc(db, "users", internId), { supervisorId });
}

async function updateUser(updatedUser) {
  const { id, ...rest } = updatedUser;
  await setDoc(doc(db, "users", id), rest, { merge: true });
}

async function removeUser(uidToRemove) {
  await deleteDoc(doc(db, "users", uidToRemove));
}


const [deleteTarget, setDeleteTarget] = useState(null);

const deleteNotification = async (id) => {
  try {
    await deleteDoc(doc(db, "notifications", id));
    console.log("Notification deleted:", id);
  } catch (error) {
    console.error("Error deleting notification:", error);
  }
};

const confirmDelete = async () => {
  await deleteNotification(deleteTarget.id);
  setDeleteTarget(null);
};

const subscribeAttendance = (callback) => {
  const q = query(collection(db, "attendance"));
 return onSnapshot(q, (snap) => {
  const list = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      ...data,
      date: data.createdAt?.toDate?.() || data.date || new Date(), // normalize
    };
  });
  callback(list);
});

};

// Add or update attendance (Admin side)
// Add or update attendance (Admin side)

const addAttendanceFB = async ({ internId, date, status }) => {
  const internUser = await loadDoc("users", internId);

  // 🚨 Block if date not in internship range
if (!isWithinInternship(date, internUser)) {
  throw new Error(
    ` ${internUser.name || "This intern"}'s internship period is from ${internUser.startDate} to ${internUser.endDate}. You cannot add attendance on ${date}.`
  );
}


  const recordId = `${internId}_${date}`;
  const attRef = doc(db, "attendance", recordId);
  const snap = await getDoc(attRef);

  if (snap.exists()) {
    const existing = snap.data();

    // 🚨 Block if intern already logged in/out
    if (existing.checkIn || existing.checkOut) {
      throw new Error("Intern has already marked attendance for this date.");
    }

    // ✅ Admin can override status
    await updateDoc(attRef, {
      status,
      supervisorId: existing.supervisorId || null,
    });
    return;
  }

  // ✅ Create new record only if valid
  await setDoc(attRef, {
    internId,
    supervisorId: internUser?.supervisorId || null,
    date,
    checkIn: null,
    checkOut: null,
    status,
  });
};




// Live evaluations listener
const subscribeEvaluations = (callback) => {
  const q = query(collection(db, "evaluations"));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
};

// Add evaluation
const addEvaluationFB = async ({
  internId,
  evaluatorId,
  date,
  metrics,
  feedback,
  score,
}) => {
  await addDoc(collection(db, "evaluations"), {
    internId,
    evaluatorId,
    date,
    metrics,
    feedback,
    score,
  });
};

  const [attFilter, setAttFilter] = useState({
    from: "",
    to: "",
    internId: "all",
  });
  const [evalFilter, setEvalFilter] = useState({
    from: "",
    to: "",
    internId: "all",
    supervisorId: "all",
    department: "all",
    scoreRange: "all",
  });

  const filteredAttendance = useMemo(() => {
    return attendance.filter((a) => {
      const okIntern =
        attFilter.internId === "all" || a.internId === attFilter.internId;
      const dt = new Date(a.date);
      const fromOk = attFilter.from ? dt >= new Date(attFilter.from) : true;
      const toOk = attFilter.to ? dt <= new Date(attFilter.to) : true;
      return okIntern && fromOk && toOk;
    });
  }, [attendance, attFilter]);

  const filteredEvaluations = useMemo(() => {
    return evaluations.filter((e) => {
      const okIntern =
        evalFilter.internId === "all" || e.internId === evalFilter.internId;
      const dt = new Date(e.date);
      const fromOk = evalFilter.from ? dt >= new Date(evalFilter.from) : true;
      const toOk = evalFilter.to ? dt <= new Date(evalFilter.to) : true;
      return okIntern && fromOk && toOk;
    });
  }, [evaluations, evalFilter]);

  
  function downloadCSV(filename, rows) {
    const escapeCSV = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = rows.map((r) => r.map(escapeCSV).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  }
  const exportAttendanceCSV = () => {
    const rows = [
      ["Intern", "Date", "Check-In", "Check-Out", "Status"],
      ...filteredAttendance.map((a) => [
        users.find((u) => u.id === a.internId)?.name || "",
        a.date,
        a.checkIn || "-",
        a.checkOut || "-",
        a.status,
      ]),
    ];
    downloadCSV("attendance.csv", rows);
  };


  
  const [finalReportIntern, setFinalReportIntern] = useState("");

  const finalReportData = useMemo(() => {
    if (!finalReportIntern) return null;
    const intern = users.find((u) => u.id === finalReportIntern);
    const sup = intern?.supervisorId
      ? users.find((u) => u.id === intern.supervisorId)
      : null;

    const att = attendance.filter((a) => a.internId === finalReportIntern);
    const evs = evaluations.filter((e) => e.internId === finalReportIntern);
    const tks = tasks.filter((t) => t.assigneeId === finalReportIntern);
   const docs = documents.filter((d) => d.internId === finalReportIntern);

    const present = att.filter((a) => a.status === "Present").length;
    const absent = att.filter((a) => a.status !== "Present").length;

    const avgScore = evs.length
      ? (evs.reduce((s, e) => s + e.score, 0) / evs.length).toFixed(2)
      : "N/A";

    const evalSummary = {
      punctuality: evs.length
        ? (
            evs.reduce((s, e) => s + (e.metrics?.punctuality || 0), 0) /
            evs.length
          ).toFixed(2)
        : 0,
      taskcompletion: evs.length
        ? (
            evs.reduce((s, e) => s + (e.metrics?.taskcompletion || 0), 0) /
            evs.length
          ).toFixed(2)
        : 0,
      communication: evs.length
        ? (
            evs.reduce((s, e) => s + (e.metrics?.communication || 0), 0) /
            evs.length
          ).toFixed(2)
        : 0,
      teamwork: evs.length
        ? (
            evs.reduce((s, e) => s + (e.metrics?.teamwork || 0), 0) / evs.length
          ).toFixed(2)
        : 0,
    };

    return {
      intern,
      sup,
      att,
      evs,
      tks,
      docs,
      present,
      absent,
      avgScore,
      evalSummary,
    };
  }, [finalReportIntern, users, attendance, evaluations, tasks]);


  const [reportsTab, setReportsTab] = useState("attendance"); 

const exportFinalReportPDF = async () => {
  const input = document.querySelector(".print-section");
  if (!input) {
    alert("No final report found to export.");
    return;
  }

  const canvas = await html2canvas(input, { scale: 2 });
  const imgData = canvas.toDataURL("image/png");

  const pdf = new jsPDF("p", "mm", "a4");
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();


  const marginX = 15;
  const marginY = 20;

  const imgProps = pdf.getImageProperties(imgData);
  const imgWidth = pdfWidth - marginX * 2;
  const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
  const finalHeight = Math.min(imgHeight, pdfHeight - marginY * 2 - 10);

  pdf.addImage(imgData, "PNG", marginX, marginY, imgWidth, finalHeight);

  const footerY = marginY + finalHeight + 5; 
  pdf.setFontSize(9);
  pdf.setTextColor(100);
  const today = new Date().toLocaleDateString();
  pdf.text(`Date: ${today}`, marginX, footerY);
  pdf.text(`Page 1 of 1`, pdfWidth - marginX - 20, footerY);

  pdf.save("final_report.pdf");
};
const ReportsPage = ({ interns, supervisors, tasks, users }) => {

  const [evaluations, setEvaluations] = useState([]);
 


useEffect(() => {
  console.log("Evaluations loaded:", evaluations);
  evaluations.forEach(e => {
    console.log("Eval raw:", e);
  });
}, [evaluations]);

  // live load from Firestore
  useEffect(() => {
    const unsubAtt = subscribeAttendance(setAttendance);
   const unsubEval = subscribeEvaluations((evals) => {
  console.log("Raw evals snapshot:", evals);
  setEvaluations(evals);
});

    return () => {
      unsubAtt();
      unsubEval();
    };
  }, []);
const [expandedRow, setExpandedRow] = useState(null);

const toggleRow = (id) => {
  setExpandedRow((prev) => (prev === id ? null : id));
};

  // when you add attendance now call Firestore, not setState:
 const addAttendance = async (a) => {
  try {
    await addAttendanceFB(a);
    setAlertData({
      type: "success",
      message: "Attendance added successfully!",
    });
  } catch (err) {
    setAlertData({
      type: "warning",
      message: err.message,
    });
  }
};

    const [fade, setFade] = useState("fade-in");

    useEffect(() => {
    
      setFade("fade-out");
      const timer = setTimeout(() => {
        setFade("fade-in");
      }, 50);
      return () => clearTimeout(timer);
    }, [reportsTab]);

    return (
      <div className="page-container">
        <h2 className="mb-3" style={{ color: BLACK }}>
          Reports
        </h2>

        {/* Tabs */}
        <div className="d-flex gap-2 mb-3">
          {["attendance", "evaluations", "final"].map((tab) => (
            <button
              key={tab}
              className="btn px-4 rounded-pill"
              onClick={() => setReportsTab(tab)}
              style={{
                background: reportsTab === tab ? "#198754" : "transparent",
                color: reportsTab === tab ? WHITE : BLACK,
                border: "1px solid #198754",
                transition: "all 0.3s ease",
              }}
            >
              {tab === "attendance"
                ? "Attendance"
                : tab === "evaluations"
                  ? "Evaluations"
                  : "Final"}
            </button>
          ))}
        </div>

        {/* Smooth transition wrapper */}
        <div className={`tab-content ${fade}`}>
          {reportsTab === "attendance" && (
            <>
       {alertData && (
  <AlertMessage
    type={alertData.type}
    message={alertData.message}
    onClose={() => setAlertData(null)}
  />
)}


              <AttendanceForm interns={interns} onAdd={addAttendance} />
              <div className="report-filters">
                <div className="row g-2 align-items-end mb-3">
              
                <div className="col-md-3">
                 <CalendarInput
  value={attFilter.from}
  onChange={(newDate) =>
    setAttFilter((prev) => ({ ...prev, from: newDate }))
  }
/>
                </div>

                <div className="col-md-3">
                 <CalendarInput
  value={attFilter.to}
  onChange={(newDate) =>
    setAttFilter((prev) => ({ ...prev, to: newDate }))
  }
/>
                </div>

                <div className="col-md-3">
                  <label className="form-label">Intern</label>
                  <select
                    className="form-select"
                    value={attFilter.internId}
                    onChange={(e) =>
                      setAttFilter({ ...attFilter, internId: e.target.value })
                    }
                  >
                    <option value="all">All</option>
                    {interns.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3 d-flex gap-2">
                  <button
                    className="btn btn-outline-secondary px-4 rounded-pill pcancel-button"
                    onClick={() =>
                      setAttFilter({ from: "", to: "", internId: "all" })
                    }
                  >
                    Reset
                  </button>
                  <button
                    className="btn btn-success px-4 rounded-pill plogout-button"
                    onClick={exportAttendanceCSV}
                  >
                    <i className="bi bi-download"></i> Export CSV
                  </button>
                </div>
              </div>
              </div>
              

              <div
                className="card border-0"
                style={{ background: "rgba(25,135,84,0.08)" }}
              >
              <div className="card border-0">
                <div className="table-responsive-sm">
  <table className="table attendance-custom mb-0">
    <thead>
      <tr>
        <th>Intern</th>
        <th>Date</th>
    
        <th className="d-none d-md-table-cell">Check-In</th>
        <th className="d-none d-md-table-cell">Check-Out</th>
        <th>Status</th>
    
        <th className="d-md-none"></th>
      </tr>
    </thead>
    <tbody>
  {filteredAttendance.map((a) => {
    const internName = users.find((u) => u.id === a.internId)?.name || "—";
    return (
      <React.Fragment key={a.id}>
        {/* Main row */}
        <tr>
          <td data-label="Intern">{internName}</td>
          <td data-label="Date">{a.date}</td>
          <td data-label="Check-In" className="d-none d-md-table-cell">{a.checkIn || "—"}</td>
          <td data-label="Check-Out" className="d-none d-md-table-cell">{a.checkOut || "—"}</td>
          <td data-label="Status">
            <span className={`badge ${
              a.status === "Present"
                ? "badge-approved"
                : a.status === "Incomplete"
                ? "badge-revision"
                : "badge-pending"
            }`}>
              {a.status}
            </span>
          </td>
   
          <td className="d-md-none">
            <button
             style={{ color: "#198754", fontSize: "1.4rem" }}
              className="btn btn-sm btn-link"
              onClick={() => toggleRow(a.id)}
            >
              {expandedRow === a.id ? "▲" : "▼"}
            </button>
          </td>
        </tr>

        {expandedRow === a.id && (
          <tr className="d-md-none bg-light">
            <td colSpan="6">
              <div><strong>Check-In:</strong> {a.checkIn || "—"}</div>
              <div><strong>Check-Out:</strong> {a.checkOut || "—"}</div>
            </td>
          </tr>
        )}
      </React.Fragment>
    );
  })}
</tbody>

  </table>
</div>


                 
                </div>
              </div>
            </>
          )}

          {reportsTab === "evaluations" &&
            (() => {
           

              const filteredEvaluations = evaluations.filter((e) => {
                const matchIntern =
                  evalFilter.internId === "all" ||
                  e.internId === evalFilter.internId;

                const matchSup =
                  evalFilter.supervisorId === "all" ||
                  e.evaluatorId === evalFilter.supervisorId;

                const matchDept =
                  evalFilter.department === "all" ||
                  users.find((u) => u.id === e.internId)?.department ===
                    evalFilter.department;

                const matchDate =
                  (!evalFilter.from ||
                    new Date(formatDate(e.date)) >= new Date(evalFilter.from)) &&
                  (!evalFilter.to ||
                    new Date(formatDate(e.date)) <= new Date(evalFilter.to));

                const matchScore =
                  evalFilter.scoreRange === "all" ||
                  (evalFilter.scoreRange === "low" && e.score < 2) ||
                  (evalFilter.scoreRange === "medium" &&
                    e.score >= 2 &&
                    e.score < 4) ||
                  (evalFilter.scoreRange === "high" && e.score >= 4);

                return (
                  matchIntern &&
                  matchSup &&
                  matchDept &&
                  matchDate &&
                  matchScore
                );
              });

              const avgScore =
                filteredEvaluations.length > 0
                  ? (
                      filteredEvaluations.reduce(
                        (sum, e) => sum + Number(e.score || 0),
                        0,
                      ) / filteredEvaluations.length
                    ).toFixed(2)
                  : 0;

              
              const deptSummary = {};
              filteredEvaluations.forEach((e) => {
                const dept =
                  users.find((u) => u.id === e.internId)?.department ||
                  "Unknown";
                if (!deptSummary[dept])
                  deptSummary[dept] = { total: 0, count: 0 };
                deptSummary[dept].total += Number(e.score || 0);
                deptSummary[dept].count += 1;
              });
              const deptAverages = Object.entries(deptSummary).map(
                ([dept, { total, count }]) => ({
                  dept,
                  avg: (total / count).toFixed(2),
                }),
              );

              const trendData = {};
              filteredEvaluations.forEach((e) => {
                const month = new Date(e.date).toLocaleString("default", {
                  month: "short",
                  year: "numeric",
                });

                if (!trendData[month])
                  trendData[month] = { total: 0, count: 0 };
                trendData[month].total += Number(e.score || 0);
                trendData[month].count += 1;
              });
              const chartData = Object.entries(trendData).map(
                ([month, { total, count }]) => ({
                  month,
                  avg: (total / count).toFixed(2),
                }),
              );
const exportEvaluationsCSV = () => {
  const rows = filteredEvaluations.map((e) => [
    users.find((u) => u.id === e.internId)?.name || "Intern",
    users.find((u) => u.id === e.evaluatorId)?.name || "Supervisor",
    new Date(formatDate(e.date)).toLocaleDateString(),
    e.score,
    e.metrics?.punctuality ?? "—",
    e.metrics?.taskcompletion ?? "—",
    e.metrics?.communication ?? "—",
    e.metrics?.teamwork ?? "—",
    e.feedback || "—",
  ]);

  const csv = [
    [
      "Intern",
      "Evaluator",
      "Date",
      "Score",
      "Punctuality",
      "Task",
      "Communication",
      "Teamwork",
      "Feedback",
    ],
    ...rows,
  ]
    .map((r) =>
      r
        .map((field) =>
          typeof field === "string" && field.includes(",")
            ? `"${field}"` // quote if contains comma
            : field
        )
        .join(",")
    )
    .join("\n");

  // Add BOM for Windows Excel
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "evaluations.csv";
  a.click();
  window.URL.revokeObjectURL(url);
};

              
              const exportEvaluationsPDF = () => {
  const doc = new jsPDF();

  // Title
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.text("Evaluation Report", pageWidth / 2, 20, { align: "center" });

  // Prepare rows
  const rows = filteredEvaluations.map((e) => [
    users.find((u) => u.id === e.internId)?.name || "Intern",
    users.find((u) => u.id === e.evaluatorId)?.name || "Supervisor",
    new Date(formatDate(e.date)).toLocaleDateString(),
    e.score,
    e.metrics?.punctuality ?? "—",
    e.metrics?.taskcompletion ?? "—",
    e.metrics?.communication ?? "—",
    e.metrics?.teamwork ?? "—",
    e.feedback || "—",
  ]);

  // AutoTable
  autoTable(doc, {
    head: [
      [
        "Intern",
        "Evaluator",
        "Date",
        "Score",
        "Punctuality",
        "Task",
        "Communication",
        "Teamwork",
        "Feedback",
      ],
    ],
    body: rows,
    startY: 30,
    margin: { left: 10, right: 10 },
    headStyles: {
      fillColor: [25, 135, 84], // Bootstrap green
      textColor: [255, 255, 255],
      halign: "center",
      fontSize: 9,
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
      valign: "middle",
      overflow: "linebreak",
    },
    columnStyles: {
      0: { cellWidth: 22 }, // Intern
      1: { cellWidth: 25 }, // Evaluator
      2: { cellWidth: 18, halign: "center" }, // Date
      3: { cellWidth: 15, halign: "center" }, // Score
      4: { cellWidth: 23, halign: "center" }, // Punctuality
      5: { cellWidth: 20, halign: "center" }, // Task
      6: { cellWidth: 30 }, // Communication
      7: { cellWidth: 22 }, // Teamwork
      8: { cellWidth: "wrap" }, // Feedback
    },
  });

  // Footer with pagination
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - 30,
      doc.internal.pageSize.getHeight() - 10
    );
  }

  // Save
  doc.save("evaluations.pdf");
};

              return (
                <>
                  {/* Filters */}
                  <div className="row g-2 align-items-end mb-3">
                    <div className="col-md-3">
                      <CalendarInput
                        label="From"
                        value={evalFilter.from}
                        onChange={(d) =>
                          setEvalFilter({ ...evalFilter, from: d })
                        }
                      />
                    </div>
                    <div className="col-md-3">
                      <CalendarInput
                        label="To"
                        value={evalFilter.to}
                        onChange={(d) =>
                          setEvalFilter({ ...evalFilter, to: d })
                        }
                      />
                    </div>
                    <div className="col-md-2">
                      <label className="form-label">Intern</label>
                      <select
                        className="form-select"
                        value={evalFilter.internId}
                        onChange={(e) =>
                          setEvalFilter({
                            ...evalFilter,
                            internId: e.target.value,
                          })
                        }
                      >
                        <option value="all">All</option>
                        {interns.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-2">
                      <label className="form-label">Supervisor</label>
                      <select
                        className="form-select"
                        value={evalFilter.supervisorId}
                        onChange={(e) =>
                          setEvalFilter({
                            ...evalFilter,
                            supervisorId: e.target.value,
                          })
                        }
                      >
                        <option value="all">All</option>
                        {supervisors.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-2">
                      <label className="form-label">Department</label>
                      <select
                        className="form-select"
                        value={evalFilter.department}
                        onChange={(e) =>
                          setEvalFilter({
                            ...evalFilter,
                            department: e.target.value,
                          })
                        }
                      >
                        <option value="all">All</option>
                        {[...new Set(interns.map((i) => i.department))].map(
                          (d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ),
                        )}
                      </select>
                    </div>

                    <div className="col-md-2">
                      <label className="form-label">Score Range</label>
                      <select
                        className="form-select"
                        value={evalFilter.scoreRange}
                        onChange={(e) =>
                          setEvalFilter({
                            ...evalFilter,
                            scoreRange: e.target.value,
                          })
                        }
                      >
                        <option value="all">All</option>
                        <option value="low">Low (&lt;2)</option>
                        <option value="medium">Medium (2–3.9)</option>
                        <option value="high">High (4–5)</option>
                      </select>
                    </div>

                    <div className="col-md-12 d-flex gap-2 mt-2">
                      <button
                        className="btn btn-outline-secondary px-4 rounded-pill pcancel-button"
                        onClick={() =>
                          setEvalFilter({
                            from: "",
                            to: "",
                            internId: "all",
                            supervisorId: "all",
                            department: "all",
                            scoreRange: "all",
                          })
                        }
                      >
                        Reset
                      </button>
                      <button
                        className="btn btn-success px-4 rounded-pill plogout-button"
                        onClick={exportEvaluationsCSV}
                      >
                        <i className="bi bi-download"></i> CSV
                      </button>
                      <button
                        className="btn btn-success px-4 rounded-pill plogout-button"
                        onClick={exportEvaluationsPDF}
                      >
                        <i className="bi bi-file-earmark-pdf"></i> PDF
                      </button>
                    </div>
                  </div>

                  <div className="card border-0 report-card evaluations-table">
                    <div className="card-body p-0">
                      <table className="table attendance-custom mb-0 align-middle">
                        <thead>
  <tr>
    <th>Intern</th>
    <th>Evaluator</th>
    <th>Date</th>
    <th>Score</th>
    <th className="d-none d-lg-table-cell">Punctuality</th>
    <th className="d-none d-lg-table-cell">Task</th>
    <th className="d-none d-lg-table-cell">Communication</th>
    <th className="d-none d-lg-table-cell">Teamwork</th>
    <th>Feedback</th>
    <th className="d-lg-none"></th> 
  </tr>
</thead>

                       <tbody>
  {filteredEvaluations.map((e) => (
    <React.Fragment key={e.id}>
 
     <tr key={e.id}>
  <td data-label="Intern">{users.find(u => u.id === e.internId)?.name || "Intern"}</td>
  <td data-label="Evaluator">{e.evaluatorName || users.find(u => u.id === e.evaluatorId)?.name || "Supervisor"}</td>
  <td data-label="Date">{formatDate(e.date)}</td>
  <td data-label="Score">{e.score}</td>
  <td data-label="Punctuality" className="d-none d-lg-table-cell">{e.metrics?.punctuality ?? "—"}</td>
  <td data-label="Task" className="d-none d-lg-table-cell">{e.metrics?.taskcompletion ?? "—"}</td>
  <td data-label="Communication" className="d-none d-lg-table-cell">{e.metrics?.communication ?? "—"}</td>
  <td data-label="Teamwork" className="d-none d-lg-table-cell">{e.metrics?.teamwork ?? "—"}</td>
  <td data-label="Feedback">{e.feedback}</td>
</tr>


{expandedRow === e.id && (
  <tr className="d-lg-none bg-light">
    <td data-label="Punctuality">{e.metrics?.punctuality ?? "—"}</td>
    <td data-label="Task">{e.metrics?.taskcompletion ?? "—"}</td>
    <td data-label="Communication">{e.metrics?.communication ?? "—"}</td>
    <td data-label="Teamwork">{e.metrics?.teamwork ?? "—"}</td>
    <td data-label="Feedback">{e.feedback || "—"}</td>
  </tr>
)}

    </React.Fragment>
  ))}
</tbody>

                        {filteredEvaluations.length > 0 && (
                          <tfoot>
                            <tr
                              style={{
                                background: "#f9f9f9",
                                fontWeight: "bold",
                              }}
                            >
                              <td colSpan="3">Average</td>
                              <td>{avgScore}</td>
                              <td colSpan="5"></td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                 
                  {deptAverages.length > 0 && (
                    <div className="mb-4">
                      <h5>Department Averages</h5>
                      <ul className="list-group">
                        {deptAverages.map((d) => (
                          <li
                            key={d.dept}
                            className="list-group-item d-flex justify-content-between"
                          >
                            <span>{d.dept}</span>
                            <strong>{d.avg}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              );
            })()}

          {reportsTab === "final" && (
            <>
          

              <div className="row g-2 mb-3">
                <div className="col-md-6">
                  <select
                    className="form-select"
                    value={finalReportIntern}
                    onChange={(e) => setFinalReportIntern(e.target.value)}
                  >
                    <option value="">Select Intern</option>
                    {interns.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6 d-flex gap-2">
                  <button
                    className="btn btn-outline-secondary px-4 rounded-pill ocancel-button"
                    onClick={() => window.print()}
                    disabled={!finalReportData}
                  >
                    <i className="bi bi-printer"></i> Print
                  </button>
                  <button
                    className="btn btn-success px-4 rounded-pill ologout-button"
                    onClick={exportFinalReportPDF}
                    disabled={!finalReportData}
                  >
                    <i className="bi bi-file-earmark-pdf"></i> Export PDF
                  </button>
                </div>
              </div>

              {finalReportData && (
               <div className="card border-0 print-section">
              
                  <div
                    className="card-header border-0 d-flex justify-content-between flex-wrap"
                    style={{
                      background: WHITE,

                      color: BLACK,
                    }}
                  >
                    <div>
                      <strong>
                        Intern Name: {finalReportData.intern?.name}
                      </strong>
                      <div className="small text-muted" style={{ padding: 6 }}>
                        University: {finalReportData.intern?.university || "—"}
                      </div>
                      <div className="small text-muted" style={{ padding: 6 }}>
                        Department: {finalReportData.intern?.department || "—"}
                      </div>
                      <div className="small text-muted" style={{ padding: 6 }}>
                        Internship Period: 
                        {finalReportData.intern?.startDate || "—"} → 
                        {finalReportData.intern?.endDate || "—"}
                      </div>
                    </div>
                    <span className="text-muted">
                      Supervisor: {finalReportData.sup?.name || "—"}
                    </span>
                  </div>

                  <div className="card-body">
                
                    <div className="row g-3 mb-3">
                      <div className="col-md-3">
                        <div
                          className="p-3 rounded"
                          style={{
                            background: WHITE,
                          }}
                        >
                          <div className="small" style={{ color: BLACK }}>
                            Attendance
                          </div>
                          <div className="fw-bold" style={{ color: "#146c43" }}>
                            {finalReportData.present} Present / 
                            {finalReportData.absent} Absent
                          </div>
                          <div className="small text-muted">
                            {Math.round(
                              (finalReportData.present /
                                (finalReportData.present +
                                  finalReportData.absent || 1)) *
                                100,
                            )}
                            % Attendance
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div
                          className="p-3 rounded"
                          style={{
                            background: WHITE,
                          }}
                        >
                          <div className="small" style={{ color: BLACK }}>
                            Avg. Score
                          </div>
                          <div className="fw-bold" style={{ color: "#146c43" }}>
                            {finalReportData.avgScore}
                          </div>
                          <div className="small text-muted">
                            {finalReportData.avgScore >= 4
                              ? "Excellent"
                              : finalReportData.avgScore >= 3
                                ? "Good"
                                : "Needs Improvement"}
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div
                          className="p-3 rounded"
                          style={{
                            background: WHITE,
                          }}
                        >
                          <div className="small" style={{ color: BLACK }}>
                            Tasks
                          </div>
                          <div className="fw-bold" style={{ color: "#146c43" }}>
                            {
                              finalReportData.tks.filter(
                                (t) => t.status === "Completed",
                              ).length
                            } 
                            / {finalReportData.tks.length} Completed
                          </div>
                        </div>
                      </div>
                    </div>

                    <h6 style={{ color: BLACK }}>Evaluation Summary</h6>
                    <ul className="list-group border-0 mb-3">
                      <li className="list-group-item border-0" style={{}}>
                        Punctuality Avg: 
                        {finalReportData.evalSummary?.punctuality || 0}
                      </li>
                      <li className="list-group-item border-0" style={{}}>
                        Task Completion Avg: 
                        {finalReportData.evalSummary?.taskcompletion || 0}
                      </li>
                      <li className="list-group-item border-0" style={{}}>
                        Communication Avg: 
                        {finalReportData.evalSummary?.communication || 0}
                      </li>
                      <li className="list-group-item border-0" style={{}}>
                        Teamwork Avg: 
                        {finalReportData.evalSummary?.teamwork || 0}
                      </li>
                    </ul>

                    <h6 style={{ color: BLACK }}>Submitted Reports</h6>
                    <ul className="list-group mb-3">
                      {finalReportData.docs?.map((d) => (
                        <li
                          key={d.id}
                          className="list-group-item d-flex justify-content-between align-items-center"
                          style={{ borderColor: GREEN }}
                        >
                          <span>{d.name}</span>
                          <span className="small text-muted">{d.status}</span>
                        </li>
                      ))}
                    </ul>

              
                    <div className="mt-4 row">
                      <div className="col-md-6 text-center">
                        <p>________________________</p>
                        <p className="small">Supervisor Signature</p>
                      </div>
                      <div className="col-md-6 text-center">
                        <p>________________________</p>
                        <p className="small">Admin Signature</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
          
          
                </>
              
          )}
        </div>
      </div>
    );
  };

  const NotificationsPage = ({
    notifications,
    markAsReadAdmin,
    setSelectedNotif,
    notifTab,
    setNotifTab,
    setNotifications,
    confirmDelete
  }) => {
    const [fade, setFade] = useState("fade-in");
    const [showModal, setShowModal] = useState(false);
    const [editingNotif, setEditingNotif] = useState(null); 
    const [deleteTarget, setDeleteTarget] = useState(null);

    
    useEffect(() => {
      setFade("fade-out");
      const timer = setTimeout(() => setFade("fade-in"), 150);
      return () => clearTimeout(timer);
    }, [notifTab]);

    
    const inbox = getInbox(notifications, currentUser);
    const sent = getSent(notifications, currentUser);

    const todays = getTodays(inbox);

  const openNotif = (notif) => {
  // Inbox or Today → mark as read, show read-only modal
  if (notifTab === "inbox" || notifTab === "today") {
    // mark as read only if current user is not the sender
    if (notif.senderId !== currentUser.uid && notif.sender !== currentUser.uid) {
      markAsReadAdmin(notif.id);
    }
    setSelectedNotif(notif);
    return;
  }

  if (notifTab === "sent") {
    setSelectedNotif(notif);
  }
};



  
    return (
      <div className="page-container">
        <h2>Notifications</h2>

     
        <button
          type="button"
          className="btn btn-success px-4 rounded-pill ologout-button"
          onClick={() => {
            setEditingNotif(null); 
            setShowModal(true);
          }}
        >
          <i className="bi bi-megaphone"></i> Broadcast Notification
        </button>

    <div
  className="d-flex border-bottom mb-3"
  style={{ paddingTop: "20px", gap: "24px" }}
>
  <div
    onClick={() => setNotifTab("inbox")}
    className={`notif-tab ${notifTab === "inbox" ? "active" : ""}`}
    style={{ cursor: "pointer" }}
  >
    <span>Inbox</span>
    {unreadCount(inbox, currentUser?.uid) > 0 && (
      <span className="notif-count">
        {unreadCount(inbox, currentUser?.uid)}
      </span>
    )}
  </div>

  <div
    onClick={() => setNotifTab("today")}
    className={`notif-tab ${notifTab === "today" ? "active" : ""}`}
    style={{ cursor: "pointer" }}
  >
    <span>Today</span>
    {unreadCount(todays, currentUser?.uid) > 0 && (
      <span className="notif-count">
        {unreadCount(todays, currentUser?.uid)}
      </span>
    )}
  </div>

  <div
    onClick={() => setNotifTab("sent")}
    className={`notif-tab ${notifTab === "sent" ? "active" : ""}`}
    style={{ cursor: "pointer" }}
  >
    <span>Sent</span>
  
  </div>
</div>


<div className={`notif-list ${fade}`}>
  {(notifTab === "today" ? todays : notifTab === "sent" ? sent : inbox)
    .filter((n) => n && n.title && n.message)
    .map((n) => (
      <div className="notif-border" key={n.id}>
        <div
          className={`notif-item ${
            (n.readBy || []).includes(currentUser?.uid) ? "read" : "unread"
          }`}
          onClick={() => openNotif(n)}
        >
          {notifTab === "sent" ? (
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <div className="notif-title">{n.title}</div>
                <div className="notif-message">{n.message}</div>
         <small className="text-muted">
  {timeAgo(n.createdAt, n.updatedAt)}
</small>


              </div>
              <div className="d-flex gap-2">
                <button
                  className="btn btn-success px-4 rounded-pill plogout-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingNotif(n);
                    setShowModal(true);
                  }}
                >
                  <i className="bi bi-pencil"></i> Edit
                </button>
                <button
                  className="btn btn-outline-danger rounded-pill pcancel-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(n);
                  }}
                >
                  <i className="bi bi-trash"></i> Delete
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="notif-title">{n.title}</div>
              <div className="notif-message">{n.message}</div>
              <small className="text-muted">
  {timeAgo(n.createdAt, n.updatedAt)}
</small>

            </>
          )}
        </div>
      </div>
    ))}
</div>



        {showModal && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.7)", zIndex: 6000 }}
            onClick={() => setShowModal(false)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg position-relative"
              style={{ width: "60%", maxWidth: "700px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowModal(false)}
                className="btn-close position-absolute top-0 end-0 m-3"
              />
              <h4 className="mb-3">
                <i className="bi bi-megaphone"></i> 
                {editingNotif ? "Edit Sent Notification" : "Send Notification"}
              </h4>

<form
  onSubmit={async (e) => {
    e.preventDefault();
    if (!currentUser?.uid) {
      alert("You must be signed in as Admin to send a notification.");
      return;
    }

    const fd = new FormData(e.currentTarget);
    const title = fd.get("title");
    const message = fd.get("message");
    const audience = fd.get("audience");

  if (editingNotif) {
  const notifRef = doc(db, "notifications", editingNotif.id);
  await updateDoc(notifRef, {
    title,
    message,
    audience, 
    updatedAt: serverTimestamp(), 
  });
} else {
  await sendNotification({
    title,
    message,
    audience,
    senderId: currentUser.uid,
    senderRole: currentUser.role,
  });
}


    setShowModal(false);
  }}
>



                <div className="mb-3">
                  <label className="form-label">Title</label>
                  <input
                    name="title"
                    className="form-control"
                    defaultValue={editingNotif?.title || ""}
                    placeholder="Enter title"
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Message</label>
                  <textarea
                    name="message"
                    className="form-control"
                    defaultValue={editingNotif?.message || ""}
                    rows="6"
                    required
                  />
                </div>
              <div className="mb-3">
  <label className="form-label">Audience</label>
  <select
    name="audience"
    className="form-select"
    defaultValue={editingNotif?.audience || "All"}
  >
    <option value="All">All</option>
    <option value="Intern">Intern</option>
    <option value="Supervisor">Supervisor</option>
    <option value="Admin">Admin</option>
  </select>
</div>


                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-success px-4 rounded-pill logout-button"
                      disabled={!currentUser}
                  >
                    <i className="bi bi-send"></i> 
                    {editingNotif ? "Save Changes" : "Send"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}



        {deleteTarget && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.7)", zIndex: 6000 }}
            onClick={() => setDeleteTarget(null)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg position-relative"
              style={{ width: "400px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setDeleteTarget(null)}
                className="btn-close position-absolute top-0 end-0 m-3"
              />
              <h5 className="mb-3">Delete Notification</h5>
              <p>
                Are you sure you want to delete "
                <strong>{deleteTarget.title}</strong>"?
              </p>
              <div className="d-flex justify-content-end gap-2">
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-outline-danger rounded-pill cancel-button"
                  onClick={confirmDelete}
                >
                  <i className="bi bi-trash"></i> Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const UsersPage = ({
    users = [],
    pending = [],
    approveUser,
    rejectUser,
    changeRole,
    assignSupervisor,
    removeUser,
  }) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState("All");
    const [deptFilter, setDeptFilter] = useState("All");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [selectedUser, setSelectedUser] = useState(null); 
    const [editTarget, setEditTarget] = useState(null); 


    const [approveTarget, setApproveTarget] = useState(null);
    const [rejectTarget, setRejectTarget] = useState(null);

   
    const [supervisorChoice, setSupervisorChoice] = useState({});
  
    const [dateChoice, setDateChoice] = useState({});
const [expandedRow, setExpandedRow] = useState(null);
   
    const totalInterns = users.filter((u) => u.role === "Intern").length;
    const totalSupervisors = users.filter(
      (u) => u.role === "Supervisor",
    ).length;
    const totalAdmins = users.filter((u) => u.role === "Admin").length;

    const filteredUsers = useMemo(() => {
      return users.filter((u) => {
        const matchesSearch = u.name
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
        const matchesRole = roleFilter === "All" || u.role === roleFilter;
        const matchesDept = deptFilter === "All" || u.department === deptFilter;
        return matchesSearch && matchesRole && matchesDept;
      });
    }, [users, searchTerm, roleFilter, deptFilter]);

   
    const departments = [...new Set(users.map((u) => u.department))];

  
    const exportPDF = () => {
      const doc = new jsPDF();
      doc.addImage(logo, "PNG", 14, 10, 25, 20);
  
      doc.setFontSize(14);
      
      const pageWidth = doc.internal.pageSize.getWidth();
      doc.text(
        "MINT User Report",
        pageWidth / 2,
        25,
        { align: "center" }, 
      );

      const tableData = filteredUsers.map((u) => {
        const supName = u.supervisorId
          ? users.find((sup) => sup.id === u.supervisorId)?.name || "—"
          : "—";

        return [u.name, u.role, u.department || "—", supName];
      });

      autoTable(doc, {
        head: [["Name", "Role", "Department", "Supervisor"]],
        body: tableData,
        startY: 40, 
        headStyles: {
          fillColor: [25, 135, 84], 
          textColor: [255, 255, 255],
        },
      });
     
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(9);
        doc.text(
          `Page ${i} of ${pageCount}`,
          doc.internal.pageSize.getWidth() - 30,
          doc.internal.pageSize.getHeight() - 10,
        );
      }
      doc.save("users_report.pdf");
    };

    return (
      <div className="page-container">
        <h2 className="mb-4" style={{ color: BLACK }}>
          Users
        </h2>

        <div className="small-cards-row mb-4">
          <div className="small-card">
            <h2>{totalInterns}</h2>
            <p className="text-muted">Interns</p>
            <i
              className="bi bi-person-workspace"
              style={{ fontSize: "2.2rem", color: "#198754" }}
            ></i>
          </div>

          <div className="small-card">
            <h2>{totalSupervisors}</h2>
            <p className="text-muted">Supervisors</p>
            <i
              className="bi bi-people"
              style={{ fontSize: "2.2rem", color: "#198754" }}
            ></i>
          </div>

          <div className="small-card">
            <h2>{totalAdmins}</h2>
            <p className="text-muted">Admins</p>
            <i
              className="bi bi-person-gear"
              style={{ fontSize: "2.2rem", color: "#198754" }}
            ></i>
          </div>
        </div>


      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap"><div className="search-box d-flex align-items-center">
         
           <div className="search-box d-flex align-items-center flex-grow-1" style={{ borderRight: "1px solid rgba(25,135,84,0.08)" }}>
              <select
                className="form-select border-0"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                style={{ width: "140px", color: "gray" }}
              >
                <option value="All">All Roles</option>
                <option value="Admin">Admin</option>
                <option value="Supervisor">Supervisor</option>
                <option value="Intern">Intern</option>
              </select>
            </div>

            <div style={{ borderRight: "1px solid rgba(25,135,84,0.08)" }}>
              <select
                className="form-select border-0"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                style={{ width: "160px", color: "gray" }}
              >
                <option value="All">All Departments</option>
                {departments.map((d, idx) => (
                  <option key={idx} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

    
           <div className="search-input-wrapper">
  <input
    type="text"
    placeholder="Search..."
    className="form-control border-0 text-muted search-input"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    style={{ color: "gray" }}
  />

  <button
    className="btn btn-success px-3 search-toggle-btn"
    onClick={() => {
      const input = document.querySelector(".search-input");
      if (input) {
        input.classList.toggle("expanded"); 
        input.focus();
      }
    }}
  >
    <i className="bi bi-search"></i>
  </button>
</div>

          </div>

  
          <button
             className="btn btn-success px-4 rounded-pill mt-3 mt-lg-0" onClick={exportPDF}
          >
            <i className="bi bi-file-earmark-pdf"></i> Export PDF
          </button>
        </div>

       <div className="card mb-4 border-0" style={{ background: "rgba(25,135,84,0.08)" }}>
  <div
    className="card-header border-0 d-flex justify-content-between align-items-center"
    style={{ background: "rgba(25,135,84,0.08)", color: BLACK }}
  >
    <div className="d-flex align-items-center gap-2">
      <span>Pending Approvals</span>
      <span className="notif-count">{pending.length}</span>
    </div>
  </div>

  <div className="card-body p-0">
    <div className="table-responsive-sm">
      <table className="table attendance-custom mb-0">
        <thead>
          <tr>
            <th>Name</th>
            <th className="d-none d-md-table-cell">Role</th>
            <th className="d-none d-md-table-cell">Department</th>
            <th>Actions</th>
            <th className="d-md-none"></th> 
          </tr>
        </thead>
        <tbody>
          {pending.length === 0 && (
            <tr>
              <td colSpan={5} className="text-center text-muted">
                No pending users
              </td>
            </tr>
          )}
          {pending.map((p) => (
            <React.Fragment key={p.id}>
     
              <tr>
                <td>{p.name}</td>
                <td className="d-none d-md-table-cell">{p.role}</td>
                <td className="d-none d-md-table-cell">{p.department || "—"}</td>
                <td className="d-flex gap-2">
                  <button
                    className="btn btn-success px-4 rounded-pill plogout-button"
                    onClick={() => setApproveTarget(p)}
                  >
                    Approve
                  </button>
                  <button
                    className="btn btn-outline-danger rounded-pill pcancel-button"
                    onClick={() => setRejectTarget(p)}
                  >
                    Reject
                  </button>
                </td>
                <td className="d-md-none">
                  <button
                   style={{ color: "#198754", fontSize: "1.4rem" }}
                    className="btn btn-sm btn-link"
                    onClick={() => setExpandedRow(expandedRow === p.id ? null : p.id)}
                  >
                    {expandedRow === p.id ? "▲" : "▼"}
                  </button>
                </td>
              </tr>

              {expandedRow === p.id && (
                <tr className="d-md-none bg-light">
                  <td colSpan="5">
                    <div><strong>Role:</strong> {p.role}</div>
                    <div><strong>Department:</strong> {p.department || "—"}</div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  </div>
</div>

<div className="card border-0" style={{ background: "rgba(25,135,84,0.08)" }}>
  <div
    className="card-header border-0"
    style={{ background: "rgba(25,135,84,0.08)", color: BLACK }}
  >
    Active Users
  </div>
  <div className="card-body p-0">
    <div className="table-responsive-sm">
      <table className="table attendance-custom mb-0 table-hover align-middle">
        <thead>
          <tr>
            <th>Name</th>
            <th className="d-none d-md-table-cell">Role</th>
            <th className="d-none d-md-table-cell">Department</th>
            <th className="d-none d-md-table-cell">Supervisor</th>
            <th>Actions</th>
            <th className="d-md-none"></th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center text-muted">
                No active users found
              </td>
            </tr>
          ) : (
            filteredUsers.map((u) => (
              <React.Fragment key={u.id}>
                {/* Main Row */}
                <tr>
                 <td
  data-label="Name"
  style={{ cursor: "pointer", color: "#198754" }}
  onClick={() => setSelectedUser(u)}
>
  {u.name}
</td>

                  <td className="d-none d-md-table-cell">
                    <span
                      className={`badge ${
                        u.role === "Admin"
                          ? "badge-approved"
                          : u.role === "Supervisor"
                          ? "badge-revision"
                          : "badge-pending"
                      }`}
                      onClick={() =>
                        changeRole(
                          u.id,
                          u.role === "Admin"
                            ? "Supervisor"
                            : u.role === "Supervisor"
                            ? "Intern"
                            : "Admin"
                        )
                      }
                      style={{ cursor: "pointer" }}
                      title="Click to cycle role"
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="d-none d-md-table-cell">{u.department || "—"}</td>
                  <td className="d-none d-md-table-cell">
                    {u.supervisorId
                      ? users.find((sup) => sup.id === u.supervisorId)?.name || "—"
                      : "—"}
                  </td>
                  <td className="text-center">
                    <i
                      className="bi bi-pencil me-3"
                      style={{ cursor: "pointer", fontSize: "1.2rem" }}
                      title="Edit User"
                      onClick={() => setEditTarget(u)}
                    ></i>
                    <i
                      className="bi bi-trash"
                      style={{ cursor: "pointer",color:"red", fontSize: "1.2rem" }}
                      title="Delete User"
                      onClick={() => setDeleteTarget(u)}
                    ></i>
                  </td>
                  <td className="d-md-none">
                    <button
                      className="btn btn-sm btn-link"
                       style={{ color: "#198754", fontSize: "1.4rem" }}
                      onClick={() =>
                        setExpandedRow(expandedRow === u.id ? null : u.id)
                      }
                    >
                      {expandedRow === u.id ? "▲" : "▼"}
                    </button>
                  </td>
                </tr>

                {expandedRow === u.id && (
                  <tr className="d-md-none bg-light">
                    <td colSpan="6">
                      <div>
                        <strong>Role:</strong> {u.role}
                      </div>
                      <div>
                        <strong>Department:</strong> {u.department || "—"}
                      </div>
                      <div>
                        <strong>Supervisor:</strong> 
                        {u.supervisorId
                          ? users.find((sup) => sup.id === u.supervisorId)?.name ||
                            "—"
                          : "—"}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
</div>


        {selectedUser && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.6)", zIndex: 5000 }}
            onClick={() => setSelectedUser(null)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg"
              style={{ width: "500px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setSelectedUser(null)}
              />
              <h5 className="mb-3">User Profile</h5>
              <p>
                <strong>Name:</strong> {selectedUser.name}
              </p>
              <p>
                <strong>Role:</strong> {selectedUser.role}
              </p>
              <p>
                <strong>Department:</strong> {selectedUser.department}
              </p>
              <p>
                <strong>Supervisor:</strong> 
                {selectedUser.supervisorName || "—"}
              </p>
              <p>
                <strong>Email:</strong> {selectedUser.email || "—"}
              </p>
              <p>
                <strong>Joined:</strong> {selectedUser.joinedDate || "—"}
              </p>
              {selectedUser.role === "Intern" && (
                <>
                  <p>
                    <strong>Internship Start:</strong> 
                    {selectedUser.startDate || "—"}
                  </p>
                  <p>
                    <strong>Internship End:</strong> 
                    {selectedUser.endDate || "—"}
                  </p>
                </>
              )}
            </div>
          </div>
        )}

       
        {deleteTarget && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.6)", zIndex: 5000 }}
            onClick={() => setDeleteTarget(null)}
          >
            <div
                className="bg-white p-4 rounded-4 shadow-lg "
            style={{
              maxWidth: 400,
              width: "90%",
              color: "#000",
         
            }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setDeleteTarget(null)}
              />
              <h5 className="mb-3">Delete User</h5>
              <p>
                Are you sure you want to delete 
                <strong>{deleteTarget.name}</strong>?
              </p>
              <div className="d-flex gap-3 justify-content-center mt-3">
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-outline-danger rounded-pill cancel-button"
                  onClick={() => {
                    removeUser(deleteTarget.id);
                    setDeleteTarget(null);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
        {editTarget && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.6)", zIndex: 5000 }}
            onClick={() => setEditTarget(null)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg"
              style={{  maxWidth: 500,
              width: "90%", }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setEditTarget(null)}
              />
              <h5 className="mb-3">Edit User</h5>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);

                  const updated = {
                    ...editTarget,
                    name: fd.get("name"),
                    role: fd.get("role"),
                    department: fd.get("department"),
                    supervisorId:
                      editTarget.role === "Intern"
                        ? fd.get("supervisorId") || null
                        : null,
                    startDate:
                      editTarget.role === "Intern"
                        ? fd.get("startDate") || editTarget.startDate || null
                        : null,
                    endDate:
                      editTarget.role === "Intern"
                        ? fd.get("endDate") || editTarget.endDate || null
                        : null,
                  };

                  updateUser(updated);
                  setEditTarget(null);
                }}
              >
   
                <div className="mb-3">
                  <label className="form-label">Name</label>
                  <input
                    name="name"
                    defaultValue={editTarget.name}
                    className="form-control"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Role</label>
                  <select
                    name="role"
                    defaultValue={editTarget.role}
                    className="form-select"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Supervisor">Supervisor</option>
                    <option value="Intern">Intern</option>
                  </select>
                </div>


                <div className="mb-3">
                  <label className="form-label">Department</label>
                  <input
                    name="department"
                    defaultValue={editTarget.department}
                    className="form-control"
                  />
                </div>


                {editTarget.role === "Intern" && (
                  <>

                    <div className="mb-3">
                      <label className="form-label">Supervisor</label>
                      <select
                        name="supervisorId"
                        defaultValue={editTarget.supervisorId || ""}
                        className="form-select"
                      >
                        <option value="">No Supervisor</option>
                        {users
                          .filter((u) => u.role === "Supervisor")
                          .map((sup) => (
                            <option key={sup.id} value={sup.id}>
                              {sup.name}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="mb-3">
                      <CalendarInput
                        label="Internship Start Date"
                        value={editTarget.startDate}
                        onChange={(newDate) =>
                          setEditTarget({ ...editTarget, startDate: newDate })
                        }
                      />
                    </div>

                    <div className="mb-3">
                      <CalendarInput
                        label="Internship End Date"
                        value={editTarget.endDate}
                        onChange={(newDate) =>
                          setEditTarget({ ...editTarget, endDate: newDate })
                        }
                      />
                    </div>
                  </>
                )}

                <div className="d-flex gap-3 justify-content-center mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                    onClick={() => setEditTarget(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-success px-4 rounded-pill logout-button"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {approveTarget && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.6)", zIndex: 5000 }}
            onClick={() => setApproveTarget(null)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg"
              style={{ width: "500px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setApproveTarget(null)}
              />

              <h5 className="mb-3">Approve {approveTarget.role}</h5>

              {approveTarget.role === "Intern" && (
                <>
                  <div className="mb-3">
                    <label className="form-label">Assign Supervisor</label>
                    <select
                      className="form-select"
                      value={supervisorChoice[approveTarget.id] || ""}
                      onChange={(e) =>
                        setSupervisorChoice({
                          ...supervisorChoice,
                          [approveTarget.id]: e.target.value,
                        })
                      }
                    >
                      <option value="">No Supervisor</option>
                      {users
                        .filter((u) => u.role === "Supervisor")
                        .map((sup) => (
                          <option key={sup.id} value={sup.id}>
                            {sup.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Internship Start Date</label>
                    <CalendarInput
                      value={dateChoice[approveTarget.id]?.startDate || ""}
                      onChange={(d) =>
                        setDateChoice({
                          ...dateChoice,
                          [approveTarget.id]: {
                            ...dateChoice[approveTarget.id],
                            startDate: d,
                          },
                        })
                      }
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Internship End Date</label>
                    <CalendarInput
                      value={dateChoice[approveTarget.id]?.endDate || ""}
                      onChange={(d) =>
                        setDateChoice({
                          ...dateChoice,
                          [approveTarget.id]: {
                            ...dateChoice[approveTarget.id],
                            endDate: d,
                          },
                        })
                      }
                    />
                  </div>
                </>
              )}

              <div className="d-flex justify-content-end gap-2">
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill"
                  onClick={() => setApproveTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-success px-4 rounded-pill"
                  onClick={() => {
                    approveUser(
                      approveTarget.id,
                      supervisorChoice[approveTarget.id] || null,
                      dateChoice[approveTarget.id]?.startDate || null,
                      dateChoice[approveTarget.id]?.endDate || null,
                    );
                    setApproveTarget(null);
                  }}
                >
                  Approve
                </button>
              </div>
            </div>
          </div>
        )}

        {rejectTarget && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.6)", zIndex: 5000 }}
            onClick={() => setRejectTarget(null)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg"
              style={{ width: "400px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setRejectTarget(null)}
              />
              <h5 className="mb-3">Reject User</h5>
              <p>
                Are you sure you want to reject 
                <strong>{rejectTarget.name}</strong>?
              </p>
              <div className="d-flex justify-content-end gap-2">
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                  onClick={() => setRejectTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-outline-danger rounded-pill cancel-button"
                  onClick={() => {
                    rejectUser(rejectTarget.id);
                    setRejectTarget(null);
                  }}
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const DashboardPage = ({
    interns = [],
    supervisors = [],
    tasks = [],
    pending = [],
    notifications = [],
    approveUser = () => {},
    rejectUser = () => {},
    setActivePage,
    GREEN = "#90EE90",
    BLACK = "#000",
    WHITE = "#fff",
  }) => {
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedNotif, setSelectedNotif] = useState(null); 
    const [approveTarget, setApproveTarget] = useState(null);
    const [rejectTarget, setRejectTarget] = useState(null);
    const [supervisorChoice, setSupervisorChoice] = useState({});
    const [dateChoice, setDateChoice] = useState({});
    const roleData = useMemo(
      () => [
        { name: "Interns", value: interns.length },
        { name: "Supervisors", value: supervisors.length },
        { name: "Pending", value: pending.length },
      ],
      [interns, supervisors, pending],
    );

    const taskData = useMemo(() => {
      const grouped = {};
      tasks.forEach((task) => {
        const status = task.status || "Active";
        grouped[status] = (grouped[status] || 0) + 1;
      });
      return Object.keys(grouped).map((key) => ({
        name: key,
        value: grouped[key],
      }));
    }, [tasks]);

    const goToUsers = () => setActivePage("users");

    return (
     <div className="page-container">
  <h2 className="mb-4 text-dark">Welcome, Admin!</h2>
      
         <div className="row g-3 mb-4 text-center">


         <div className="col-12 col-sm-6 col-lg-3">

            <div className="small-card mx-auto" onClick={() => goToUsers("Intern")}>
            
            <h2>{interns.length}</h2> <p className="text-muted">Interns</p> 
            <i
              className="bi bi-person-workspace"
              style={{ fontSize: "2.2rem", color: "#198754" }}
            ></i>
          </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
          <div
            className="small-card mx-auto clickable"
            onClick={() => goToUsers("Supervisor")}
          >
            
            <h2>{supervisors.length}</h2>
            <p className="text-muted">Supervisors</p> 
            <i
              className="bi bi-people"
              style={{ fontSize: "2.2rem", color: "#198754" }}
            ></i>
          </div>
          </div>

          <div className="col-12 col-sm-6 col-lg-3">
            <div
            className="small-card clickable"
            onClick={() => goToUsers("All")}
          >
            
            <h2>{tasks.filter((t) => t.status !== "Done").length}</h2> 
            <p className="text-muted">Active Tasks</p> 
            <i
              className="bi bi-list-task "
              style={{ fontSize: "2.2rem", color: "#198754" }}
            ></i>
          </div>
          </div>
          
           <div className="col-12 col-sm-6 col-lg-3">
            <div
            className="small-card clickable"
            onClick={() => goToUsers("Pending")}
          >
            
            <h2>{pending.length}</h2> <p className="text-muted">Pending</p> 
            <i
              className="bi bi-person-plus"
              style={{ fontSize: "2.2rem", color: "#198754" }}
            ></i>
          </div>
           </div>
          
        </div>

       <div className="row g-3 mb-4">

          <div className="col-12 col-md-6">
            <div
              className="large-card w-100 d-flex flex-column"
              style={{ height: "100%" }}
            >
              <h2 className="mb-3">Role Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={roleData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {roleData.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>


                  <text
                    x="50%"
                    y="50%"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    style={{
                      fontSize: "22px",
                      fontWeight: "bold",
                      fill: BLACK,
                    }}
                  >
                    {interns.length + supervisors.length + pending.length}
                  </text>
                  <text
                    x="50%"
                    y="65%"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    style={{ fontSize: "12px", fill: BLACK }}
                  >
                    Total Users
                  </text>

                  <Tooltip
                                  contentStyle={{
                                    background: "rgba(25,135,84,0.1)",
                                    border: "1px solid #198754",
                                    borderRadius: "6px",
                                  }}
                               
                                />
                </PieChart>
              </ResponsiveContainer>

         <div className="role-legend mt-2">
  {roleData.map((r, i) => (
    <div key={i} className="d-flex align-items-center gap-2">
      <span
        style={{
          width: 14,
          height: 14,
          background: COLORS[i % COLORS.length],
          display: "inline-block",
        }}
      ></span>
      <span style={{ color: BLACK }}>{r.name}</span>
    </div>
  ))}
</div>

            </div>
          </div>


        <div className="col-12 col-md-6">
            <div
              className="task-trend w-100 d-flex flex-column"
              style={{ height: "100%" }}
            >
              <div className="eval">
                <h2 className="mb-3">Task Status Trend</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart
                    data={taskData}
                    margin={{ top: 20, right: 20, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="0"
                      vertical={false}
                      stroke="#e0e0e0"
                    />
                    <XAxis
                      dataKey="name"
                      stroke={BLACK}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis stroke={BLACK} tickLine={false} axisLine={false} />
                     <Tooltip
                                     contentStyle={{
                                       background: "rgba(25,135,84,0.1)",
                                       border: "1px solid #198754",
                                       borderRadius: "6px",
                                     }}
                                     cursor={{ fill: "rgba(25,135,84,0.1)" }}
                                   />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke={GREEN}
                      strokeWidth={3}
                      dot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

         <div className="row g-3 mb-4">

          <div className="col-12 col-md-6">
            <div
              className="card border-0"
              style={{
                background: "rgba(25,135,84,0.1)",
                borderRadius: "1rem",
              }}
            >
              <div
                className="card-header border-0 d-flex align-items-center"
                style={{
                  background: "transparent",
                  borderRadius: "1rem",
                  fontWeight: "bold",
                  fontSize: "1.2rem",
                  color: BLACK,
                }}
              >
                <i
                  className="bi bi-bell me-2"
                  style={{
                    borderRadius: "50%",
                    padding: "0.3rem",
                    color: "#198754",
                  }}
                ></i>
                Recent Notifications
              </div>
              <div
                style={{
                  maxHeight: "400px",
                  overflowY: "auto",
                  borderRadius: "0 0 1rem 1rem",
                }}
              >
                {notifications
                  .filter(
                    (n) =>
                      n &&
                      n.sender &&
                      n.sender !== "Admin" && 
                      (n.receiverId === "Admin" ||
                        n.audience === "Admin" ||
                        n.audience === "All"),
                  )
                  .slice(0, 5)
                  .map((n) => (
                    <div
                      key={n.id}
                      className="d-flex justify-content-between align-items-center m-3 p-3"
                      style={{
                        background: WHITE,
                        borderRadius: "1rem",
                        cursor: "pointer",
                      }}
                      onClick={() => setSelectedNotif(n)}
                    >
                      <div>
                        <small style={{ color: "#888" }}>
                          {n.title || "Notification"}
                        </small>
                        <div
                          style={{
                            fontWeight: "bold",
                            fontSize: "1.1rem",
                            textTransform: "capitalize",
                          }}
                        >
                          {n.message}
                        </div>
                      </div>
                      <small className="text-muted">{formatDate(n.date)}</small>
                    </div>
                  ))}
              </div>
            </div>
          </div>

         <div className="col-12 col-md-6">
            <div
              className="card border-0 "
              style={{
                background: "rgba(25,135,84,0.1)",
                borderRadius: "1rem",
              }}
            >
              <div
                className="card-header border-0 d-flex align-items-center"
                style={{
                  background: "transparent",
                  borderRadius: "1rem",
                  fontWeight: "bold",
                  fontSize: "1.2rem",
                  color: BLACK,
                }}
              >
                <i
                  className="bi bi-clock-history me-2"
                  style={{
                    borderRadius: "50%",
                    padding: "0.3rem",
                    color: "#198754",
                  }}
                ></i> 
                Pending User 
              </div> 
              <div
                style={{
                  maxHeight: "400px",
                  overflowY: "auto",
                  borderRadius: "0 0 1rem 1rem",
                }}
              >
                {pending.length === 0 ? (
                  <div className="p-3 text-center text-muted">
                    No pending users
                  </div>
                ) : (
                  pending.map((p) => (
                    <div
                      key={p.id}
                      className="d-flex justify-content-between align-items-center m-3 p-3"
                      style={{ background: WHITE, borderRadius: "1rem" }}
                    >
                      <div>
                         
                        <small
                          style={{ color: "#888", textTransform: "lowercase" }}
                        >
                           
                          {p.role} 
                        </small>
                        <div
                          style={{
                            fontWeight: "bold",
                            fontSize: "1.1rem",
                          }}
                        >
                           
                          {p.name} 
                        </div> 
                        <button
                          className="btn btn-success px-4 rounded-pill plogout-button"
                          style={{
                            color: BLACK,
                            borderRadius: "1rem",
                            fontSize: "0.75rem",
                          }}
                          onClick={() => setSelectedUser(p)}
                        >
                         
                          detail 
                        </button>
                      </div> 
                      <div className="d-flex gap-2">
                        <button
                          className=" pen-btn btn btn-success rounded-pill plogout-button"
                          onClick={() => setApproveTarget(p)} 
                       
                        >
                          Approve
                        </button>

                        <button
                          className=" pen-btn btn btn-outline-danger rounded-pill pcancel-button"
                          onClick={() => setRejectTarget(p)} 
                        
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )} 
              </div> 
            </div> 
          </div> 
        </div> 

        {selectedUser && (
          <PendingUserModal
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
          />
        )} 

      {selectedNotif && (
  <NotificationModal
    notif={selectedNotif}
    currentUser={currentUser} 
    onClose={() => setSelectedNotif(null)}
  />
)}

        {approveTarget && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.6)", zIndex: 5000 }}
            onClick={() => setApproveTarget(null)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg modal-custom"
              style={{ width: "100%", maxWidth: "500px" }}

              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setApproveTarget(null)}
              />

              <h5 className="mb-3">Approve {approveTarget.role}</h5>

              {approveTarget.role === "Intern" && (
                <>
             
                  <div className="mb-3">
                    <label className="form-label">Assign Supervisor</label>
                    <select
                      className="form-select"
                      value={supervisorChoice[approveTarget.id] || ""}
                      onChange={(e) =>
                        setSupervisorChoice({
                          ...supervisorChoice,
                          [approveTarget.id]: e.target.value,
                        })
                      }
                    >
                      <option value="">No Supervisor</option>
                      {users
                        .filter((u) => u.role === "Supervisor")
                        .map((sup) => (
                          <option key={sup.id} value={sup.id}>
                            {sup.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Internship Start Date</label>
                    <CalendarInput
                      value={dateChoice[approveTarget.id]?.startDate || ""}
                      onChange={(d) =>
                        setDateChoice({
                          ...dateChoice,
                          [approveTarget.id]: {
                            ...dateChoice[approveTarget.id],
                            startDate: d,
                          },
                        })
                      }
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Internship End Date</label>
                    <CalendarInput
                      value={dateChoice[approveTarget.id]?.endDate || ""}
                      onChange={(d) =>
                        setDateChoice({
                          ...dateChoice,
                          [approveTarget.id]: {
                            ...dateChoice[approveTarget.id],
                            endDate: d,
                          },
                        })
                      }
                    />
                  </div>
                </>
              )}

              <div className="d-flex justify-content-end gap-2">
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                  onClick={() => setApproveTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-success px-4 rounded-pill logout-button"
                  onClick={() => {
                    approveUser(
                      approveTarget.id,
                      supervisorChoice[approveTarget.id] || null,
                      dateChoice[approveTarget.id]?.startDate || null,
                      dateChoice[approveTarget.id]?.endDate || null,
                    );
                    setApproveTarget(null);
                  }}
                >
                  Approve
                </button>
              </div>
            </div>
          </div>
        )}
        {rejectTarget && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.6)", zIndex: 5000 }}
            onClick={() => setRejectTarget(null)}
          >
            <div
              className="bg-white p-4 rounded shadow-lg modal-custom"
              style={{ width: "100%", maxWidth: "400px" }}

              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setRejectTarget(null)}
              />
              <h5 className="mb-3">Reject User</h5>
              <p>
                Are you sure you want to reject 
                <strong>{rejectTarget.name}</strong>?
              </p>
              <div className="d-flex justify-content-end gap-2">
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill cancel-button "
                  onClick={() => setRejectTarget(null)}
                >
                  Cancel
                </button>

                <button
                  className="btn btn-outline-danger rounded-pill cancel-button"
                  onClick={() => {
                    rejectUser(rejectTarget.id);
                    setRejectTarget(null);
                  }}
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };
 
  const renderPage = () => {
    if (activePage === "dashboard")
      return (
       <DashboardPage
  interns={users.filter(u => u.role === "Intern")}
  supervisors={users.filter(u => u.role === "Supervisor")}
  tasks={tasks}
  pending={pending}
  notifications={notifications}
  approveUser={approveUser}
  rejectUser={rejectUser}
  setActivePage={setActivePage}
/>

      );
    if (activePage === "reports") return <ReportsPage 
     users={users}
      interns={users.filter(u => u.role === "Intern")}
  supervisors={users.filter(u => u.role === "Supervisor")}
   tasks={tasks}
    />;
    if (activePage === "users")
      return (
            <UsersPage
      users={users}
      pending={pending}
      approveUser={approveUser}
      rejectUser={rejectUser}
      changeRole={changeRole}
      assignSupervisor={assignSupervisor}
      updateUser={updateUser}
      removeUser={removeUser}
    />
      );
    if (activePage === "notifications")
      return (
        <NotificationsPage
          setSelectedNotif={setSelectedNotif} 
          notifications={notifications}
          setNotifications={setNotifications}
          markAsReadAdmin={markAsReadAdmin} 
          currentUser={currentUser} 
          notifTab={notifTab}
          setNotifTab={setNotifTab}
         
         
          confirmDelete={confirmDelete}
        />
      );

    return null;
  };

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showProfileShowModal, setShowProfileShowModal] = useState(false);

  return (
  <div className="d-flex flex-row app-shell" style={{ minHeight: "100vh" }}>

<div
  className={`sidebar bg-white ${
    window.innerWidth <= 575.98 ? (collapsed ? "" : "open") : (collapsed ? "collapsed" : "")
  }`}
  style={
    window.innerWidth > 1255
      ? {
          width: collapsed ? "80px" : "220px",
          transition: "width 0.3s ease",
          flexShrink: 0,
        }
      : {}
  }
>
  <AdminSidebar
    activePage={activePage}
    setActivePage={setActivePage}
    collapsed={collapsed}
    setCollapsed={setCollapsed}
    setShowLogoutModal={setShowLogoutModal}
    setShowProfileShowModal={setShowProfileShowModal}
    setShowSettingsModal={setShowSettingsModal}
  />
</div>


      {showSettingsModal && (
        <SettingsModal
          role={currentUser?.role || "intern"} 
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showProfileShowModal && (
        <ProfileShowModal
          onClose={() => setShowProfileShowModal(false)}
          onEdit={() => {
            alert("Edit profile clicked"); 
          }}
        />
      )}

 
  <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
    <Navbar collapsed={collapsed} setCollapsed={setCollapsed} />
   <div className="flex-grow-1 p-4" style={{ marginTop: "70px", overflowY: "auto", minWidth: 0 }}>
      {renderPage()}
    </div>
  </div>

      {showLogoutModal && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{
            background: "rgba(0,0,0,0.5)",
            zIndex: 5000, 
          }}
        >
          <div
            className="bg-white p-4 rounded-4 shadow-lg "
            style={{
              maxWidth: 400,
              width: "90%",
              color: "#000",
              height: "200px",
            }}
          >
            <h5 className="mb-3 text-center">
              Are you sure you want to log out?
            </h5>

            <div className="d-flex gap-3 justify-content-center mt-3">
              <button
                className="btn btn-outline-danger rounded-pill cancel-button"
 
 onClick={() => {
  signOut(auth).then(() => {
    window.location.href = "/login";
  });
}}
              >
                Log out
              </button>
              <button
                className="btn btn-outline-secondary px-4 rounded-pill cancel-button "
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

        {selectedNotif && (
  <NotificationModal
    notif={selectedNotif}
    currentUser={currentUser} 
    onClose={() => setSelectedNotif(null)}
  />
)}
    </div>
  );
}
