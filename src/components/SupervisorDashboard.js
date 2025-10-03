import React, { useState, useEffect, useMemo } from "react";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { auth, db } from "../firebase.js";
import {
  collection,
  query,
  where,
  orderBy,
setDoc,
  onSnapshot,
  addDoc,
  serverTimestamp,
  deleteDoc, 
  doc,
   updateDoc,
  arrayUnion,
   getDoc,
 
} from "firebase/firestore";




import { getAssignedInterns,loadAll,loadCurrentUser } from "../utils/storage.js";
import {
subscribeNotifications,
  getInbox,
  getSent,
  getTodays,
  unreadCount,
  markAsRead
  ,sendNotification
} from "../utils/notifications.js";
import Navbar from "./Navbar.js"; 
import SupervisorSidebar from "./SupervisorSidebar.js"; 
import NotificationModal from "./NotificationModal.js";
import logo from "../assets/Ministry_of_Innovation_and_Technology_(Ethiopia).png";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable"; 
import { formatDate } from "../utils/dateUtils.js";
import ProfileShowModal from "./ProfileShowModal.js";
import SettingsModal from "./SettingsModal.js";
import "./styles.css";
import CalendarInput from "./CalendarInput.js";
import { signOut , onAuthStateChanged} from "firebase/auth";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

const GREEN = "#198754";
const BLACK = "#000";
const WHITE = "#fff";
const COLORS = [GREEN, BLACK];
const timeAgo = (createdAt, updatedAt = null) => {
  if (!createdAt) return "Unknown";

  const dateInput = updatedAt || createdAt; 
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

const uid = () => Math.random().toString(36).slice(2, 9);
export default function SupervisorDashboard() {
  const [activePage, setActivePage] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const supervisor = JSON.parse(localStorage.getItem("currentUser"));
  const interns = getAssignedInterns(supervisor?.id);
  const [tasks, setTasks] = useState([]);
useEffect(() => {
  loadAll("tasks").then(setTasks);
}, []);

 const [attendance, setAttendance] = useState([]);
const [evaluations, setEvaluations] = useState([]);
const [documents, setDocuments] = useState([]);

useEffect(() => {
  loadAll("attendance").then(setAttendance);
  loadAll("evaluations").then(setEvaluations);
  loadAll("documents").then(setDocuments);
}, []);
const [currentUser, setCurrentUser] = useState(null);
const [notifications, setNotifications] = useState([]);


useEffect(() => {
  const unsubAuth = onAuthStateChanged(auth, async (authUser) => {
    if (!authUser) {
      setCurrentUser(null);
      return;
    }

    const snap = await getDoc(doc(db, "users", authUser.uid));
    if (snap.exists()) {
      setCurrentUser({
        uid: authUser.uid,
        email: authUser.email,
        ...snap.data(), 
      });
    } else {
      setCurrentUser({
        uid: authUser.uid,
        email: authUser.email,
        role: "Supervisor",
      });
    }
  });

  return () => unsubAuth();
}, []);


useEffect(() => {
  if (!currentUser) return;
 return subscribeNotifications(currentUser, setNotifications);

}, [currentUser]);

  
  const assignTask = (intern, title) =>
    setTasks((prev) => [
      ...prev,
      {
        id: uid(),
        intern,
        title,
        deadline: formatDate(new Date()),
        status: "Pending",
      },
    ]);

  const updateTaskStatus = (id, status) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));

  const addEvaluation = (intern, score, feedback) =>
    setEvaluations((prev) => [
      ...prev,
      { id: uid(), intern, date: formatDate(new Date()), score, feedback },
    ]);

  const reviewDocument = (id, status) =>
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status } : d)),
    );


const markAsReadSupervisor = async (notifId) => {
 
  const userId = currentUser?.uid;

  if (!userId) {
    console.error("No userId found!");
    return;
  }

  try {

    await markAsRead(notifId, userId);

   
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notifId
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



  const supervisorInbox = notifications.filter(
    (n) =>
      (n.audience === "Supervisor" || n.audience === "All") &&
      n.sender !== "Supervisor",
  );



  const [notifTab, setNotifTab] = useState("inbox");
  
  
  
  

const DashboardPage = ({ setActivePage }) => {
  const [interns, setInterns] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const currentUser = auth.currentUser;


  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "users"),
      where("role", "==", "Intern"),
      where("supervisorId", "==", currentUser.uid),
      where("status", "==", "active")
    );
    const unsub = onSnapshot(q, snap =>
      setInterns(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return () => unsub();
  }, [currentUser]);


  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "tasks"),
      where("supervisorId", "==", currentUser.uid)
    );
    const unsub = onSnapshot(q, snap =>
      setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return () => unsub();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "attendance"),
      where("supervisorId", "==", currentUser.uid)
    );
    const unsub = onSnapshot(q, snap =>
      setAttendance(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return () => unsub();
  }, [currentUser]);


 useEffect(() => {
  if (!currentUser) return;

  const q = query(
    collection(db, "evaluations"),
    where("evaluatorId", "==", currentUser.uid)
  );

  const unsub = onSnapshot(q, snap =>
    setEvaluations(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  );

  return () => unsub();
}, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "notifications"),
      where("receiverId", "==", currentUser.uid)
    );
    const unsub = onSnapshot(q, snap =>
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return () => unsub();
  }, [currentUser]);

