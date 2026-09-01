// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://db5de8a2bca40033396a3e079fd7332d@o4511782117703680.ingest.us.sentry.io/4511782120521728",

  tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,

  dataCollection: {
    userInfo: false,
    httpBodies: [],
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
