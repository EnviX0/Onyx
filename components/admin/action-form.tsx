"use client";
import { useActionState } from "react";
import type { AdminActionState } from "@/app/dashboard/actions";
export function ActionForm({ action, children, className }: { action: (state: AdminActionState, formData: FormData) => Promise<AdminActionState>; children: React.ReactNode; className?: string }) { const [state, formAction, pending] = useActionState(action, {}); return <form action={formAction} className={className}>{children}<span aria-live="polite">{pending ? "Saving…" : state.error ? <span className="error">{state.error}</span> : state.ok ? <span className="success">Saved</span> : null}</span></form>; }
