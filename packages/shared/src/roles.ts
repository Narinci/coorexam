export const roles = ["superadmin", "system_admin", "company_admin", "candidate"] as const;

export type Role = (typeof roles)[number];

export const adminRoles = roles.filter((role): role is Exclude<Role, "candidate"> => role !== "candidate");

export function canCreateCompany(role: Role): boolean {
  return role === "superadmin" || role === "system_admin";
}

export function canCreateExam(role: Role): boolean {
  return role === "superadmin" || role === "system_admin";
}

export function canCreateUserWithRole(actorRole: Role, targetRole: Role): boolean {
  if (targetRole === "superadmin") return false;
  if (actorRole === "superadmin") return true;
  if (actorRole === "system_admin") {
    return targetRole === "company_admin" || targetRole === "candidate";
  }
  if (actorRole === "company_admin") {
    return targetRole === "candidate";
  }
  return false;
}
