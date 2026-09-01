import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { isRoleAllowed } from "./role";

export async function requireRole(...roles: UserRole[]) {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (!isRoleAllowed(session.user.role,roles)) redirect("/unauthorized");
  return session;
}
