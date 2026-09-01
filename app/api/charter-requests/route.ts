import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { charterRequestSchema } from "@/lib/validation/charter-request";
import { createCharterRequest, hashSubmissionAddress } from "@/server/requests/create-request";
import { consumeRateLimit } from "@/server/security/rate-limit";
import { emailTransport, requestConfirmationEmail } from "@/server/email/service";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const rawAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rateKey = createHash("sha256").update(`charter-request:${rawAddress}`).digest("hex");
  try {
    if (!(await consumeRateLimit(rateKey))) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    const parsed = charterRequestSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Please review the highlighted information.", fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 });
    const created = await createCharterRequest(parsed.data, hashSubmissionAddress(rawAddress));
    const route = created.flightLegs.map((leg) => `${leg.departureAirportCode} → ${leg.arrivalAirportCode}`).join(" · ");
    const messages = [requestConfirmationEmail({ to: created.customerEmail, name: created.customerFirstName, requestNumber: created.requestNumber, route }), { to: env.ADMIN_NOTIFICATION_EMAIL, subject: `New charter request ${created.requestNumber}`, text: `A new charter request requires review: ${created.requestNumber}. Route: ${route}.`, html: `<p>A new charter request requires review: <strong>${created.requestNumber}</strong>.</p><p>${route}</p>` }];
    await Promise.all(messages.map(async (message, index) => { const result = await emailTransport.send(message); await prisma.emailLog.create({ data: { charterRequestId: created.id, recipient: message.to, emailType: index === 0 ? "REQUEST_CONFIRMATION" : "ADMIN_NEW_REQUEST", status: result.status, providerMessageId: result.providerMessageId, errorMessage: result.error, sentAt: result.status === "SENT" ? new Date() : null } }); }));
    return NextResponse.json({ requestNumber: created.requestNumber }, { status: 201 });
  } catch (error) {
    console.error(JSON.stringify({ event: "charter_request_submission_failed", error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "We could not submit your request. Please try again or contact us." }, { status: 500 });
  }
}
