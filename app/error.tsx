"use client";
import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
export default function ErrorBoundary({error,reset}:{error:Error&{digest?:string};reset:()=>void}){useEffect(()=>{Sentry.captureException(error)},[error]);return <section className="error-state" role="alert"><p className="eyebrow">SOMETHING WENT WRONG</p><h1>We couldn’t load this page.</h1><p>Please try again. If the problem continues, contact the Onyx team.</p><button onClick={reset}>Try again</button></section>}
