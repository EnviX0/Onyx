"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";

export async function markInboundEmailUnread(formData: FormData) {
  await requireRole("ADMIN");
  const id = String(formData.get("id") || "");
  if (id) await prisma.inboundEmail.updateMany({ where: { id }, data: { readAt: null } });
  revalidatePath("/dashboard/inbox");
  redirect("/dashboard/inbox");
}

export async function archiveInboundEmail(formData: FormData) {
  await requireRole("ADMIN");
  const id = String(formData.get("id") || "");
  if (id) await prisma.inboundEmail.updateMany({ where: { id }, data: { archivedAt: new Date(), readAt: new Date() } });
  revalidatePath("/dashboard/inbox");
  redirect("/dashboard/inbox");
}
