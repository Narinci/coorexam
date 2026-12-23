export const roles = ["superadmin", "system_admin", "company_admin", "candidate"] as const;

export type Role = (typeof roles)[number];

export const adminRoles = roles.filter((role): role is Exclude<Role, "candidate"> => role !== "candidate");
