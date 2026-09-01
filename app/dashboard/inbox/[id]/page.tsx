import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";
import { archiveInboundEmail, markInboundEmailUnread } from "../actions";

type Attachment = { filename?: string; content_type?: string; contentType?: string };

export default async function InboundEmailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const email = await prisma.inboundEmail.findUnique({ where: { id } });
  if (!email) notFound();
  if (!email.readAt) await prisma.inboundEmail.update({ where: { id }, data: { readAt: new Date() } });
  const attachments = Array.isArray(email.attachments) ? email.attachments as Attachment[] : [];
  return <><a className="back-link" href="/dashboard/inbox">← Inbox</a><article className="admin-card inbound-message"><p className="eyebrow">RECEIVED {email.receivedAt.toLocaleString("en-CA", { timeZone: "America/Toronto" })}</p><h1>{email.subject}</h1><dl className="email-envelope"><div><dt>From</dt><dd>{email.sender}</dd></div><div><dt>To</dt><dd>{email.recipients.join(", ")}</dd></div>{email.cc.length > 0 && <div><dt>Cc</dt><dd>{email.cc.join(", ")}</dd></div>}</dl><div className="inbound-body">{email.textBody ? <pre>{email.textBody}</pre> : <p className="muted">This message has no plain-text body. HTML is stored but intentionally not rendered for admin safety.</p>}</div>{attachments.length > 0 && <section className="attachment-list"><h2>Attachments</h2>{attachments.map((attachment, index) => <div key={`${attachment.filename}-${index}`}><strong>{attachment.filename || `Attachment ${index + 1}`}</strong><span>{attachment.content_type || attachment.contentType || "File"}</span></div>)}</section>}<div className="inbound-actions"><form action={markInboundEmailUnread}><input type="hidden" name="id" value={email.id}/><button className="secondary">Mark unread</button></form>{!email.archivedAt && <form action={archiveInboundEmail}><input type="hidden" name="id" value={email.id}/><button>Archive</button></form>}</div></article></>;
}
