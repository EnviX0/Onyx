"use client";
import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
export default function ComparisonError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){useEffect(()=>{Sentry.captureException(error)},[error]);return <section className="confirmation" role="alert"><p className="eyebrow">COMPARISON UNAVAILABLE</p><h1>We couldn’t load your current options.</h1><p className="lede">The link remains private. Try again or contact our charter team.</p><button onClick={reset}>Try again</button></section>}
