
export const normalizeDate = (date) => {
  if (!date) return null;
  if (date.toDate) return date.toDate();      
  if (date instanceof Date) return date;        
  if (typeof date === "string" || typeof date === "number") return new Date(date); 
  return null;
};

export const formatDate = (date) => {
  const d = normalizeDate(date);
  if (!d) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// keep your uid
export const uid = () => Math.random().toString(36).substr(2, 9);
