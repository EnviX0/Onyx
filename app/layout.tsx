import type { Metadata } from "next";
import Link from "next/link";
import { Montserrat } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { auth } from "@/auth";
import { SiteNavigation } from "@/components/site-navigation";
import "./globals.css";

const displayFont = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = { title: "Onyx Jets", description: "Private aviation charter quote comparison." };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  const themeScript = `(function(){try{var saved=localStorage.getItem('onyx-theme');var theme=saved||(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.theme=theme}catch(e){document.documentElement.dataset.theme='dark'}})();`;
  return <html lang="en" suppressHydrationWarning className={displayFont.variable}><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body><a className="skip-link" href="#main-content">Skip to main content</a><header><Link className="brand" href="/" aria-label="Onyx Jets home">ONYX</Link><SiteNavigation signedIn={Boolean(session?.user)} /></header><main id="main-content" tabIndex={-1}>{children}</main><footer><div><Link className="brand" href="/" aria-label="Onyx Jets home">ONYX</Link><p>Private charter options, considered.</p></div><nav className="footer-links" aria-label="Footer navigation"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link></nav><p>© {new Date().getUTCFullYear()} Onyx Jets</p></footer><Analytics /></body></html>;
}
