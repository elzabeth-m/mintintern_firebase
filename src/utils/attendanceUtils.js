
import { formatDate } from "./dateUtils.js";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase.js";


export async function autoFillAbsences(interns) {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  yesterday.setHours(23, 59, 59, 999);

  for (const intern of interns) {
    if (!intern.startDate || !intern.endDate) continue;

    const start = new Date(intern.startDate);
    const end = new Date(intern.endDate);

    for (
      let d = new Date(start);
      d <= yesterday && d <= end;
      d.setDate(d.getDate() + 1)
    ) {
      const dateStr = formatDate(d);

      if (!isWithinInternship(dateStr, intern)) continue;

      const recordId = `${intern.id}_${dateStr}`;
      const attRef = doc(db, "attendance", recordId);
      const snap = await getDoc(attRef);

      if (snap.exists()) continue;

      await setDoc(attRef, {
        internId: intern.id,
        supervisorId: intern.supervisorId || null,
        date: dateStr,
        checkIn: null,
        checkOut: null,
        status: "Absent",
      });
    }
  }
}

export function isWithinInternship(dateStr, intern) {
  if (!intern?.startDate || !intern?.endDate) return false;

  const d = new Date(dateStr);
  const start = new Date(intern.startDate);
  const end = new Date(intern.endDate);

  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  return d >= start && d <= end;
}
