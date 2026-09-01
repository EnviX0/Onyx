import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ archived?: string }> }) {
  await requireRole("ADMIN");
  const archived = (await searchParams).archived === "true";
  const emails = await prisma.inboundEmail.findMany({ where: archived ? { archivedAt: { not: null } } : { archivedAt: null }, orderBy: { receivedAt: "desc" }, take: 100 });
  return <><div className="admin-heading"><div><p className="eyebrow">INBOUND EMAIL</p><h1>Inbox</h1><p>Messages received through your Resend domain.</p></div><div className="inbox-tabs"><Link className={!archived ? "active" : ""} href="/dashboard/inbox">Inbox</Link><Link className={archived ? "active" : ""} href="/dashboard/inbox?archived=true">Archived</Link></div></div><div className="admin-table-wrap"><table className="admin-table inbox-table"><thead><tr><th>From</th><th>Subject</th><th>To</th><th>Received</th></tr></thead><tbody>{emails.map((email) => <tr key={email.id} className={!email.readAt ? "unread" : ""}><td><Link href={`/dashboard/inbox/${email.id}`}><strong>{email.sender}</strong></Link></td><td><Link href={`/dashboard/inbox/${email.id}`}>{email.subject}</Link></td><td>{email.recipients.join(", ") || "—"}</td><td>{email.receivedAt.toLocaleString("en-CA", { timeZone: "America/Toronto" })}</td></tr>)}{emails.length === 0 && <tr><td className="empty-cell" colSpan={4}>No {archived ? "archived" : "inbound"} messages.</td></tr>}</tbody></table></div></>;
}
