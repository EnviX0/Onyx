import { CharterRequestForm } from "@/components/charter-request-form";
export const metadata = { title: "Request a Quote | Onyx Jets" };
export default function RequestQuotePage() { return <section className="request-page"><div className="page-intro"><p className="eyebrow">CHARTER REQUEST</p><h1>Tell us the mission.</h1><p className="lede">Share your itinerary and preferences. Your information is reviewed privately and providers receive only what they need to prepare an option.</p></div><CharterRequestForm /></section>; }
