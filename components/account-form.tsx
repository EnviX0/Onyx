"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/app/account/actions";

type AccountFormProps = {
  user: { name: string; email: string; phone: string };
};

const initialState: ProfileState = {};

export function AccountForm({ user }: AccountFormProps) {
  const [state, action, pending] = useActionState(updateProfile, initialState);

  return <form action={action} className="account-form">
    <div className="form-grid">
      <label>Display name
        <input name="name" defaultValue={user.name} autoComplete="name" minLength={2} maxLength={100} required />
      </label>
      <label>Email address
        <input name="email" type="email" defaultValue={user.email} autoComplete="email" maxLength={254} required />
      </label>
    </div>
    <label>Phone number
      <input name="phone" type="tel" defaultValue={user.phone} autoComplete="tel" maxLength={30} placeholder="+1 416 555 0123" />
    </label>
    <p className="account-help">This information is used to identify your account and contact you about your private-flight requests.</p>
    {state.error && <p role="alert" className="error">{state.error}</p>}
    {state.success && <p role="status" className="success">{state.success}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
  </form>;
}
