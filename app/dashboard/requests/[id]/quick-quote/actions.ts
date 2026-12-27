"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/authorization";
import { quickQuoteSchema, saveQuickQuotes, sendQuotesToCustomer } from "@/server/quotes/quick-quote";
import type { AdminActionState } from "@/app/dashboard/actions";

function refresh(requestId: string) {
  revalidatePath(`/dashboard/requests/${requestId}/quick-quote`);
  revalidatePath(`/dashboard/requests/${requestId}`);
  revalidatePath("/dashboard/quotes");
}
export async function saveQuickQuoteOptions(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const session = await requireRole("ADMIN");
  let options: unknown;
  try { options = JSON.parse(String(formData.get("options") || "[]")); } catch { return { error: "The aircraft list could not be read. Paste it again." }; }
  if (!String(formData.get("markupPercent") ?? "").trim()) return { error: "Enter your markup. Use 0 for no markup." };
  const parsed = quickQuoteSchema.safeParse({ ...Object.fromEntries(formData), serviceFee: formData.get("serviceFee") || 0, options });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.path[0] === "options" && typeof issue.path[1] === "number" ? `Aircraft ${issue.path[1] + 1}: check the ${String(issue.path[2])}.` : "Check the markup, service fee, and validity." };
  }
  try { await saveQuickQuotes(parsed.data, session.user.id); } catch (error) {
    if (error instanceof Error && error.message === "REQUEST_NOT_OPEN") return { error: "This request is closed or cancelled." };
    throw error;
  }
  refresh(parsed.data.requestId);
  return { ok: true };
}
export async function sendSelectedQuotes(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const session = await requireRole("ADMIN");
  const requestId = String(formData.get("requestId") || "");
  const quoteIds = [...new Set(formData.getAll("quoteId").map(String))].slice(0, 20);
  if (!quoteIds.length) return { error: "Select at least one option." };
  try {
    const result = await sendQuotesToCustomer(requestId, quoteIds, session.user.id);
    refresh(requestId);
    if (result.status === "FAILED") return { error: "The options are published, but the email failed. Resend it from Customer activity." };
    if (result.status === "DEVELOPMENT_LOGGED") return { error: "The options are published, but email is not configured here, so nothing was sent." };
    return { ok: true };
  } catch (error) {
    refresh(requestId);
    const code = error instanceof Error ? error.message : "";
    if (code === "REQUEST_NOT_OPEN") return { error: "This request is closed or cancelled." };
    if (code === "QUOTES_NOT_SENDABLE") return { error: "One or more options have expired or can no longer be sent." };
    return { error: "The email could not be prepared. Check the options, then resend from Customer activity." };
  }
}
