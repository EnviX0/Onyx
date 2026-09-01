import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { retrieveReceivedEmail, verifyResendWebhook } from "@/server/email/resend-inbound";

export const runtime = "nodejs";

const eventSchema = z.object({
  type: z.string(),
  created_at: z.string().optional(),
  data: z.object({ email_id: z.string().min(1) }).passthrough(),
});

export async function POST(request: Request) {
  const receivingApiKey = env.RESEND_RECEIVING_API_KEY || env.RESEND_API_KEY;
  if (!env.RESEND_WEBHOOK_SECRET || !receivingApiKey) return NextResponse.json({ error: "Inbound email is not configured." }, { status: 503 });

  const payload = await request.text();
  const id = request.headers.get("svix-id") || "";
  const timestamp = request.headers.get("svix-timestamp") || "";
  const signature = request.headers.get("svix-signature") || "";
  if (!verifyResendWebhook({ payload, id, timestamp, signature, secret: env.RESEND_WEBHOOK_SECRET })) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });

  let decoded: unknown;
  try { decoded = JSON.parse(payload); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = eventSchema.safeParse(decoded);
  if (!parsed.success) return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  if (parsed.data.type !== "email.received") return NextResponse.json({ received: true });

  const existing = await prisma.inboundEmail.findFirst({ where: { OR: [{ resendEventId: id }, { resendEmailId: parsed.data.data.email_id }] }, select: { id: true } });
  if (existing) return NextResponse.json({ received: true, duplicate: true });

  const email = await retrieveReceivedEmail(parsed.data.data.email_id, receivingApiKey);
  const receivedAt = new Date(email.created_at || parsed.data.created_at || Date.now());
  await prisma.inboundEmail.create({ data: {
    resendEmailId: parsed.data.data.email_id,
    resendEventId: id,
    sender: email.from || "Unknown sender",
    recipients: email.to || [],
    cc: email.cc || [],
    bcc: email.bcc || [],
    replyTo: email.reply_to || [],
    subject: email.subject || "(No subject)",
    textBody: email.text || null,
    htmlBody: email.html || null,
    headers: email.headers == null ? undefined : JSON.parse(JSON.stringify(email.headers)),
    attachments: email.attachments == null ? undefined : JSON.parse(JSON.stringify(email.attachments)),
    receivedAt: Number.isNaN(receivedAt.getTime()) ? new Date() : receivedAt,
  }});

  return NextResponse.json({ received: true });
}
