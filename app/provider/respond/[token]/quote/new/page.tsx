import { notFound } from "next/navigation";
import { QuoteForm } from "@/components/provider/quote-form";
import { verifyProviderRequestToken } from "@/server/security/provider-token";
import { saveSecureLinkQuote } from "../actions";
export default async function SecureQuotePage({params,searchParams}:{params:Promise<{token:string}>;searchParams:Promise<{error?:string}>}){const {token}=await params;const record=await verifyProviderRequestToken(token,"RESPOND");if(!record)notFound();const query=await searchParams;return <section className="provider-quote-page"><a className="back-link" href={`/provider/respond/${token}`}>← Request summary</a><p className="eyebrow">SECURE QUOTE SUBMISSION</p><h1>{record.requestDistribution.charterRequest.requestNumber}</h1>{query.error&&<div className="notice error">Review all required fields and confirmations.</div>}<QuoteForm distributionId={record.requestDistributionId} token={token} action={saveSecureLinkQuote}/></section>}
