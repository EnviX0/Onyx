import { Resend } from "resend";
import { env } from "@/lib/env";
export { customerActionNotificationEmail,quotesAvailableEmail,quoteUpdatedEmail,selectionConfirmationEmail } from "./templates";
import type { TransactionalEmail } from "./templates";

export type EmailResult = { status: "SENT" | "DEVELOPMENT_LOGGED" | "FAILED"; providerMessageId?: string; error?: string };
export interface EmailTransport { send(message: TransactionalEmail): Promise<EmailResult> }

class ResendTransport implements EmailTransport {
  private resend = new Resend(env.RESEND_API_KEY);
  async send(message: TransactionalEmail): Promise<EmailResult> {
    const { data, error } = await this.resend.emails.send({ from: env.EMAIL_FROM, ...message });
    return error ? { status: "FAILED", error: error.message } : { status: "SENT", providerMessageId: data?.id };
  }
}
class DevelopmentConsoleTransport implements EmailTransport {
  async send(message: TransactionalEmail): Promise<EmailResult> { console.info(JSON.stringify({ event: "development_email_not_delivered", to: message.to, subject: message.subject })); return { status: "DEVELOPMENT_LOGGED" }; }
}
export const emailTransport: EmailTransport = env.RESEND_API_KEY ? new ResendTransport() : new DevelopmentConsoleTransport();

const escape = (value: string) => value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]!);
export function requestConfirmationEmail(input: { to: string; name: string; requestNumber: string; route: string }) {
  const summary = `${input.requestNumber} · ${input.route}`;
  return { to: input.to, subject: `We received your charter request ${input.requestNumber}`, text: `Hello ${input.name},\n\nWe received your charter request. ${summary}\n\nOur team will review the details and contact you with next steps. Pricing and aircraft availability are subject to final operator confirmation.`, html: `<div style="background:#080a0d;color:#f3f1ec;padding:40px;font-family:Arial,sans-serif"><p style="color:#c7a76c;letter-spacing:3px">ONYX JETS</p><h1>Request received</h1><p>Hello ${escape(input.name)},</p><p>Our team will review your request and contact you with next steps.</p><div style="border:1px solid #30343a;padding:20px"><strong>${escape(input.requestNumber)}</strong><br>${escape(input.route)}</div><p style="color:#a6abb2">Pricing and aircraft availability are subject to final operator confirmation.</p></div>` };
}
