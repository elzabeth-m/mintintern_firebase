import React, { useState, useEffect} from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import SettingsModal from "./SettingsModal.js";
import Navbar from "./Navbar.js"; 
import InternSidebar from "./InternSidebar.js"; 
import "./styles.css";
import ProfileShowModal from "./ProfileShowModal.js";
import ProfileEditModal from "./ProfileEditModal.js";
import logo from "../assets/Ministry_of_Innovation_and_Technology_(Ethiopia).png";

import { auth, db ,storage} from "../firebase.js";
import {
  setDoc,
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  orderBy,
  getDocs,
  updateDoc,
  doc,
  arrayUnion,
  serverTimestamp,
  getDoc,

} from "firebase/firestore";
import { signOut,onAuthStateChanged } from "firebase/auth";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import {
  loadCurrentUser,
  loadAll,
  loadWhere,
  loadDoc,     
} from "../utils/storage.js";
import { subscribeNotifications, getInbox, unreadCount,markAsRead,getTodays } from "../utils/notifications.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate} from "../utils/dateUtils.js";
import task from "../assets//ttask.png";
import attend from "../assets//tattt.png";
import NotificationModal from "./NotificationModal.js";
import browse from "../assets/browse.png";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import AlertMessage from "./AlertMessage.js";
import AvatarLetter from "./AvatarLetter.js";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const WHITE = "#ffffff";
const GREEN = "#198754";
const BLACK = "#000000";

const COLORS = ["#90EE90", "#198754", "#000"];

const uid = () => Math.random().toString(36).slice(2, 9);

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


export default function InternDashboard() {
  const [activePage, setActivePage] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });
const [tasks, setTasks] = useState([]);
const [currentUser, setCurrentUser] = useState(null);

useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
    if (authUser) {
      try {
     
        const snap = await getDoc(doc(db, "users", authUser.uid));
        if (snap.exists()) {
          setCurrentUser({
            uid: authUser.uid,    
            id: snap.id,         
            email: authUser.email,
            ...snap.data(),     
          });
        } else {
         
          setCurrentUser({
            uid: authUser.uid,
            email: authUser.email,
            role: "Intern",
          });
        }
      } catch (err) {
        console.error("Failed to fetch user profile:", err);
      }
    } else {
      setCurrentUser(null);
    }
  });

  return () => unsubscribe();
}, []);

useEffect(() => {
  if (!auth.currentUser?.uid) return;

  const q = query(
    collection(db, "tasks"),
    where("internId", "==", auth.currentUser.uid)
  );

  const unsubscribe = onSnapshot(q, (snap) => {
    setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });

  return () => unsubscribe();
}, [auth.currentUser?.uid]);


  const [alertData, setAlertData] = useState({ type: "", message: "" });
const [attendance, setAttendance] = useState([]);

