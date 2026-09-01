import type { UserRole } from "@prisma/client";
export function isRoleAllowed(role:UserRole|undefined,allowed:UserRole[]){return Boolean(role&&allowed.includes(role))}
