export function isSupervisorRole(user: any): boolean {
  const role = String(user.roleDetails?.slug || user.roleDetails?.name || user.role || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");
  return role === "supervisor";
}

export function isDelegateRole(user: any): boolean {
  const role = String(user.roleDetails?.slug || user.roleDetails?.name || user.role || "").toLowerCase();
  return role === "representative" || role === "delegate" || role === "rep";
}
