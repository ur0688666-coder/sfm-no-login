import { Role } from "@prisma/client";

export type Permission =
  | "dashboard:view"
  | "students:read"
  | "students:write"
  | "fees:read"
  | "fees:write"
  | "collections:read"
  | "collections:write"
  | "reports:read"
  | "reports:export"
  | "users:read"
  | "users:write"
  | "settings:read"
  | "settings:write"
  | "audit:read";

const ALL: Permission[] = [
  "dashboard:view",
  "students:read",
  "students:write",
  "fees:read",
  "fees:write",
  "collections:read",
  "collections:write",
  "reports:read",
  "reports:export",
  "users:read",
  "users:write",
  "settings:read",
  "settings:write",
  "audit:read",
];

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: ALL,
  ADMIN: ALL,
  ACCOUNTANT: [
    "dashboard:view",
    "students:read",
    "fees:read",
    "fees:write",
    "collections:read",
    "collections:write",
    "reports:read",
    "reports:export",
    "settings:read",
  ],
  STAFF: ["dashboard:view", "students:read", "students:write", "fees:read", "collections:read", "reports:read"],
};

export function hasPermission(role: Role, permission: Permission) {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function permissionsFor(role: Role) {
  return ROLE_PERMISSIONS[role];
}
