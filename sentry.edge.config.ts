// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { ENVIRONMENT } from "./src/app/api/config/config";

Sentry.init({
  dsn: "https://25d8baa8df764d99063f8db232887145@o4509254451462144.ingest.us.sentry.io/4509254716948481",

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  environment: ENVIRONMENT?.toLowerCase() || "development",

  _experiments: { enableLogs: true },

  // Ignore specific errors
  ignoreErrors: [
    // Clerk middleware errors from bots/crawlers (Apple Mail, etc.)
    /Clerk: auth\(\) was called but Clerk can't detect usage of clerkMiddleware/,
  ],
});
