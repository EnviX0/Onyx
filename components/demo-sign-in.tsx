"use client";

import { useFormStatus } from "react-dom";
import { startProviderDemo } from "@/app/actions/auth";

function DemoButton() {
  const { pending } = useFormStatus();
  return <button className="secondary demo-button" disabled={pending}>
    {pending ? "Preparing private demo…" : "Explore the provider demo"}
  </button>;
}

export function DemoSignIn() {
  return <div className="demo-sign-in">
    <div className="demo-divider"><span>or</span></div>
    <p><strong>No account required.</strong> Open a private provider workspace with a sample request and try creating quotes.</p>
    <form action={startProviderDemo}><DemoButton /></form>
    <small>Your demo data is isolated from other visitors and removed when you sign out.</small>
  </div>;
}
