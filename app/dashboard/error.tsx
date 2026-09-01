"use client";
import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
export default function DashboardError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){useEffect(()=>{Sentry.captureException(error)},[error]);return <section className="admin-card error-state" role="alert"><p className="eyebrow">DASHBOARD ERROR</p><h1>Administrative data could not be loaded.</h1><button onClick={reset}>Try again</button></section>}