const completedTasks = tasks.filter(t => t.status === "Done");
const activeTasks = tasks.filter(t => t.status !== "Done");

  const taskData = [
    { name: "Completed", value: completedTasks.length },
    { name: "Active", value: activeTasks.length },
  ];

  const attendanceData = [
    {
      name: "Present",
      value: attendance.filter(a => a.status === "Present").length,
    },
    {
      name: "Absent",
      value: attendance.filter(a => a.status === "Absent").length,
    },
  ];

  const evaluationTrend = evaluations
  .map(e => ({
    date: e.date?.toDate ? e.date.toDate() : new Date(e.date),
    score: parseFloat(e.score),
  }))
  .sort((a, b) => a.date - b.date)
  .map(e => ({
    date: formatDate(e.date),
    score: e.score,
  }));


  const inbox = getInbox(notifications, currentUser) || [];

  return (
    <div className="page-container">
      <h2 className="mb-4" style={{ color: BLACK }}>
        Welcome, Supervisor!
      </h2>

      
      <div className="small-cards-row mb-4">
        <div
          className="small-card clickable"
          onClick={() => setActivePage("interns")}
        >
          <h2>{interns.length}</h2>
          <p className="text-muted">My Interns</p>
          <i className="bi bi-people" style={{ fontSize: "2.2rem", color: GREEN }} />
        </div>
        <div
          className="small-card clickable"
          onClick={() => setActivePage("tasks")}
        >
          <h2>{tasks.length}</h2>
          <p className="text-muted">Tasks</p>
          <i className="bi bi-list-task" style={{ fontSize: "2.2rem", color: GREEN }} />
        </div>
        <div
          className="small-card clickable"
          onClick={() => setActivePage("attendance")}
        >
          <h2>{attendance.length}</h2>
          <p className="text-muted">Attendance</p>
          <i
            className="bi bi-calendar-check"
            style={{ fontSize: "2.2rem", color: GREEN }}
          />
        </div>
        <div
          className="small-card clickable"
          onClick={() => setActivePage("notifications")}
        >
          <h2>{unreadCount(inbox, currentUser?.uid)
}</h2>
          <p className="text-muted">Notifications</p>
          <i
            className="bi bi-bell"
            style={{ fontSize: "2.5rem", color: GREEN, fontWeight: "bold" }}
          />
        </div>
      </div>

      <div className="row mb-4">
        <div className="col-md-6 d-flex">
          <div className="large-card w-100 d-flex flex-column">
            <h2 className="mb-3">Task Completion</h2>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={taskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {taskData.map((entry, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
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
                  {tasks.length}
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

            <div className="d-flex justify-content-center gap-4 mt-2">
              {taskData.map((d, i) => (
                <div key={i} className="d-flex align-items-center gap-2">
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      background: COLORS[i % COLORS.length],
                      display: "inline-block",
                    }}
                  />
                  <span style={{ color: BLACK }}>{d.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-md-6 d-flex">
          <div className="large-card w-100 d-flex flex-column">
            <h2 className="mb-3">Attendance Summary</h2>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={attendanceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {attendanceData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.name === "Present" ? GREEN : "#dc3545"}
                    />
                  ))}
                </Pie>
                   <Tooltip
                  contentStyle={{
                    background: "rgba(25,135,84,0.1)",
                    border: "1px solid #198754",
                    borderRadius: "6px",
                  }}
              
                />
              
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="row">
        <div className="col-12 d-flex">
          <div className="large-card w-100">
            <h2 className="mb-3">Evaluation Scores</h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart
                data={evaluationTrend}
                margin={{ top: 20, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="0" vertical={false} stroke="#e0e0e0" />
                <XAxis dataKey="date" stroke={BLACK} tickLine={false} axisLine={false} />
                <YAxis stroke={BLACK} tickLine={false} axisLine={false} domain={[0, 5]} />
                <Tooltip
                  contentStyle={{
                    background: "rgba(25,135,84,0.1)",
                    border: "1px solid #198754",
                    borderRadius: "6px",
                  }}
                   cursor={{ fill: "rgba(25,135,84,0.1)" }}
                />
                <Line type="monotone" dataKey="score" stroke={GREEN} strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
    );
  };

const InternManagementPage = ({ setActivePage }) => {
  const [interns, setInterns] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [uniFilter, setUniFilter] = useState("All");


  const currentUser = auth.currentUser;


  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "users"),
      where("role", "==", "Intern"),
      where("supervisorId", "==", currentUser.uid),
      where("status", "==", "active")
    );
    const unsub = onSnapshot(q, (snap) => {
      setInterns(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [currentUser]);

 
  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "tasks"),
      where("supervisorId", "==", currentUser.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [currentUser]);

useEffect(() => {
  if (!currentUser) return;
  const q = query(
    collection(db, "evaluations"),
    where("evaluatorId", "==", currentUser.uid)   
  );
  const unsub = onSnapshot(q, (snap) => {
    setEvaluations(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
  return () => unsub();
}, [currentUser]);


  useEffect(() => {
    interns.forEach(async (i) => {
      if (
        i.addedDate &&
        new Date(i.addedDate).toDateString() === new Date().toDateString()
      ) {
        await addDoc(collection(db, "notifications"), {
          title: `New Intern Assigned: ${i.name}`,
          message: `${i.name} from ${i.university} has been assigned to you.`,
          receiverId: currentUser?.uid,
          senderId: "System",
          role: "Supervisor",
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    });
  }, [interns, currentUser]);
const [expandedRow, setExpandedRow] = useState(null);

const toggleRow = (id) => {
  setExpandedRow(expandedRow === id ? null : id);
};

  const departments = [...new Set(interns.map((i) => i.department).filter(Boolean))];
  const universities = [...new Set(interns.map((i) => i.university).filter(Boolean))];

  const filteredInterns = useMemo(() => {
    return interns.filter((i) => {
      const matchesSearch = i.name?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDept = deptFilter === "All" || i.department === deptFilter;
      const matchesUni = uniFilter === "All" || i.university === uniFilter;
      return matchesSearch && matchesDept && matchesUni;
    });
  }, [interns, searchTerm, deptFilter, uniFilter]);

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.addImage(logo, "PNG", 14, 10, 25, 20);
    doc.setFontSize(14);
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.text("Supervisor Intern Report", pageWidth / 2, 25, { align: "center" });

    const tableData = filteredInterns.map((i) => [
      i.name,
      i.department,
      i.university || "—",
      i.email || "—",
    ]);

    autoTable(doc, {
      head: [["Name", "Department", "University", "Email"]],
      body: tableData,
      startY: 40,
      headStyles: { fillColor: [25, 135, 84], textColor: [255, 255, 255] },
    });

    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 30, doc.internal.pageSize.getHeight() - 10);
    }

    doc.save("interns_report.pdf");
  };


  const totalInterns = interns.length;
  const avgScore =
    evaluations.length > 0
      ? (
          evaluations
            .filter((e) => interns.some((m) => m.id === e.internId))
            .reduce((acc, e) => acc + e.score, 0) /
          evaluations.filter((e) => interns.some((m) => m.id === e.internId)).length
        ).toFixed(1)
      : "—";

  const activeTasks = tasks.filter(
    (t) => interns.some((m) => m.id === t.internId) && t.status !== "Completed"
  ).length;

  return (
    <div className="page-container">
      <h2 className="mb-4" style={{ color: BLACK }}>
        Intern Management
      </h2>

      <div className="small-cards-row mb-4">
        <div className="small-card">
          <h2>{totalInterns}</h2>
          <p className="text-muted">Total Interns</p>
          <i className="bi bi-people" style={{ fontSize: "2.2rem", color: "#198754" }} />
        </div>
        <div className="small-card">
          <h2>{activeTasks}</h2>
          <p className="text-muted">Active Tasks</p>
          <i className="bi bi-list-task" style={{ fontSize: "2.2rem", color: "#198754" }} />
        </div>
        <div className="small-card">
          <h2>{avgScore}</h2>
          <p className="text-muted">Avg Evaluation</p>
          <i className="bi bi-star-half" style={{ fontSize: "2.2rem", color: "#198754" }} />
        </div>
      </div>


<div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">

  <div className="search-box d-flex align-items-center">
    <div style={{ borderRight: "1px solid rgba(25,135,84,0.08)" }}>
      <select
        className="form-select border-0"
        value={deptFilter}
        onChange={(e) => setDeptFilter(e.target.value)}
      >
        <option value="All">All Departments</option>
        {departments.map((d, idx) => (
          <option key={idx}>{d}</option>
        ))}
      </select>
    </div>

    <div style={{ borderRight: "1px solid rgba(25,135,84,0.08)" }}>
      <select
        className="form-select border-0"
        value={uniFilter}
        onChange={(e) => setUniFilter(e.target.value)}
      >
        <option value="All">All Universities</option>
        {universities.map((u, idx) => (
          <option key={idx}>{u}</option>
        ))}
      </select>
    </div>

    <input
      type="text"
      placeholder="Search interns..."
      className="form-control border-0 text-muted"
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />

    <button className="btn btn-success px-3">
      <i className="bi bi-search"></i>
    </button>
  </div>


  <button
    className="btn btn-success px-4 rounded-pill"
    onClick={exportPDF}
  >
    <i className="bi bi-file-earmark-pdf"></i> Export PDF
  </button>
</div>




        <div
          className="card border-0"
          style={{ background: "rgba(25,135,84,0.08)" }}
        >
          <div
            className="card-header border-0"
            style={{ background: "rgba(25,135,84,0.08)", color: BLACK }}
          >
            Assigned Interns
          </div>
          <div className="card-body p-0">
            <table className="table attendance-custom mb-0 table-hover align-middle">
             <thead>
  <tr>
    <th>Name</th>
    <th className="d-none d-md-table-cell">Department</th>
    <th className="d-none d-md-table-cell">University</th>
    <th className="d-none d-md-table-cell">Email</th>
    <th>Tasks</th>
    <th>Evaluation</th>
    <th>Actions</th>
  
    <th className="d-md-none"></th>
  </tr>
</thead>

             <tbody>
  {filteredInterns.length === 0 ? (
    <tr>
      <td colSpan={7} className="text-center text-muted">
        No interns found
      </td>
    </tr>
  ) : (
    filteredInterns.map((i) => {
      const internTasks = tasks.filter((t) => t.internId === i.id);
      const internEvals = evaluations.filter((e) => e.internId === i.id);
      const avgEval = (
        internEvals.reduce((sum, e) => sum + e.score, 0) /
        Math.max(internEvals.length, 1)
      ).toFixed(1);

      return (
        <React.Fragment key={i.id}>
        
          <tr>
            <td
              style={{ cursor: "pointer", color: "#198754" }}
              onClick={() => setSelectedIntern(i)}
              data-label="Name"
            >
              {i.name}
            </td>
            <td data-label="Department" className="d-none d-md-table-cell">
              {i.department}
            </td>
            <td data-label="University" className="d-none d-md-table-cell">
              {i.university || "—"}
            </td>
            <td data-label="Email" className="d-none d-md-table-cell">
              {i.email || "—"}
            </td>
            <td data-label="Tasks">{internTasks.length}</td>
            <td data-label="Evaluation">{avgEval}</td>
            <td className="text-center">
              <i
                className="bi bi-list-task me-3"
                style={{ cursor: "pointer", fontSize: "1.4rem" }}
                title="View Tasks"
                onClick={() => setActivePage("tasks")}
              ></i>
              <i
                className="bi bi-star-half"
                style={{ cursor: "pointer", fontSize: "1.4rem" }}
                title="View Evaluations"
                onClick={() => setActivePage("evaluations")}
              ></i>
            </td>

            <td className="d-md-none">
              <button
                className="btn btn-sm btn-link"
                  style={{ color: "#198754", fontSize: "1.4rem" }}
                onClick={() => toggleRow(i.id)}
              >
                {expandedRow === i.id ? "▲" : "▼"}
              </button>
            </td>
          </tr>


          {expandedRow === i.id && (
            <tr className="d-md-none bg-light">
              <td colSpan="7">
                <div>
                  <strong>Department:</strong> {i.department || "—"}
                </div>
                <div>
                  <strong>University:</strong> {i.university || "—"}
                </div>
                <div>
                  <strong>Email:</strong> {i.email || "—"}
                </div>
              </td>
            </tr>
          )}
        </React.Fragment>
      );
    })
  )}
</tbody>

            </table>
          </div>
        </div>
      </div>
    );
  };
  
const TaskMonitoringPage = ({ setNotifications }) => {
  const [supervisor, setSupervisor] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [interns, setInterns] = useState([]);
const [deadline, setDeadline] = useState("");

  useEffect(() => {
    (async () => {
      const user = await loadCurrentUser();
      if (user?.role === "Supervisor") {
        setSupervisor(user);
      }
    })();
  }, []);

  useEffect(() => {
    if (!supervisor?.id) return;

    const q = query(
      collection(db, "users"),
      where("role", "==", "Intern"),
      where("supervisorId", "==", supervisor.id),
      where("status", "==", "active")
    );

    const unsub = onSnapshot(q, (snap) => {
      setInterns(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [supervisor?.id]);

  useEffect(() => {
    if (!supervisor?.id) return;

    const q = query(collection(db, "tasks"), where("supervisorId", "==", supervisor.id));

    const unsub = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [supervisor?.id]);

  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [reviewingTask, setReviewingTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
 

const assignTask = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const internId = fd.get("internId");
  const assignedIntern = interns.find((i) => i.id === internId);
  const file = fd.get("file");

  let fileUrl = null;
  let fileName = null;

  if (file && file.size > 0) {
    fileName = file.name;

    fileUrl = URL.createObjectURL(file);
  }

  const task = {
    internId,
    supervisorId: supervisor.id,
    title: fd.get("title"),
    description: fd.get("description"),
    deadline: fd.get("deadline"),
    status: "Assigned",
    file: fileName,
    fileUrl,  
    createdAt: new Date(),
  };

  await addDoc(collection(db, "tasks"), task);

  const notif = {
    title: "New Task Assigned",
    message: `${assignedIntern?.name}, you have a new task: ${task.title}`,
    receiverId: internId,
    sender: "Supervisor",
    audience: "Intern",
    createdAt: new Date(),
  };

  await addDoc(collection(db, "notifications"), notif);
  setNotifications?.((prev) => [notif, ...prev]);

  e.target.reset();
};

const [expandedRows, setExpandedRows] = useState({});

const toggleRow = (taskId) => {
  setExpandedRows((prev) => ({
    ...prev,
    [taskId]: !prev[taskId],
  }));
};


  const handleReview = async (taskId, action, feedback) => {
    const taskRef = doc(db, "tasks", taskId);
    const newStatus = action === "approve" ? "Done" : "In Progress";

    await updateDoc(taskRef, {
      status: newStatus,
      feedback,
    });

    const task = tasks.find((t) => t.id === taskId);
    const notif = {
      title: action === "approve" ? "Task Approved" : "Revision Requested",
      message: `${task.title}: ${feedback}`,
      receiverId: task.internId,
      sender: "Supervisor",
      createdAt: new Date(),
    };
    await addDoc(collection(db, "notifications"), notif);
    setNotifications?.((prev) => [notif, ...prev]);

    setReviewingTask(null);
  };

 
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const intern = interns.find((i) => i.id === t.internId);
      const matchesSearch =
        !searchTerm ||
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        intern?.name?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "All" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [tasks, searchTerm, statusFilter, interns]);

  return (
    <div className="page-container">
      <h2 className="mb-4" style={{ color: "#000" }}>
        Task Monitoring
      </h2>

      
      <form
        onSubmit={assignTask}
        className="mb-4 p-3 rounded shadow-sm"
        style={{ background: "rgba(25,135,84,0.08)" }}
      >
        <h5>Assign New Task</h5>
        <div className="row g-2">
          <div className="col-md-3">
            <label className="form-label">Intern</label>
            <select name="internId" className="form-select" required>
              <option value="">Select Intern</option>
              {interns.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-3">
            <label className="form-label">Task Title</label>
            <input name="title" type="text" className="form-control" required />
          </div>

         <div className="col-md-3">
    <CalendarInput 
      label="Deadline" 
      value={deadline} 
      onChange={(d) => setDeadline(d)} 
    />
    <input type="hidden" name="deadline" value={deadline} />
  </div>

          <div className="col-md-3">
            <label className="form-label">File</label>
            <input name="file" type="file" className="form-control" />
          </div>
          <div className="col-md-12 mt-2">
            <textarea
              name="description"
              className="form-control"
              placeholder="Task Description"
              rows="2"
            />
          </div>
          <div className="col-md-12 mt-2">
            <button type="submit" className="btn btn-success px-4 rounded-pill">
              Assign Task
            </button>
          </div>
        </div>
      </form>

        <div className="d-flex justify-content-between align-items-center mb-3">
          <div className="search-box d-flex align-items-center">
            <div style={{ borderRight: "1px solid rgba(25,135,84,0.08)" }}>
              <select
                className="form-select border-0"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ width: "160px", color: "gray" }}
              >
                <option value="All">All Status</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Submitted">Submitted</option>
                <option value="Done">Done</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Search tasks..."
              className="form-control border-0 text-muted"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ color: "gray" }}
            />
            <button className="btn btn-success px-3">
              <i className="bi bi-search"></i>
            </button>
          </div>
        </div>

        <div
          className="card border-0"
          style={{ background: "rgba(25,135,84,0.08)" }}
        >
          <div
            className="card-header border-0"
            style={{ background: "rgba(25,135,84,0.08)", color: "#000" }}
          >
            Assigned Tasks
          </div>
          <div className="card-body p-0">
  <div className="table-responsive-sm">
    <table className="table attendance-custom mb-0 table-hover align-middle">
  <thead>
  <tr>
    <th>Intern</th>
    <th>Task</th>
    <th className="d-none d-md-table-cell">Deadline</th>
    <th className="d-none d-md-table-cell">Status</th>
    <th className="d-none d-md-table-cell">File</th>
    <th className="d-none d-md-table-cell">Action</th>
    <th className="d-md-none"></th> 
  </tr>
</thead>

    <tbody>
  {filteredTasks.length === 0 ? (
    <tr>
      <td colSpan={6} className="text-center text-muted">
        No tasks found
      </td>
    </tr>
  ) : (
    filteredTasks.map((t) => {
      const intern = interns.find((i) => i.id === t.internId);
      return (
        <React.Fragment key={t.id}>
       
          <tr>
            <td data-label="Intern">{intern?.name}</td>
            <td data-label="Task">
              <strong>
                {t.title.length > 12 ? t.title.slice(0, 12) + "…" : t.title}
              </strong>
              <div className="small text-muted">
                {t.description.length > 12
                  ? t.description.slice(0, 12) + "…"
                  : t.description}
              </div>
            </td>

         
            <td data-label="Deadline" className="d-none d-md-table-cell">
              {t.deadline}
            </td>
            <td data-label="Status" className="d-none d-md-table-cell">
             <span
  className={`badge ${
    t.status === "Done"
      ? "badge-approved"
      : t.status === "In Progress"
      ? "badge-revision"
      : t.status === "Submitted"
      ? "badge-info"
      : "badge-pending"
  }`}
>
  {t.status}
</span>

            </td>
            <td data-label="File" className="d-none d-md-table-cell">
              {t.submissionFile ? (
                <button
                  className="btn btn-link"
                  onClick={() => setSelectedTask(t)}
                  style={{ textDecoration: "none", color: "#198754" }}
                >
                  View
                </button>
              ) : (
                "—"
              )}
            </td>
            <td data-label="Action" className="d-none d-md-table-cell">
              {t.status === "Submitted" ? (
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => setReviewingTask(t)}
                >
                  Review
                </button>
              ) : (
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => setSelectedTask(t)}
                >
                  History
                </button>
              )}
            </td>

            <td className="d-md-none">
              <button
               style={{ color: "#198754", fontSize: "1.4rem" }}
                className="btn btn-sm btn-link"
                onClick={() => toggleRow(t.id)}
              >
                {expandedRows[t.id] ? "▲" : "▼"}
              </button>
            </td>
          </tr>

          {expandedRows[t.id] && (
            <tr className="d-md-none bg-light">
              <td colSpan={3}>
                <div>
                  <strong>Deadline:</strong> {t.deadline}
                </div>
                <div>
                  <strong>Status:</strong>{" "}
                 <span
  className={`badge ${
    t.status === "Done"
      ? "badge-approved"
      : t.status === "In Progress"
      ? "badge-revision"
      : t.status === "Submitted"
      ? "badge-info"
      : "badge-pending"
  }`}
>
  {t.status}
</span>

                </div>
                <div>
                  <strong>File:</strong>{" "}
                  {t.submissionFile ? (
                    <button
                      className="btn btn-link p-0"
                      onClick={() => setSelectedTask(t)}
                      style={{ textDecoration: "none", color: "#198754" }}
                    >
                      View
                    </button>
                  ) : (
                    "—"
                  )}
                </div>
                <div className="mt-2">
                  {t.status === "Submitted" ? (
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => setReviewingTask(t)}
                    >
                      Review
                    </button>
                  ) : (
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => setSelectedTask(t)}
                    >
                      History
                    </button>
                  )}
                </div>
              </td>
            </tr>
          )}
        </React.Fragment>
      );
    })
  )}
</tbody>


    </table>
  </div>
</div>

        </div>

        {reviewingTask && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.5)", zIndex: 6000 }}
          >
            <div
              className="bg-white p-4 rounded shadow-lg"
              style={{ width: "450px" }}
            >
              <h5>Review Task</h5>
              <p>
                <strong>{reviewingTask.title}</strong> <br />
                {reviewingTask.description}
              </p>
              {reviewingTask.submissionFile && (
                <div className="mb-2">
                  <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => setSelectedTask(reviewingTask)}
                  >
                    Preview Submission
                  </button>
                </div>
              )}
              {reviewingTask.internNote && (
                <p>
                  <strong>Intern Note:</strong> {reviewingTask.internNote}
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const feedback = e.target.feedback.value;
                  const action = e.nativeEvent.submitter.value;
                  handleReview(reviewingTask.id, action, feedback);
                }}
              >
                <textarea
                  name="feedback"
                  className="form-control mb-3"
                  placeholder="Write feedback..."
                  rows="3"
                />
                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="submit"
                    value="revise"
                    className="btn btn-outline-warning rounded-pill"
                  >
                    Request Revision
                  </button>
                  <button
                    type="submit"
                    value="approve"
                    className="btn btn-success rounded-pill"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill"
                    onClick={() => setReviewingTask(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {selectedTask && (
  <div
    className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
    style={{ background: "rgba(0,0,0,0.7)", zIndex: 6000 }}
  >
    <div className="bg-white p-3 rounded shadow-lg position-relative" style={{ width: "600px" }}>
      <button
        onClick={() => setSelectedTask(null)}
        className="btn-close position-absolute top-0 end-0 m-3"
      />
      <h4 className="mb-3">Task History - {selectedTask.title}</h4>
      <ul className="list-group">
        <li className="list-group-item">
          <strong>Status:</strong> {selectedTask.status}
        </li>
        {selectedTask.feedback && (
          <li className="list-group-item">
            <strong>Supervisor Feedback:</strong> {selectedTask.feedback}
          </li>
        )}
        {selectedTask.internNote && (
          <li className="list-group-item">
            <strong>Intern Note:</strong> {selectedTask.internNote}
          </li>
        )}
        {selectedTask.submissionFile && (
          <li className="list-group-item">
            <strong>Submission:</strong> {selectedTask.submissionFile}
          </li>
        )}
      </ul>
    </div>
  </div>
)}

      </div>
    );
  };
  const AttendanceMonitoringPage = () => {
  const [assignedInterns, setAssignedInterns] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [filter, setFilter] = useState({
    from: "",
    to: "",
    internId: "all",
  });
  const [expandedRow, setExpandedRow] = useState(null);

  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  useEffect(() => {
    const loadInterns = async () => {
      const interns = await getAssignedInterns();
      setAssignedInterns(interns);
    };
    loadInterns();
  }, []);

 
  useEffect(() => {
    const supervisor = auth.currentUser;
    if (!supervisor) return;

    const q = query(
      collection(db, "attendance"),
      where("supervisorId", "==", supervisor.uid),
      orderBy("date", "desc")
    );

    const unsub = onSnapshot(q, (snap) => {
      setAttendance(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, []);

 
  const filteredAttendance = attendance.filter((a) => {
    const internMatch =
      filter.internId === "all" || a.internId === filter.internId;
    const dateMatch =
      (!filter.from || a.date >= filter.from) &&
      (!filter.to || a.date <= filter.to);
    return (
      internMatch &&
      dateMatch &&
      assignedInterns.some((i) => i.id === a.internId)
    );
  });

  const summary = {
    Present: filteredAttendance.filter((a) => a.status === "Present").length,
    Incomplete: filteredAttendance.filter((a) => a.status === "Incomplete")
      .length,
    Absent: filteredAttendance.filter((a) => a.status === "Absent").length,
  };

  const exportCSV = () => {
    const rows = [
      ["Intern", "Date", "Check-In", "Check-Out", "Status"],
      ...filteredAttendance.map((a) => [
        assignedInterns.find((i) => i.id === a.internId)?.name || "",
        a.date,
        a.checkIn || "-",
        a.checkOut || "-",
        a.status,
      ]),
    ];
    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((r) => r.join(",")).join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = "attendance.csv";
    link.click();
  };

  const isLate = (time) => {
    if (!time) return false;
    const [h, m] = time.split(":").map(Number);
    return h > 9 || (h === 9 && m > 0);
  };

  return (
     <div className="page-container">
      <h2>Attendance Monitoring</h2>

      <div className="row g-2 align-items-end mb-3 report-filters">
        <div className="col-md-3">
          <CalendarInput
            label="From"
            value={filter.from}
            onChange={(d) => setFilter({ ...filter, from: d })}
          />
        </div>
        <div className="col-md-3">
          <CalendarInput
            label="To"
            value={filter.to}
            onChange={(d) => setFilter({ ...filter, to: d })}
          />
        </div>
        <div className="col-md-3">
          <label className="form-label">Intern</label>
          <select
            className="form-select"
            value={filter.internId}
            onChange={(e) => setFilter({ ...filter, internId: e.target.value })}
          >
            <option value="all">All</option>
            {assignedInterns.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-3 d-flex gap-2 flex-wrap">
          <button
            className="btn btn-outline-secondary rounded-pill pcancel-button"
            onClick={() => setFilter({ from: "", to: "", internId: "all" })}
          >
            Reset
          </button>
          <button
            className="btn btn-success rounded-pill plogout-button"
            onClick={exportCSV}
          >
            <i className="bi bi-download"></i> Export CSV
          </button>
        </div>
      </div>

      <div className="card border-0" style={{ background: "rgba(25,135,84,0.08)" }}>
        <div className="card-body p-0">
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
                  const internName =
                    assignedInterns.find((i) => i.id === a.internId)?.name || "";

                  return (
                    <React.Fragment key={a.id}>
                      <tr>
                        <td data-label="Intern">{internName}</td>
                        <td data-label="Date">{a.date}</td>
                        <td
                          data-label="Check-In"
                          className="d-none d-md-table-cell"
                          style={{
                            color: isLate(a.checkIn) ? "red" : "inherit",
                            fontWeight: isLate(a.checkIn) ? "bold" : "normal",
                          }}
                        >
                          {a.checkIn || "-"}
                          {isLate(a.checkIn) && " (Late)"}
                        </td>
                        <td
                          data-label="Check-Out"
                          className="d-none d-md-table-cell"
                        >
                          {a.checkOut || "-"}
                        </td>
                        <td data-label="Status">
                          <span
                            className={`badge ${
                              a.status === "Present"
                                ? "badge-approved"
                                : a.status === "Incomplete"
                                ? "badge-revision"
                                : "badge-pending"
                            }`}
                          >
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
                            <div>
                              <strong>Check-In:</strong> {a.checkIn || "-"}
                              {isLate(a.checkIn) && " (Late)"}
                            </div>
                            <div>
                              <strong>Check-Out:</strong> {a.checkOut || "-"}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}

           
                <tr className="fw-bold">
                  <td colSpan="2">Summary</td>
                  <td colSpan="4">
                    Present: {summary.Present} | Incomplete: {summary.Incomplete} | Absent: {summary.Absent}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

const EvaluationsPage = () => {
  const [evaluations, setEvaluations] = useState([]);
  const [interns, setInterns] = useState([]);
  const supervisor = auth.currentUser;
  const [expandedRow, setExpandedRow] = useState(null); // 👈 NEW

  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  useEffect(() => {
    if (!supervisor) return;

    const q = query(
      collection(db, "users"),
      where("role", "==", "Intern"),
      where("supervisorId", "==", supervisor.uid),
      where("status", "==", "active")
    );

    const unsub = onSnapshot(q, (snap) => {
      setInterns(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [supervisor]);

 
  useEffect(() => {
    if (!supervisor) return;

    const q = query(
      collection(db, "evaluations"),
      where("evaluatorId", "==", supervisor.uid),
      orderBy("date", "desc")
    );

    const unsub = onSnapshot(q, (snap) => {
      setEvaluations(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [supervisor]);


  const addEvaluation = async (internId, score, feedback, metrics) => {
    if (!supervisor) return;

    await addDoc(collection(db, "evaluations"), {
      internId,
      evaluatorId: supervisor.uid,
      evaluatorName: supervisor.displayName || "Supervisor",
      date: serverTimestamp(),
      score,
      feedback,
      metrics,
    });
  };

  return (
    <div className="page-container">
      <h2 style={{ color: "black" }}>Evaluations</h2>

    <form className="row g-2 mb-4"
        onSubmit={(e) => {
          e.preventDefault();
          const internId = e.target.intern.value;
          const feedback = e.target.feedback.value;
          const metrics = {
            punctuality: parseInt(e.target.punctuality.value) || 0,
            taskcompletion: parseInt(e.target.taskcompletion.value) || 0,
            communication: parseInt(e.target.communication.value) || 0,
            teamwork: parseInt(e.target.teamwork.value) || 0,
          };
          const score = (
            (metrics.punctuality +
              metrics.taskcompletion +
              metrics.communication +
              metrics.teamwork) / 4
          ).toFixed(1);

          if (internId && feedback) {
            addEvaluation(internId, score, feedback, metrics);
            e.target.reset();
          }
        }}
      >
        <div className="col-md-3">
          <label className="form-label">Intern</label>
          <select name="intern" className="form-select" required>
            <option value="">Select Intern</option>
            {interns.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>

        {["Punctuality", "Task Completion", "Communication", "Teamwork"].map(
          (label, idx) => {
            const key = label.replace(" ", "").toLowerCase();
            return (
              <div className="col-md-2" key={idx}>
                <label className="form-label">{label}</label>
                <input
                  name={key}
                  type="number"
                  min="1"
                  max="5"
                  className="form-control"
                  required
                />
              </div>
            );
          }
        )}

        <div className="col-md-12">
          <label className="form-label">Feedback</label>
          <textarea
            name="feedback"
            placeholder="Enter detailed feedback..."
            className="form-control"
            required
          />
        </div>

        <div className="col-md-12 d-flex justify-content-end mt-3">
          <button className="btn btn-success px-4 rounded-pill">
            Submit Evaluation
          </button>
        </div>
      </form>

    <div className="card border-0 shadow-sm">
        <div className="card-body p-0 evaluations-table">
          <table className="table attendance-custom mb-0 align-middle">
            <thead>
              <tr>
                <th>Intern</th>
                <th>Date</th>
                <th>Score</th>
                <th className="d-none d-md-table-cell">Punctuality</th>
                <th className="d-none d-md-table-cell" title="Task Completion">Task</th>

                <th className="d-none d-md-table-cell">Comm.</th>
                <th className="d-none d-md-table-cell">Teamwork</th>
                <th className="d-none d-md-table-cell">Feedback</th>
             
                <th className="d-md-none"></th>
              </tr>
            </thead>
            <tbody>
              {evaluations.map((e) => {
                const intern = interns.find((i) => i.id === e.internId);
                return (
                  <React.Fragment key={e.id}>
            
                    <tr>
                      <td data-label="Intern">{intern?.name || "Unknown"}</td>
                      <td data-label="Date">
                        {e.date?.toDate
                          ? e.date.toDate().toLocaleDateString()
                          : new Date(e.date).toLocaleDateString()}
                      </td>
                      <td data-label="Score">
                        <span
                          className={`badge px-3 py-2 ${
                            e.score >= 4
                              ? "badge-approved"
                              : e.score >= 2
                              ? "badge-revision"
                              : "badge-pending"
                          }`}
                        >
                          {e.score}/5
                        </span>
                      </td>
                     
                      <td className="d-none d-md-table-cell">{e.metrics?.punctuality}</td>
                      <td className="d-none d-md-table-cell">{e.metrics?.taskcompletion}</td>
                      <td className="d-none d-md-table-cell">{e.metrics?.communication}</td>
                      <td className="d-none d-md-table-cell">{e.metrics?.teamwork}</td>
                      <td className="d-none d-md-table-cell">{e.feedback}</td>

                      <td className="d-md-none">
                        <button
                         style={{ color: "#198754", fontSize: "1.4rem" }}
                          className="btn btn-sm btn-link"
                          onClick={() => toggleRow(e.id)}
                        >
                          {expandedRow === e.id ? "▲" : "▼"}
                        </button>
                      </td>
                    </tr>

                  
                    {expandedRow === e.id && (
                      <tr className="d-md-none bg-light">
                        <td colSpan="5">
                          <div><strong>Punctuality:</strong> {e.metrics?.punctuality}</div>
                          <div><strong>Task Completion:</strong> {e.metrics?.taskcompletion}</div>
                          <div><strong>Communication:</strong> {e.metrics?.communication}</div>
                          <div><strong>Teamwork:</strong> {e.metrics?.teamwork}</div>
                          <div><strong>Feedback:</strong> {e.feedback}</div>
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
  );
};





const DocumentsPage = ({ setNotifications }) => {
  const [documents, setDocuments] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [assignedInterns, setAssignedInterns] = useState([]);
  const supervisor = auth.currentUser;
const [expandedRow, setExpandedRow] = useState(null);


  useEffect(() => {
    const loadInterns = async () => {
      const interns = await getAssignedInterns();
      setAssignedInterns(interns);
    };
    loadInterns();
  }, []);

  useEffect(() => {
    if (!supervisor) return;

    const q = query(collection(db, "documents"));
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setDocuments(docs);
    });

    return () => unsub();
  }, [supervisor]);


  const filteredDocs = useMemo(() => {
    return documents.filter(
      (d) =>
        assignedInterns.some((i) => i.id === d.internId) &&
        (filterStatus === "all" || d.status === filterStatus) &&
        d.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [documents, filterStatus, searchTerm, assignedInterns]);



const handleStatusChange = async (docId, newStatus, feedbackText) => {
  try {
    const docRef = doc(db, "documents", docId);
    const updatedDoc = documents.find((d) => d.id === docId);

    await updateDoc(docRef, {
      status: newStatus,
      feedback: feedbackText,
      history: arrayUnion({
        actor: "Supervisor",
        action: newStatus,
        message: feedbackText || "",
        date: new Date().toISOString(),
      }),
    });

    const notif = {
      title:
        newStatus === "Approved"
          ? "Document Approved"
          : newStatus === "Needs Revision"
          ? "Revision Requested"
          : "Document Rejected",
      message: updatedDoc
        ? `${updatedDoc.name} – ${newStatus}${feedbackText ? `: ${feedbackText}` : ""}`
        : `A document was ${newStatus}${feedbackText ? `: ${feedbackText}` : ""}`,
      receiverId: updatedDoc?.internId || null,
      sender: supervisor?.displayName || "Supervisor",
      status: newStatus,
      createdAt: serverTimestamp(),
    };

    await sendNotification({
      title: notif.title,
      message: notif.message,
      receiverId: updatedDoc?.internId,
      sender: supervisor?.displayName || "Supervisor",
    });

 
    setNotifications?.((prev) => [notif, ...prev]);
    setDocuments?.((prevDocs) =>
      prevDocs.map((d) =>
        d.id === docId
          ? {
              ...d,
              status: newStatus,
              feedback: feedbackText,
              history: [
                ...(d.history || []),
                {
                  actor: "Supervisor",
                  action: newStatus,
                  message: feedbackText || "",
                  date: new Date().toISOString(),
                },
              ],
            }
          : d
      )
    );

    setSelectedDoc(null);
    setFeedback("");
  } catch (error) {
    console.error("Error updating document status:", error);
  }
};



  return (
    <div className="page-container">
      <h2 className="mb-4" style={{ color: "#000" }}>
        Reports
      </h2>

  
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="search-box d-flex align-items-center">
          <div style={{ borderRight: "1px solid rgba(25,135,84,0.08)" }}>
            <select
              className="form-select border-0"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ width: "160px", color: "gray" }}
            >
              <option value="all">All</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Needs Revision">Needs Revision</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <input
            type="text"
            placeholder="Search..."
            className="form-control border-0 text-muted"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="btn btn-success px-3">
            <i className="bi bi-search"></i>
          </button>
        </div>
      </div>


      <div
        className="card border-0"
        style={{ background: "rgba(25,135,84,0.08)" }}
      >
        <div
          className="card-header border-0"
          style={{ background: "rgba(25,135,84,0.08)", color: "#000" }}
        >
          Submitted Documents
        </div>
    <div className="card border-0">
  <div className="table-responsive-sm">
    <table className="table attendance-custom mb-0 table-hover align-middle">
      <thead>
        <tr>
          <th>Intern</th>
          <th className="d-none d-md-table-cell">Name</th>
          <th className="d-none d-md-table-cell">Type</th>
          <th className="d-none d-md-table-cell">Date</th>
          <th>Status</th>
          <th className="d-none d-md-table-cell">Action</th>
     
          <th className="d-md-none"></th>
        </tr>
      </thead>
      <tbody>
        {filteredDocs.length === 0 ? (
          <tr>
            <td colSpan={7} className="text-center text-muted">
              No documents found
            </td>
          </tr>
        ) : (
          filteredDocs.map((d) => (
            <React.Fragment key={d.id}>
          
              <tr>
                <td data-label="Intern">{d.intern}</td>
                <td data-label="Name" className="d-none d-md-table-cell">
                  {d.name}
                </td>
                <td data-label="Type" className="d-none d-md-table-cell">
                  {d.type}
                </td>
                <td data-label="Date" className="d-none d-md-table-cell">
                  {d.date}
                </td>
                <td data-label="Status">
                  <span
                    className={`badge ${
                      d.status === "Approved"
                        ? "badge-approved"
                        : d.status === "Needs Revision"
                        ? "badge-revision"
                        : "badge-pending"
                    }`}
                  >
                    {d.status}
                  </span>
                </td>
                <td
                  data-label="Action"
                  className="d-none d-md-table-cell"
                >
                  <button
                    className="btn btn-success btn-sm rounded-pill"
                    onClick={() => setSelectedDoc(d)}
                  >
                    Review
                  </button>
                </td>
            
                <td className="d-md-none">
                  <button
                    className="btn btn-sm btn-link"
                    onClick={() =>
                      setExpandedRow(expandedRow === d.id ? null : d.id)
                    }
                  >
                    {expandedRow === d.id ? "▲" : "▼"}
                  </button>
                </td>
              </tr>

           
              {expandedRow === d.id && (
                <tr className="d-md-none bg-light">
                  <td colSpan="7">
                    <div><strong>Name:</strong> {d.name}</div>
                    <div><strong>Type:</strong> {d.type}</div>
                    <div><strong>Date:</strong> {d.date}</div>
                    <div><strong>Status:</strong> {d.status}</div>
                    <div className="mt-2">
                      <button
                        className="btn btn-success btn-sm rounded-pill"
                        onClick={() => setSelectedDoc(d)}
                      >
                        Review
                      </button>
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


      {selectedDoc && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: "rgba(0,0,0,0.5)", zIndex: 6000 }}
        >
          <div
            className="bg-white p-4 rounded shadow-lg"
            style={{ width: "500px" }}
          >
            <h5 className="mb-3">{selectedDoc.name}</h5>
            <iframe
              src={selectedDoc.fileUrl}
              title="Document Preview"
              className="w-100 mb-3"
              style={{ height: "300px", border: "none" }}
            ></iframe>

<div className="mb-3">
  <label className="form-label fw-bold">History</label>
  {selectedDoc.history && selectedDoc.history.length > 0 ? (
    <ul className="list-group small">
  {[...selectedDoc.history]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map((h, idx) => (
      <li key={idx} className="list-group-item d-flex flex-column align-items-start">
        <div>
          <strong>{h.actor}</strong> –{" "}
          <span className="text-success">{h.action}</span>
        </div>
        {h.message && <div className="text-muted">{h.message}</div>}

        {h.fileUrl && (
          <a
            href={h.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary"
          >
            View File
          </a>
        )}

        <small className="text-secondary">
          {new Date(h.date).toLocaleString()}
        </small>
      </li>
    ))}
</ul>

  ) : (
    <p className="text-muted">No history available</p>
  )}
</div>


{selectedDoc.status !== "Approved" && (
  <textarea
    className="form-control mb-3"
    placeholder="Enter feedback (optional)"
    value={feedback}
    onChange={(e) => setFeedback(e.target.value)}
  />
)}



          <div className="d-flex justify-content-end gap-2">
  {selectedDoc.status !== "Approved" ? (
    <>
      <button
        className="btn btn-outline-warning rounded-pill"
        onClick={() =>
          handleStatusChange(selectedDoc.id, "Needs Revision", feedback)
        }
      >
        Needs Revision
      </button>
      <button
        className="btn btn-success px-4 rounded-pill plogout-button"
        onClick={() =>
          handleStatusChange(selectedDoc.id, "Approved", feedback)
        }
      >
        Approve
      </button>
      <button
        className="btn btn-outline-danger rounded-pill pcancel-button"
        onClick={() =>
          handleStatusChange(selectedDoc.id, "Rejected", feedback)
        }
      >
        Reject
      </button>
      <button
        className="btn btn-outline-secondary px-4 rounded-pill pcancel-button"
        onClick={() => setSelectedDoc(null)}
      >
        Close
      </button>
    </>
  ) : (
    <button
      className="btn btn-outline-secondary px-4 rounded-pill pcancel-button"
      onClick={() => setSelectedDoc(null)}
    >
      Close
    </button>
  )}
</div>

          </div>
        </div>
      )}
    </div>
  );
};


  
  const NotificationsPage = ({
    currentUser,
    markAsReadSupervisor,
    setSelectedNotif,
    notifTab,
    setNotifTab,
    notifications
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

    const isToday = (dateStr) => {
      const d = new Date(dateStr);
      const now = new Date();
      return d.toDateString() === now.toDateString();
    };

    
  const inbox = getInbox(notifications, currentUser) || [];
const sent = getSent(notifications, currentUser) || [];
const todays = getTodays(inbox) || [];


    const openNotif = (n) => {
     if (n.senderId === currentUser.uid) {
        setEditingNotif(n);
        setShowModal(true);
      } else {
        markAsReadSupervisor(n.id, "Supervisor"); 
        setSelectedNotif(n);
      }
    };
    
const handleSend = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);

  const title = fd.get("title");
  const message = fd.get("message");
  const audience = editingNotif ? editingNotif.audience : fd.get("audience");

  if (editingNotif) {
    // update
    await setDoc(doc(db, "notifications", editingNotif.id), {
      ...editingNotif,
      title,
      message,
      audience,
      senderId: currentUser.uid,
      senderRole: currentUser.role,

      createdAt: editingNotif.createdAt || serverTimestamp(),
      readBy: editingNotif.readBy || [],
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

  setEditingNotif(null);
  setShowModal(false);
};




  const confirmDelete = async () => {
  await deleteDoc(doc(db, "notifications", deleteTarget.id));
  setDeleteTarget(null);
};

    return (
      <div className="page-container">
        <h2>Notifications</h2>

        <button
          className="btn btn-success px-4 rounded-pill"
          onClick={() => {
            setEditingNotif(null);
            setShowModal(true);
          }}
        >
          <i className="bi bi-megaphone"></i> Send Notification
        </button>


       <div className="d-flex border-bottom mb-3" style={{ gap: "24px" }}>
  <div
    onClick={() => setNotifTab("inbox")}
    className={`notif-tab ${notifTab === "inbox" ? "active" : ""}`}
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
  >
    <span>Sent</span>

  </div>
</div>


 
        <div className={`notif-list ${fade}`}>
          {(notifTab === "today"
            ? todays
            : notifTab === "sent"
              ? sent
              : inbox
          ).map((n) => (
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
                      <div className="notif-title fw-bold">{n.title}</div>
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
                    <div className="notif-title fw-bold">{n.title}</div>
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
                <i className="bi bi-megaphone"></i>{" "}
                {editingNotif ? "Edit Sent Notification" : "Send Notification"}
              </h4>

              <form onSubmit={handleSend}>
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
                {!editingNotif && (
                  <div className="mb-3">
                    <label className="form-label">Audience</label>
                    <select name="audience" className="form-select">
                      <option value="Intern">Intern</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                )}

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
                  >
                    <i className="bi bi-send"></i>{" "}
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
  
  const renderPage = () => {
    if (activePage === "dashboard")
      return (
        <DashboardPage
          interns={interns}
          tasks={tasks}
          attendance={attendance}
          evaluations={evaluations}
          notifications={notifications}
          setActivePage={setActivePage}
        />
      );

    if (activePage === "interns")
      return <InternManagementPage setActivePage={setActivePage} />;
    if (activePage === "tasks") return <TaskMonitoringPage
     setNotifications={setNotifications}
    />;
    if (activePage === "attendance") return <AttendanceMonitoringPage />;
    if (activePage === "evaluations") return <EvaluationsPage />;
    if (activePage === "documents") return <DocumentsPage    setNotifications={setNotifications} />;
    if (activePage === "notifications")
      return (
        <NotificationsPage
          notifications={notifications}
          setNotifications={setNotifications}
          markAsReadSupervisor={markAsReadSupervisor} 
          currentUser={currentUser} 
          notifTab={notifTab}
          setNotifTab={setNotifTab}
          setSelectedNotif={setSelectedNotif}
        />
      );

    return null;
  };
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [showProfileShowModal, setShowProfileShowModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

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
        <SupervisorSidebar
          activePage={activePage}
          setActivePage={setActivePage}
          collapsed={collapsed}
          setShowLogoutModal={setShowLogoutModal}
          currentUser={currentUser} 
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
               onClick={async () => {
  try {
    window.location.href = "/login";
  } catch (error) {
    console.error("Logout failed:", error);
  }
}}

              >
                Log out
              </button>
              <button
                className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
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
          onClose={() => setSelectedNotif(null)}
        />
      )}
    </div>
  );
}
