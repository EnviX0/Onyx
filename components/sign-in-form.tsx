"use client";
import { useActionState } from "react";
import { authenticate } from "@/app/actions/auth";

export function SignInForm() {
  const [error, action, pending] = useActionState(authenticate, undefined);
  return <form action={action} className="card form">
    <label>Email<input name="email" type="email" autoComplete="email" required /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" minLength={12} required /></label>
    {error && <p role="alert" className="error">{error}</p>}
    <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
  </form>;
}
