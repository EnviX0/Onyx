"use server";
import { createHash } from "node:crypto";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "@/auth";
import { env } from "@/lib/env";
import { createDemoWorkspace, deleteDemoWorkspace, deleteExpiredDemoWorkspaces, isDemoOrganizationId } from "@/server/demo/workspace";
import { consumeRateLimit } from "@/server/security/rate-limit";

export async function authenticate(_: string | undefined, formData: FormData) {
  try { await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: "/dashboard" }); }
  catch (error) { if (error instanceof AuthError) return "Invalid email or password."; throw error; }
}
export async function startProviderDemo() {
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rateKey = createHash("sha256").update(`demo:${env.AUTH_SECRET}:${ip}`).digest("hex");
  if (!(await consumeRateLimit(`provider-demo:${rateKey}`, 5, 60))) {
    redirect("/sign-in?error=demo-limit");
  }
  await deleteExpiredDemoWorkspaces();
  const demo = await createDemoWorkspace();
  try {
    await signIn("credentials", { email: demo.email, password: demo.password, redirectTo: "/dashboard/provider-requests" });
  } catch (error) {
    if (error instanceof AuthError) await deleteDemoWorkspace(demo.organizationId, demo.userId);
    throw error;
  }
}
export async function logout() {
  const session = await auth();
  if (isDemoOrganizationId(session?.user?.organizationId)) {
    await deleteDemoWorkspace(session!.user.organizationId!, session!.user.id);
  }
  await signOut({ redirectTo: "/" });
}
