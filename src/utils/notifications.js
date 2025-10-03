
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase.js";


export const subscribeNotifications = (currentUser, setNotifications) => {
  if (!currentUser?.uid || !currentUser?.role) return () => {};

  const q1 = query(
    collection(db, "notifications"),
    where("audience", "in", ["All", currentUser.role])
  );

  const q2 = query(
    collection(db, "notifications"),
    where("receiverId", "==", currentUser.uid)
  );

  const q3 = query(   
    collection(db, "notifications"),
    where("senderId", "==", currentUser.uid)
  );

  const unsub1 = onSnapshot(q1, (snap1) => {
    const data1 = snap1.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate() || new Date() }));

    const unsub2 = onSnapshot(q2, (snap2) => {
      const data2 = snap2.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate() || new Date() }));

      const unsub3 = onSnapshot(q3, (snap3) => {
        const data3 = snap3.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate() || new Date() }));

        const merged = [...data1, ...data2, ...data3];
        const unique = Array.from(new Map(merged.map((n) => [n.id, n])).values());
        unique.sort((a, b) => b.createdAt - a.createdAt);

        setNotifications(unique);
      });

      return () => unsub3();
    });

    return () => unsub2();
  });

  return () => unsub1();
};


export const markAsRead = async (id, uid) => {
  if (!id || !uid) return;
  const notifRef = doc(db, "notifications", id);
  await updateDoc(notifRef, {
    readBy: arrayUnion(uid),
  });
};

export const unreadCount = (list, uid) =>
  (list || []).filter((n) => !(n.readBy || []).includes(uid)).length;


export const deleteNotification = async (notifId) => {
  if (!notifId) return;
  await deleteDoc(doc(db, "notifications", notifId));
};

export const getInbox = (notifications, currentUser) =>
  (notifications || []).filter((n) => {
    if (!currentUser) return false;


    if (n.sender === currentUser.uid || n.sender === currentUser.role) return false;

 
    if (currentUser.role === "Admin") {
      if (n.receiverId && n.receiverId === currentUser.uid) return true;
      if (n.audience === "Admin") return true;
      return false;
    }

   
    if (n.receiverId && n.receiverId === currentUser.uid) return true;
    if (n.audience && n.audience === currentUser.role) return true;
    if (n.audience === "All") return true;

    return false;
  });

export const getSent = (notifications, currentUser) =>
  (notifications || []).filter((n) => {
    if (!currentUser) return false;

    return (
      n.senderId === currentUser.uid ||
      n.senderRole === currentUser.role ||
      n.sender === currentUser.uid ||
      n.sender === currentUser.role
    );
  });


export const getTodays = (notifications = []) => {
  const today = new Date().toDateString();
  return notifications.filter((n) => {
    if (!n.createdAt) return false;

    const date =
      typeof n.createdAt.toDate === "function"
        ? n.createdAt.toDate()
        : new Date(n.createdAt);

    return date.toDateString() === today;
  });
};
export const sendNotification = async ({
  title,
  message,
  audience = null,
  receiverId = null,
  senderId,
  senderRole,
}) => {
  if (!senderId || !senderRole) {
    throw new Error("sendNotification: senderId and senderRole are required");
  }

  await addDoc(collection(db, "notifications"), {
    title,
    message,
    audience,
    receiverId,
    senderId,
    senderRole,
    createdAt: serverTimestamp(),
    readBy: [],
  });
};
