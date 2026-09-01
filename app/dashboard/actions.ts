"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";
import { assertRequestTransition } from "@/server/requests/admin";

const id = z.string().trim().min(1).max(64);
async function auditContext() { const values = await headers(); return { ipAddress: values.get("x-forwarded-for")?.split(",")[0]?.trim(), userAgent: values.get("user-agent")?.slice(0, 500) }; }
export type AdminActionState = { ok?: boolean; error?: string };

export async function updateRequestStatus(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const session = await requireRole("ADMIN"); const parsed = z.object({ requestId: id, status: z.enum(["NEW","AWAITING_REVIEW","READY_FOR_DISTRIBUTION","DISTRIBUTED","QUOTES_RECEIVED","CLOSED","CANCELLED"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Invalid status update." };
  const context = await auditContext();
  try { await prisma.$transaction(async (transaction) => { const current = await transaction.charterRequest.findUniqueOrThrow({ where: { id: parsed.data.requestId }, select: { status: true } }); assertRequestTransition(current.status, parsed.data.status); await transaction.charterRequest.update({ where: { id: parsed.data.requestId }, data: { status: parsed.data.status } }); await transaction.auditLog.create({ data: { userId: session.user.id, action: "CHARTER_REQUEST_STATUS_CHANGED", entityType: "CharterRequest", entityId: parsed.data.requestId, previousData: { status: current.status }, newData: { status: parsed.data.status }, ...context } }); }); }
  catch { return { error: "That status change is not allowed." }; }
  revalidatePath(`/dashboard/requests/${parsed.data.requestId}`); revalidatePath("/dashboard"); return { ok: true };
}

export async function addInternalNote(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const session = await requireRole("ADMIN"); const parsed = z.object({ requestId: id, body: z.string().trim().min(1).max(5000) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a note of 5,000 characters or fewer." }; const context = await auditContext();
  await prisma.$transaction(async (transaction) => { const note = await transaction.internalNote.create({ data: { charterRequestId: parsed.data.requestId, authorId: session.user.id, body: parsed.data.body } }); await transaction.auditLog.create({ data: { userId: session.user.id, action: "INTERNAL_NOTE_ADDED", entityType: "InternalNote", entityId: note.id, newData: { charterRequestId: parsed.data.requestId }, ...context } }); });
  revalidatePath(`/dashboard/requests/${parsed.data.requestId}`); return { ok: true };
}

export async function setProviderAssignment(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const session = await requireRole("ADMIN"); const parsed = z.object({ requestId: id, organizationId: id, operation: z.enum(["ASSIGN", "REMOVE"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Invalid provider assignment." }; const context = await auditContext();
  try { await prisma.$transaction(async (transaction) => { const provider = await transaction.organization.findFirst({ where: { id: parsed.data.organizationId, organizationType: { in: ["OPERATOR", "BROKER"] }, active: true, approved: true } }); if (!provider) throw new Error("PROVIDER_UNAVAILABLE"); const existing = await transaction.requestAssignment.findUnique({ where: { charterRequestId_organizationId: { charterRequestId: parsed.data.requestId, organizationId: parsed.data.organizationId } } }); const status = parsed.data.operation === "ASSIGN" ? "ASSIGNED" : "REMOVED"; await transaction.requestAssignment.upsert({ where: { charterRequestId_organizationId: { charterRequestId: parsed.data.requestId, organizationId: parsed.data.organizationId } }, create: { charterRequestId: parsed.data.requestId, organizationId: parsed.data.organizationId, assignedById: session.user.id, status }, update: { assignedById: session.user.id, status, assignedAt: parsed.data.operation === "ASSIGN" ? new Date() : existing?.assignedAt, removedAt: parsed.data.operation === "REMOVE" ? new Date() : null } }); await transaction.auditLog.create({ data: { userId: session.user.id, action: parsed.data.operation === "ASSIGN" ? "PROVIDER_ASSIGNED" : "PROVIDER_REMOVED", entityType: "CharterRequest", entityId: parsed.data.requestId, previousData: existing ? { organizationId: parsed.data.organizationId, status: existing.status } : undefined, newData: { organizationId: parsed.data.organizationId, status }, ...context } }); }); }
  catch { return { error: "The provider could not be updated." }; }
  revalidatePath(`/dashboard/requests/${parsed.data.requestId}`); return { ok: true };
}
