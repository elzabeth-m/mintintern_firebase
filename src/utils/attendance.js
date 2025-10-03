const getRoleBasedAttendance = (attendance) => {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  if (!currentUser) return [];

  if (currentUser.role === "Intern") {
    return attendance.filter((a) => a.internId === currentUser.id);
  }

  if (currentUser.role === "Supervisor") {
    const myInterns = getAssignedInterns();
    const internIds = myInterns.map((i) => i.id);
    return attendance.filter((a) => internIds.includes(a.internId));
  }

  if (currentUser.role === "Admin") {
    return attendance;
  }

  return [];
};
