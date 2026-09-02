import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { logout } from "@/app/actions/auth";
import { AccountForm } from "@/components/account-form";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Account | Onyx Jets" };

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, phone: true, role: true },
  });
  if (!user) redirect("/sign-in");

  const hasDashboard = user.role === "ADMIN" || user.role === "PROVIDER";

  return <section className="account-page">
    <Link className="back-link" href={hasDashboard ? "/dashboard" : "/"}>&larr; {hasDashboard ? "Back to dashboard" : "Back to home"}</Link>
    <div className="account-heading">
      <p className="eyebrow">YOUR ONYX PROFILE</p>
      <h1>Account</h1>
      <p className="lede">Keep your personal and contact information current.</p>
    </div>
    <div className="account-card">
      <div className="account-card-heading">
        <div>
          <p className="eyebrow">PERSONAL INFORMATION</p>
          <h2>Profile details</h2>
        </div>
        <span className="account-role">{user.role}</span>
      </div>
      <AccountForm user={{ name: user.name, email: user.email, phone: user.phone ?? "" }} />
    </div>
    <div className="account-signout">
      <div>
        <h2>Sign out</h2>
        <p className="muted">End your current secure session on this device.</p>
      </div>
      <form action={logout}><button className="secondary">Sign out</button></form>
    </div>
  </section>;
}
