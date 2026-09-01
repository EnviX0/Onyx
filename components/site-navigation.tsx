"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteNavigation({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);
  const accountHref = signedIn ? "/account" : "/sign-in";
  const accountLabel = signedIn ? "Account" : "Sign in";
  return <>
    <nav className="desktop-nav" aria-label="Primary navigation">
      <Link href="/#how-it-works">How it works</Link><Link href="/aircraft">Aircraft</Link><Link href="/operators">Operators</Link><Link href="/contact">Contact</Link><Link href={accountHref}>{accountLabel}</Link><ThemeToggle /><Link className="nav-cta" href="/request-quote">Request a Quote</Link>
    </nav>
    <div className="mobile-navigation">
      <button type="button" className={`menu-toggle${open ? " open" : ""}`} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close navigation menu" : "Open navigation menu"} onClick={() => setOpen((current) => !current)}>
        <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
      </button>
      <nav id="mobile-menu" className={`mobile-menu${open ? " open" : ""}`} aria-label="Mobile navigation" aria-hidden={!open}>
        <Link href="/#how-it-works" onClick={() => setOpen(false)}>How it works</Link><Link href="/aircraft" onClick={() => setOpen(false)}>Aircraft</Link><Link href="/operators" onClick={() => setOpen(false)}>Operators</Link><Link href="/contact" onClick={() => setOpen(false)}>Contact</Link><Link href={accountHref} onClick={() => setOpen(false)}>{accountLabel}</Link><Link className="nav-cta" href="/request-quote" onClick={() => setOpen(false)}>Request a Quote</Link>
        <div className="mobile-theme"><span>Appearance</span><ThemeToggle /></div>
      </nav>
    </div>
  </>;
}