useEffect(() => {
  if (!auth.currentUser) return;

  const q = query(
    collection(db, "attendance"),
    where("internId", "==", auth.currentUser.uid)
  );

  const unsubscribe = onSnapshot(q, (snap) => {
    setAttendance(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });

  return () => unsubscribe();
}, []);
  



useEffect(() => {
  if (!auth.currentUser) return;

  const q = query(
    collection(db, "evaluations"),
    where("internId", "==", auth.currentUser.uid)
  );

  const unsubscribe = onSnapshot(q, (snap) => {
    setEvaluations(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });

  return () => unsubscribe();
}, []);

 const [documents, setDocuments] = useState([]);

useEffect(() => {
  if (!auth.currentUser) return;

  const q = query(
    collection(db, "documents"),
    where("internId", "==", auth.currentUser.uid)
  );

  const unsubscribe = onSnapshot(q, (snap) => {
    setDocuments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });

  return () => unsubscribe();
}, []);

const [notifications, setNotifications] = useState([]);

useEffect(() => {
  const q = query(collection(db, "notifications"), orderBy("createdAt", "desc"));

  const unsubscribe = onSnapshot(q, (snapshot) => {
    setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  });

  return () => unsubscribe();
}, []);

useEffect(() => {
  if (!auth.currentUser) return;

  loadDoc("users", auth.currentUser.uid).then(setCurrentUser);
}, []);



const markAsReadIntern = async (id) => {
  const userId = currentUser?.uid; 

  if (!userId) return;

  try {
    await markAsRead(id, userId);
   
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

const addAttendanceLog = async (type) => {
   const today = formatDate(new Date());

  const time = new Date().toLocaleTimeString();

  const uid = currentUser?.id || currentUser?.uid || auth.currentUser?.uid;
  if (!uid) {
    setAlertData({ type: "error", message: "User ID not loaded yet." });
    return;
  }


  const start = new Date(currentUser.startDate);
  const end = new Date(currentUser.endDate);
  const now = new Date();

  if (now < start || now > end) {
    setAlertData({
      type: "error",
      message: "You cannot mark attendance outside your internship period.",
    });
    return;
  }

  const recordId = `${uid}_${today}`;
  const attRef = doc(db, "attendance", recordId);
  const existing = await getDoc(attRef);

  if (existing.exists()) {
    const data = existing.data();

  
    if (data.status && !data.checkIn && !data.checkOut) {
      setAlertData({
        type: "warning",
        message: "Admin has already recorded your attendance for today.",
      });
      return;
    }

    if (data.status === "Present") {
      setAlertData({
        type: "warning",
        message: "Attendance already marked Present for today.",
      });
      return;
    }

    await updateDoc(attRef, {
      checkIn: data.checkIn || (type === "in" ? time : null),
      checkOut: type === "out" ? time : data.checkOut,
      status:
        type === "in"
          ? data.checkOut
            ? "Present"
            : "Incomplete"
          : data.checkIn
          ? "Present"
          : "Incomplete",
    });
    return;
  }


  await setDoc(attRef, {
    internId: uid,
    supervisorId: currentUser.supervisorId || null,
    date: today,
    checkIn: type === "in" ? time : null,
    checkOut: type === "out" ? time : null,
    status: type === "in" ? "Incomplete" : "Incomplete",
  });

  setAlertData({
    type: "success",
    message: `Successfully checked ${type === "in" ? "in" : "out"}!`,
  });
};


  


const DashboardPage = ({ setActivePage }) => {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [users, setUsers] = useState([]);
 const [notifications, setNotifications] = useState([]);
  const [showProfile, setShowProfile] = useState(false);
    const [showEditProfile, setShowEditProfile] = useState(false);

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
  const inbox = getInbox(notifications, currentUser);

useEffect(() => {
  let unsub = null;

  async function fetchData() {
    const current = await loadCurrentUser();
    if (!current) return;
    setUser(current);

    const [taskList, attList, evalList, allUsers] = await Promise.all([
      loadWhere("tasks", "internId", current.id),
      loadWhere("attendance", "internId", current.id),
      loadWhere("evaluations", "internId", current.id),
      loadAll("users"),
    ]);
    setTasks(taskList);
    setAttendance(attList);
    setEvaluations(evalList);
    setUsers(allUsers);

    unsub = subscribeNotifications((data) => setNotifications(data), current);
  }

  fetchData();

  return () => unsub && unsub();
}, []);





  if (!user) return <p>Loading dashboard...</p>;

  const taskData = [
    { name: "Completed", value: tasks.filter((t) => t.status === "Done").length },
    { name: "Pending", value: tasks.filter((t) => t.status !== "Done").length },
  ];

 const presentDays = attendance.filter(a => a.status === "Present").length;
const absentDays  = attendance.filter(a => a.status === "Absent").length;

const attendanceData = [
  { name: "Present", value: presentDays },
  { name: "Absent",  value: absentDays },
];


  const evaluationData = evaluations.map((e) => ({
    date: formatDate(e.date),
    score: e.score,
  }));

 
  const supervisor = user?.supervisorId
    ? users.find((u) => u.id === user.supervisorId)
    : null;

  return (
    <div className="page-container">
      <h2>Welcome, Intern!</h2>
      <div className="dashboard-grid">
    
        <div className="welcome-card text-center p-3">
          <div className="profile-content">
            <AvatarLetter
              name={user?.name || "User"}
              role={user?.role || "Intern"}
              size={80}
            />
            <h4 className="fw-bold">{user?.name}</h4>
            <p className="text-muted mb-1">{user?.role}</p>
            <p className="mb-1">{user?.university}</p>
            <p className="mb-1">
              Supervisor: {supervisor ? supervisor.name : "Not Assigned"}
            </p>
          </div>

          <button
            className="btn btn-success px-4 rounded-pill logout-button"
             onClick={() => setShowProfile(true)}
          >
            <i className="bi bi-pencil-square me-1"></i> Edit Profile
          </button>
        </div>

        <div className="right-column">
        
          <div className="small-cards-row">
            <div
              className="small-card"
              onClick={() => setActivePage("tasks")}
              style={{ cursor: "pointer" }}
            >
              <h2>{tasks.length}</h2>
              <p className="text-muted">Tasks</p>
              <img src={task} alt="Tasks" />
            </div>

            <div
              className="small-card"
              onClick={() => setActivePage("attendance")}
              style={{ cursor: "pointer" }}
            >
              <h2>{attendance.length}</h2>
              <p className="text-muted">Attendance</p>
              <img src={attend} alt="Attendance" />
            </div>
            <div
  className="small-card"
  onClick={() => setActivePage("notifications")}
  style={{ cursor: "pointer" }}
>
  <h2> {unreadCount(inbox, currentUser?.uid)}</h2>
  <p className="text-muted">Notifications</p>
  <i
    className="bi bi-bell"
    style={{
      fontSize: "2.5rem",
      color: "#198754",
      fontWeight: "bold",
    }}
  ></i>
</div>

          </div>

          <div className="large-cards-row">
          
            <div className="large-card">
              <h2>Attendance</h2>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={attendanceData}
                  barSize={25}
                  margin={{ top: 45, right: 20, left: 0, bottom: 0 }}
                >
                  <CartesianGrid stroke="#e0e0e0" vertical={false} />
                  <XAxis dataKey="name" stroke={BLACK} tickLine={false} axisLine={false} />
                  <YAxis stroke={BLACK} tickLine={false} axisLine={false} allowDecimals={false} />
                   <Tooltip
                                  contentStyle={{
                                    background: "rgba(25,135,84,0.1)",
                                    border: "1px solid #198754",
                                    borderRadius: "6px",
                                  }}
                                cursor={{ fill: "rgba(25,135,84,0.1)" }}
                                />
                  <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                    {attendanceData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.name === "Present" ? "#198754" : "#dc3545"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

      
<div className="large-card">
  <h2>Tasks</h2>
  <ResponsiveContainer width="100%" height={220}>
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
        {taskData.map((entry, index) => (
          <Cell key={index} fill={COLORS[index % COLORS.length]} />
        ))}
      </Pie>

      {/* Center Label */}
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        style={{ fontSize: "22px", fontWeight: "bold", fill: BLACK }}
      >
        {tasks.length}
      </text>
      <text
        x="50%"
        y="65%"
        textAnchor="middle"
        dominantBaseline="middle"
        style={{ fontSize: "12px", fill: BLACK }}
      >
        Total Tasks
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
    {taskData.map((entry, index) => (
      <div className="d-flex align-items-center gap-2" key={index}>
        <span
          style={{
            width: 14,
            height: 14,
            background: COLORS[index % COLORS.length], 
            display: "inline-block",
          }}
        ></span>
        <span style={{ color: BLACK }}>{entry.name}</span>
      </div>
    ))}
  </div>
</div>

          </div>
        </div>
</div>

        <div className="evaluation-card">
          <div className="eval">
            <h2>Evaluation Scores</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={evaluationData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#e0e0e0" vertical={false} />
                <XAxis dataKey="date" stroke={BLACK} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} stroke={BLACK} tickLine={false} axisLine={false} />
              
              <Tooltip
  formatter={(val) => [`${val} / 5`, "Score"]}
  contentStyle={{
    background: "rgba(25,135,84,0.1)",
    border: "1px solid #198754",
    borderRadius: "6px",
  }}
  cursor={{ fill: "rgba(25,135,84,0.1)" }}
/>

                <Bar dataKey="score" radius={[6, 6, 0, 0]} barSize={40}>
                  {evaluationData.map((entry, index) => {
                    let fillColor = "#dc3545"; 
                    if (entry.score >= 4) fillColor = "#198754"; 
                    else if (entry.score >= 2) fillColor = "#ffc107"; 
                    return <Cell key={`cell-${index}`} fill={fillColor} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
       
        </div>
      </div>
      {/* Profile View Modal */}
      {showProfile && (
        <ProfileShowModal
          onClose={() => setShowProfile(false)}
          onEdit={() => {
            setShowProfile(false);  
            setShowEditProfile(true); 
          }}
        />
      )}

    
      {showEditProfile && (
        <ProfileEditModal
          onClose={() => setShowEditProfile(false)}
        />
      )}
    </div>
  );
};

const TasksPage = ({ internId }) => {
  const [tasks, setTasks] = useState([]);
  const [submittingTask, setSubmittingTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    if (!internId) return;
    const q = query(collection(db, "tasks"), where("internId", "==", internId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedTasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setTasks(fetchedTasks);
    });
    return () => unsubscribe();
  }, [internId]);


  const handleSubmitTask = async (taskId, file, feedback = "") => {
    if (!file) return;

    try {
     
      const fileUrl = URL.createObjectURL(file);

    
      const taskRef = doc(db, "tasks", taskId);
      await updateDoc(taskRef, {
        status: "Submitted",
        submissionFile: file.name,
        submissionFileUrl: fileUrl, 
        internNote: feedback,
      });

      const taskSnap = await getDoc(taskRef);
      const task = taskSnap.data();

      await addDoc(collection(db, "notifications"), {
        title: "Task Submitted",
        message: `Intern submitted: ${task.title}`,
        createdAt: new Date(),
        readBy: [],
        sender: "Intern",
        receiverId: task.supervisorId,
        audience: "Supervisor",
      });

      setSubmittingTask(null);
    } catch (err) {
      console.error("Error submitting task:", err);
    }
  };

  return (
    <div className="page-container">
     <h2>
  Tasks <span className="count">{tasks.filter((t) => t.status !== "Done").length}</span>
</h2>


      <div className="mb-3" style={{ color: "gray" }}>
        {tasks.filter((t) => t.status === "Done").length} / {tasks.length} Completed
        <div
          className="progress"
          style={{
            borderRadius: "20px",
            height: "5px",
            background: "rgba(25,135,84,0.08)",
          }}
        >
          <div
            className="progress-bar bg-success"
            role="progressbar"
            style={{
              width: `${
                (tasks.filter((t) => t.status === "Done").length / tasks.length) * 100
              }%`,
              borderRadius: "20px",
            }}
          ></div>
        </div>
      </div>

    
      <div className="list-group">
        {tasks.map((t) => (
          <div className="notif-border" key={t.id}>
            <div className="list-group-items d-flex justify-content-between align-items-center">
              <div onClick={() => setSelectedTask(t)} style={{ cursor: "pointer" }}>
                <strong>{t.title.length > 12 ? t.title.slice(0, 12) + "…" : t.title}</strong>
                <span className="text-muted"> (Due {t.deadline})</span>
                <div className="small">
                  {t.description.length > 12
                    ? t.description.slice(0, 12) + "…"
                    : t.description}
                </div>
                <span
                  className={`badge ms-1 ${
                    t.status === "Done"
                      ? "badge-approved"
                      : t.status === "Submitted"
                      ? "badge-pending"
                      : "badge-pending"
                  }`}
                >
                  {t.status}
                </span>
                {t.feedback && (
                  <div className="mt-1 text-muted small">
                    <i className="bi bi-chat-left-quote"></i> {t.feedback}
                  </div>
                )}
              </div>

           
              {t.status !== "Submitted" && t.status !== "Done" && (
                <button
                  className="btn btn-success btn-sm rounded-pill"
                  onClick={() => setSubmittingTask(t.id)}
                >
                  Submit
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {submittingTask && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: "rgba(0,0,0,0.5)", zIndex: 5000 }}
        >
          <div className="bg-white p-4 rounded shadow-lg" style={{ width: "400px" }}>
            <h5>Submit Task</h5>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmitTask(
                  submittingTask,
                  e.target.file.files[0],
                  e.target.note.value
                );
              }}
            >
              <input type="file" name="file" className="form-control mb-3" required />
              <textarea
                name="note"
                className="form-control mb-3"
                placeholder="Add note (optional)"
                rows="2"
              />
              <button
                type="submit"
                className="btn btn-success px-4 rounded-pill logout-button"
              >
                Submit
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                onClick={() => setSubmittingTask(null)}
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedTask && !selectedTask.preview && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: "rgba(0,0,0,0.5)", zIndex: 5000 }}
        >
          <div className="bg-white p-4 rounded shadow-lg" style={{ width: "500px" }}>
            <h4 className="mb-3">Task Details</h4>
            <p>
              <strong>Title:</strong> {selectedTask.title}
            </p>
            <p>
              <strong>Description:</strong> {selectedTask.description}
            </p>
            <p>
              <strong>Deadline:</strong> {selectedTask.deadline}
            </p>
            <p>
              <strong>Status:</strong> {selectedTask.status}
            </p>
            {selectedTask.file && (
              <p>
                <strong>Attached by Supervisor:</strong>{" "}
                <a href={selectedTask.fileUrl} target="_blank" rel="noreferrer">
                  {selectedTask.file}
                </a>
              </p>
            )}
            {selectedTask.feedback && (
              <p>
                <strong>Feedback:</strong> {selectedTask.feedback}
              </p>
            )}
            {selectedTask.submissionFile && (
              <p className="d-flex align-items-center justify-content-between">
                <strong>Submitted File</strong>
                <button
                  className="btn btn-success px-4 rounded-pill"
                  onClick={() => setSelectedTask({ ...selectedTask, preview: true })}
                >
                  Open
                </button>
              </p>
            )}
            <div className="d-flex justify-content-end mt-3">
              <button
                className="btn btn-outline-secondary px-4 rounded-pill"
                onClick={() => setSelectedTask(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedTask?.preview && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: "rgba(0,0,0,0.7)", zIndex: 6000 }}
        >
          <div
            className="bg-white p-3 rounded shadow-lg position-relative"
            style={{ width: "80%", height: "90%" }}
          >
            <button
              onClick={() => setSelectedTask({ ...selectedTask, preview: false })}
              className="btn-close position-absolute top-0 end-0 m-3"
            />
            <h4 className="mb-3">{selectedTask.title}</h4>
            <iframe
              src={selectedTask.submissionFileUrl}
              title="Task File Preview"
              className="w-100"
              style={{ height: "80vh", border: "none" }}
            ></iframe>
          </div>
        </div>
      )}
    </div>
  );
};



  
const AttendancePage = ({ attendance, addAttendanceLog, currentUser }) => {
  const [alertData, setAlertData] = useState({ type: "", message: "" });
  const [expandedRow, setExpandedRow] = useState(null);
  const today = formatDate(new Date());


  const myAttendance = attendance;
  const todayRecord = myAttendance.find((a) => a.date === today);

  const handleCheckIn = () => addAttendanceLog("in");
  const handleCheckOut = () => addAttendanceLog("out");

  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const isWithinInternship = () => {
    if (!currentUser?.startDate || !currentUser?.endDate) return false;
    const now = new Date();
    const start = new Date(currentUser.startDate);
    const end = new Date(currentUser.endDate);
    return now >= start && now <= end;
  };

  return (
    <div className="page-container">
      <h2>Attendance</h2>

      {currentUser?.role === "Intern" && (
        <p className="doc-description">
          Internship Period: {currentUser.startDate || "Not set"} →{" "}
          {currentUser.endDate || "Not set"}
        </p>
      )}

      {!isWithinInternship() && (
        <p className="text-danger">
          Your internship period is over. You can no longer mark attendance.
        </p>
      )}

      <AlertMessage
        type={alertData.type}
        message={alertData.message}
        onClose={() => setAlertData({ type: "", message: "" })}
      />

      <div className="row">
    
        <div className="col-md-8">
        
          <div className="d-flex gap-3 mb-3">
            <button
              className={`btn px-4 rounded-pill alogout-button ${
                todayRecord?.checkIn ? "clicked" : ""
              }`}
              onClick={handleCheckIn}
              disabled={!isWithinInternship() || todayRecord?.checkIn}
            >
              Check In
            </button>

            <button
              className={`btn px-4 rounded-pill acancel-button ${
                todayRecord?.checkOut ? "clicked" : ""
              }`}
              onClick={handleCheckOut}
              disabled={!isWithinInternship() || todayRecord?.checkOut}
            >
              Check Out
            </button>
          </div>

          <div className="card border-0">
            <div className="table-responsive-sm">
              <table className="table attendance-custom mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th className="d-none d-md-table-cell">Check-In</th>
                    <th className="d-none d-md-table-cell">Check-Out</th>
                    <th>Status</th>
                  
                    <th className="d-md-none"></th>
                  </tr>
                </thead>
                <tbody>
                  {myAttendance.map((a) => {
                    const status =
                      a.status ||
                      (a.checkIn && a.checkOut
                        ? "Present"
                        : a.checkIn
                        ? "Incomplete"
                        : "Absent");

                    return (
                      <React.Fragment key={a.date}>
                     
                        <tr>
                          <td data-label="Date">{a.date}</td>
                          <td
                            data-label="Check-In"
                            className="d-none d-md-table-cell"
                          >
                            {a.checkIn || "—"}
                          </td>
                          <td
                            data-label="Check-Out"
                            className="d-none d-md-table-cell"
                          >
                            {a.checkOut || "—"}
                          </td>
                          <td data-label="Status">
                            <span
                              className={`badge ${
                                status === "Present"
                                  ? "badge-approved"
                                  : status === "Incomplete"
                                  ? "badge-revision"
                                  : "badge-pending"
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className="d-md-none">
                            <button
                             style={{ color: "#198754", fontSize: "1.4rem" }}
                              className="btn btn-sm btn-link"
                              onClick={() => toggleRow(a.date)}
                            >
                              {expandedRow === a.date ? "▲" : "▼"}
                            </button>
                          </td>
                        </tr>

                        {expandedRow === a.date && (
                          <tr className="d-md-none bg-light">
                            <td colSpan="5">
                              <div>
                                <strong>Check-In:</strong> {a.checkIn || "—"}
                              </div>
                              <div>
                                <strong>Check-Out:</strong> {a.checkOut || "—"}
                              </div>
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

        <div className="col-md-4 attendance-calendar">
          <div className="calendar-icon">
            <i className="bi bi-calendar"></i>
            <div className="calendar-date">{new Date().getDate()}</div>
          </div>

          <Calendar
            value={new Date()}
            tileClassName={({ date }) => {
              const formatted = formatDate(date);
              const record = myAttendance.find((a) => a.date === formatted);

              if (record) {
                if (record.status === "Present") return "present-day";
                if (record.status === "Incomplete") return "incomplete-day";
                if (record.status === "Absent") return "absent-day";

                if (record.checkIn && record.checkOut) return "present-day";
                if (record.checkIn && !record.checkOut) return "incomplete-day";
                return "absent-day";
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};

  


    const EvaluationsPage = () => {
  const [evaluations, setEvaluations] = useState([]);
  const [selectedEval, setSelectedEval] = useState(null);
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;

    const fetchEvaluations = async () => {
      try {
        const q = query(
          collection(db, "evaluations"),
          where("internId", "==", currentUser.uid)
        );
        const snap = await getDocs(q);
        setEvaluations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error("Error loading evaluations:", err);
      }
    };

    fetchEvaluations();
  }, [currentUser]);
    const exportPDF = () => {
      const doc = new jsPDF();

      
      doc.setFont("helvetica", "normal");

      
      doc.addImage(logo, "PNG", 14, 10, 25, 20);

      
      doc.setFontSize(14);
      const pageWidth = doc.internal.pageSize.getWidth();
      doc.text("My Evaluation Report", pageWidth / 2, 25, { align: "center" });

      
      const rows = evaluations.map((e) => [
        formatDate(e.date),
        e.evaluator || "Supervisor",
        e.score,
        e.metrics?.punctuality,
        e.metrics?.taskCompletion,
        e.metrics?.communication,
        e.metrics?.teamwork,
        e.feedback || "", 
      ]);

      autoTable(doc, {
        head: [
          [
            "Date",
            "Evaluator",
            "Score",
            "Punctuality",
            "Task",
            "Communication",
            "Teamwork",
            "Feedback",
          ],
        ],
        body: rows,
        startY: 40,
        
        tableWidth: "auto",
        margin: { left: 10, right: 10 },
        headStyles: {
          fillColor: [25, 135, 84],
          textColor: [255, 255, 255],
          halign: "center",
          font: "helvetica",
          fontSize: 9,
        },
        styles: {
          font: "helvetica",
          fontSize: 9,
          cellPadding: 3,
          overflow: "linebreak", 
          valign: "middle",
        },
        columnStyles: {
          0: { cellWidth: 22, halign: "center" }, 
          1: { cellWidth: 25 }, 
          2: { cellWidth: 15, halign: "center" }, 
          3: { cellWidth: 23, halign: "center" }, 
          4: { cellWidth: 20, halign: "center" }, 
          5: { cellWidth: 30 }, 
          6: { cellWidth: 22 }, 
          7: { cellWidth: "wrap" }, 
        },
        didDrawCell: (data) => {
          
          if (data.column.index === 7 && data.cell.raw) {
            data.cell.styles.minCellHeight = 10;
          }
        },
      });

      
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(9);
        doc.text(
          `Page ${i} of ${pageCount}`,
          pageWidth - 30,
          doc.internal.pageSize.getHeight() - 10,
        );
      }

      doc.save("my_evaluations.pdf");
    };

    return (
      <div className="page-container">
        <h2>My Evaluations</h2>

       <div className="elist-group">
  {evaluations.map((e) => (
    <div className="enotif-border" key={e.id}>
      <div
        className="elist-group-items mb-3"
        onClick={() => setSelectedEval(e)}
        style={{ cursor: "pointer" }}
      >
        <div>
          <span
            className={`badge px-3 py-2 ${
              e.score >= 4
                ? "badge-approved"
                : e.score >= 2
                ? "badge-revision"
                : "badge-pending"
            }`}
          >
            {e.score} / 5
          </span>
        </div>
        <p className="notif-message mt-2 mb-1">{e.feedback}</p>
        <small>
          {e.evaluator || "Supervisor"} • {formatDate(e.date)}
        </small>
      </div>
    </div>
  ))}
</div>


        {evaluations.length > 0 && (
          <div className="mt-3">
            <button
              className="btn btn-success px-4 rounded-pill"
              onClick={exportPDF}
            >
              <i className="bi bi-file-earmark-pdf"></i> Export My Report
            </button>
          </div>
        )}

        {selectedEval && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: "rgba(0,0,0,0.5)", zIndex: 5000 }}
          >
            <div
              className="bg-white p-4 rounded shadow-lg"
              style={{ width: "500px" }}
            >
              <h4 className="mb-3">Evaluation Details</h4>
             <p>
  <strong>Date:</strong> {formatDate(selectedEval.date)}
</p>

              <p>
                <strong>Evaluator:</strong>{" "}
                {selectedEval.evaluator || "Supervisor"}
              </p>
              <p>
                <strong>Score:</strong> {selectedEval.score} / 5
              </p>

              <div className="row">
                <div className="col-6">
                  <strong>Punctuality:</strong>{" "}
                  {selectedEval.metrics?.punctuality}
                </div>
                <div className="col-6">
                  <strong>Task:</strong> {selectedEval.metrics?.taskCompletion}
                </div>
                <div className="col-6">
                  <strong>Comm.:</strong> {selectedEval.metrics?.communication}
                </div>
                <div className="col-6">
                  <strong>Teamwork:</strong> {selectedEval.metrics?.teamwork}
                </div>
              </div>

              <p className="mt-3">
                <strong>Feedback:</strong>
                <br /> {selectedEval.feedback}
              </p>

              <div className="d-flex justify-content-end mt-3">
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                  onClick={() => setSelectedEval(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  
const DocumentsPage = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [docType, setDocType] = useState("Weekly Report");
  const [file, setFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [alert, setAlert] = useState({ type: "", message: "" });
const [resubmitMessage, setResubmitMessage] = useState("");

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (user) => {
      if (user) {
        setCurrentUser({ id: user.uid, email: user.email });
        await loadDocuments(user.uid);
      }
    });
    return () => unsub();
  }, []);

  const loadDocuments = async (internId) => {
    const q = query(collection(db, "documents"), where("internId", "==", internId));
    const snap = await getDocs(q);
    setDocuments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  };

  const handleFileChange = (e) => {
    if (e.target.files.length > 0) setFile(e.target.files[0]);
  };

const handleSubmit = async (e) => {
  e.preventDefault();
  setAlert({ type: "", message: "" });

  if (!file || !currentUser) {
    setAlert({ type: "error", message: "Please select a file before uploading." });
    return;
  }

  try {
    const fakeFileUrl = URL.createObjectURL(file);
    const sameTypeCount = documents.filter((d) => d.type === docType).length;
    const newName = `${docType} ${sameTypeCount + 1}`;

    const docRef = await addDoc(collection(db, "documents"), {
      name: newName,
      type: docType,
      date: formatDate(new Date()),
      status: "Pending",
      feedback: "",
      fileUrl: fakeFileUrl,
      internId: currentUser.id,
      intern: currentUser.email,
      createdAt: serverTimestamp(),
      history: [
        {
          actor: "Intern",
          action: "Submitted",
          message: `Uploaded ${newName}`,
          date: new Date().toISOString(),
        },
      ],
    });

    const newDoc = {
      id: docRef.id,
      name: newName,
      type: docType,
      date: formatDate(new Date()),
      status: "Pending",
      feedback: "",
      fileUrl: fakeFileUrl,
      internId: currentUser.id,
      intern: currentUser.email,
      history: [
        {
          actor: "Intern",
          action: "Submitted",
          message: `Uploaded ${newName}`,
          date: new Date().toISOString(),
        },
      ],
    };

    setDocuments([newDoc, ...documents]);
    setFile(null);
    setAlert({ type: "success", message: "Document uploaded successfully!" });
  } catch (err) {
    console.error(err);
    setAlert({ type: "error", message: "Failed to upload document." });
  }
};

const handleResubmit = async (docId, newFile, message) => {
  if (!newFile && !message) return;
  try {
    const fakeFileUrl = newFile ? URL.createObjectURL(newFile) : null;
    const docRef = doc(db, "documents", docId);

   await updateDoc(docRef, {
  date: formatDate(new Date()),
  status: "Pending",
  feedback: "",
  ...(newFile && { fileUrl: fakeFileUrl }),
  history: arrayUnion({
    actor: "Intern",
    action: "Resubmitted",
    message: message || "Uploaded updated version",
    fileUrl: fakeFileUrl || null,  // ✅ keep file reference
    date: new Date().toISOString(),
  }),
});


    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? {
              ...d,
              status: "Pending",
              fileUrl: newFile ? fakeFileUrl : d.fileUrl,
              history: [
                ...(d.history || []),
                {
                  actor: "Intern",
                  action: "Resubmitted",
                  message: message || "Uploaded updated version",
                  date: new Date().toISOString(),
                },
              ],
            }
          : d
      )
    );
    setSelectedDoc(null);
  } catch (err) {
    console.error(err);
    setAlert({ type: "error", message: "Failed to resubmit document." });
  }
};


  const filteredDocs = documents.filter(
    (doc) =>
      (filterStatus === "all" || doc.status === filterStatus) &&
      doc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-container">
      <h2>Documents</h2>
      <p className="doc-description">
        Upload your internship documents by category and track their review
        status here.
      </p>

      <form onSubmit={handleSubmit} className="mb-4 d-flex gap-2 align-items-center">
        <select
          className="form-select w-25"
          value={docType}
          onChange={(e) => setDocType(e.target.value)}
        >
          <option>Weekly Report</option>
          <option>Timesheet</option>
          <option>Final Report</option>
          <option>Other</option>
        </select>

        <label className="form-control w-50 d-flex align-items-center justify-content-between px-3 text-muted">
          <span>{file ? file.name : "Choose file..."}</span>
          <img src={browse} alt="browse" style={{ width: 22, height: 22 }} />
          <input type="file" hidden onChange={handleFileChange} />
        </label>

        <button type="submit" className="btn btn-success px-4 rounded-pill">
          Upload
        </button>
      </form>

      <AlertMessage
        type={alert.type}
        message={alert.message}
        onClose={() => setAlert({ type: "", message: "" })}
      />

      <div className="d-flex justify-content-end mb-4">
        <div className="search-box d-flex align-items-center">
          <div style={{ borderRight: "1px solid rgba(25,135,84,0.08)" }}>
            <select
              className="form-select border-0"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ width: "140px", color: "gray" }}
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

      <div className="elist-group">
        {filteredDocs.length === 0 ? (
          <p className="text-center text-muted">No documents found</p>
        ) : (
          filteredDocs.map((doc) => (
            <div className="enotif-border" key={doc.id}>
              <div className="elist-group-items d-flex justify-content-between">
                <div>
                  <strong>{doc.name}</strong>
                  <span className="badge bg-light text-dark ms-2">{doc.type}</span>
                  <div className="small text-muted">{doc.date}</div>
                  <span
                    className={`badge ms-1 ${
                      doc.status === "Approved"
                        ? "badge-approved"
                        : doc.status === "Needs Revision"
                        ? "badge-revision"
                        : "badge-pending"
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>
                <button
                  className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
                  onClick={() => setSelectedDoc(doc)}
                >
                  View
                </button>
              </div>
            </div>
          ))
        )}
      </div>

{selectedDoc && (
  <div
    className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
    style={{ background: "rgba(0,0,0,0.5)", zIndex: 6000 }}
  >
    <div className="bg-white p-4 rounded shadow-lg" style={{ width: "600px" }}>
      <h5 className="mb-3">{selectedDoc.name}</h5>

      <iframe
        src={selectedDoc.fileUrl}
        title="Document Preview"
        className="w-100 mb-3"
        style={{ height: "400px", border: "none" }}
      ></iframe>

      <div className="mb-3">
        <label className="form-label fw-bold">History</label>
        {selectedDoc.history && selectedDoc.history.length > 0 ? (
          <ul className="list-group small">
            {[...selectedDoc.history]
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .map((h, idx) => (
                <li
                  key={idx}
                  className="list-group-item d-flex flex-column align-items-start"
                >
                  <div>
                    <strong>{h.actor}</strong> –{" "}
                    <span className="text-success">{h.action}</span>
                  </div>
                  {h.message && <div className="text-muted">{h.message}</div>}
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

      <div className="mb-3">
        <span
          className={`badge ${
            selectedDoc.status === "Approved"
              ? "badge-approved"
              : selectedDoc.status === "Needs Revision"
              ? "badge-revision"
              : "badge-pending"
          }`}
        >
          {selectedDoc.status}
        </span>
      </div>


{selectedDoc.status === "Needs Revision" && (
  <div className="mb-3">
       <label className="form-label fw-bold">Resubmit Document</label>
    <input
      type="file"
      className="form-control mb-2"
      onChange={(e) => setFile(e.target.files[0])}
    />
    <button
      className="btn btn-success px-4 rounded-pill"
      disabled={!file}
      onClick={() => handleResubmit(selectedDoc.id, file)}
    >
      Resubmit
    </button>
    <small className="text-muted">
      Please upload the corrected version of your document.
    </small>

    <textarea
      className="form-control mb-2"
      placeholder="Add a note about your revision (optional)"
      value={resubmitMessage}
      onChange={(e) => setResubmitMessage(e.target.value)}
    />

    <button
      className="btn btn-success px-4 rounded-pill"
      onClick={() =>
        handleResubmit(selectedDoc.id, file, resubmitMessage)
      }
    >
      Submit Revision
    </button>
  </div>
)}


      <div className="text-end">
        <button
          className="btn btn-outline-secondary px-4 rounded-pill cancel-button"
          onClick={() => setSelectedDoc(null)}
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}


    </div>
  );
};

const NotificationsPage = ({
  currentUser,
  notifications, 
  setSelectedNotif,
  notifTab,
  setNotifTab,
  markAsReadIntern
}) => {
  const [fade, setFade] = useState("fade-in");

    const inbox = getInbox(notifications, currentUser);

  useEffect(() => {
    setFade("fade-out");
    const timer = setTimeout(() => setFade("fade-in"), 150);
    return () => clearTimeout(timer);
  }, [notifTab]);

  const todays = getTodays(inbox);

const openNotif = (notif) => {
  markAsReadIntern(notif.id);
  setSelectedNotif(notif);
};


  return (
    <div className="page-container">
      <h2>Notifications</h2>


     <div className="d-flex border-bottom mb-3" style={{ gap: "24px" }}>
  <div
    onClick={() => setNotifTab("all")}
    className={`notif-tab ${notifTab === "all" ? "active" : ""}`}
  >
    <span>All</span>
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
</div>

      <div className={`notif-list ${fade}`}>
        {(notifTab === "today" ? todays : inbox).map((n) =>
 (
          <div key={n.id} className="notif-border">
            <div
              className={`notif-item ${
                (n.readBy || []).includes(currentUser?.uid)
                  ? "read"
                  : "unread"
              }`}
              onClick={() => openNotif(n)}
            >
              <div className="notif-title">{n.title}</div>
              <div className="notif-message">{n.message}</div>
     <small className="text-muted">
  {timeAgo(n.createdAt, n.updatedAt)}
</small>


            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
  
  const renderPage = () => {
    if (activePage === "dashboard")
      return <DashboardPage notifications={notifications}
    setActivePage={setActivePage} />;
    if (activePage === "tasks") return <TasksPage internId={currentUser?.id} />;

    if (activePage === "attendance")
      return (
        <AttendancePage
          attendance={attendance}
          addAttendanceLog={addAttendanceLog}
             currentUser={currentUser}
        />
      );
    if (activePage === "evaluations") return <EvaluationsPage />;
    if (activePage === "documents")
      return (
        <DocumentsPage
          alert={alert}
          setAlert={setAlert}
          documents={documents}
          setDocuments={setDocuments}
        />
      );
    if (activePage === "notifications")
      return (
        <NotificationsPage
        notifications={notifications}
          currentUser={currentUser}
      notifTab={notifTab}
      setNotifTab={setNotifTab}
      setSelectedNotif={setSelectedNotif}
      markAsReadIntern={markAsReadIntern}
        />
      );

    return null;
  };

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProfileShowModal, setShowProfileShowModal] = useState(false);
  const [showProfileEditModal, setShowProfileEditModal] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  const [notifTab, setNotifTab] = useState("all");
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
        <InternSidebar
          activePage={activePage}
          setActivePage={setActivePage}
          collapsed={collapsed}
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

      {showProfileShowModal && (
        <ProfileShowModal
          onClose={() => setShowProfileShowModal(false)}
          onEdit={() => {
            setShowProfileShowModal(false);
            setShowProfileEditModal(true);
          }}
        />
      )}

      {showProfileEditModal && (
        <ProfileEditModal
          onClose={() => setShowProfileEditModal(false)}
          onSave={(formData) => {
            console.log("Updated Profile:", formData);
            setShowProfileEditModal(false);
          }}
        />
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
