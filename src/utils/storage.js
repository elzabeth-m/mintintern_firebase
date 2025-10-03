
import { auth,db } from "../firebase.js";
import { doc, setDoc, getDoc, collection, getDocs, query, where } from "firebase/firestore";

export async function saveDoc(collectionName, id, data) {
  await setDoc(doc(db, collectionName, id), data);
}

export async function loadCurrentUser() {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return null;

  const snap = await getDoc(doc(db, "users", firebaseUser.uid));
  return snap.exists() ? { id: firebaseUser.uid, ...snap.data() } : null;
}

export async function loadDoc(collectionName, id) {
  const snap = await getDoc(doc(db, collectionName, id));
  return snap.exists() ? snap.data() : null;
}

export async function loadAll(collectionName) {
  const snap = await getDocs(collection(db, collectionName));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function loadWhere(collectionName, field, value) {
  const q = query(collection(db, collectionName), where(field, "==", value));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getAssignedInterns() {
  const supervisor = auth.currentUser; 
  if (!supervisor) return [];

  const q = query(
    collection(db, "users"),
    where("role", "==", "Intern"),
    where("supervisorId", "==", supervisor.uid),
    where("status", "==", "active")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}