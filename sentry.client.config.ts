// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { ENVIRONMENT } from "./src/app/api/config/config";

Sentry.init({
  dsn: "https://25d8baa8df764d99063f8db232887145@o4509254451462144.ingest.us.sentry.io/4509254716948481",

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  environment: ENVIRONMENT?.toLowerCase(),

  _experiments: { enableLogs: true },

  // Filter out errors that are not actionable
  beforeSend(event, hint) {
    const error = hint.originalException;

    // Filter out SecurityError from PostHog's removeEventListener calls
    if (error && error instanceof Error) {
      // Check if it's the PostHog removeEventListener SecurityError
      if (
        error.name === "SecurityError" &&
        error.message.includes("removeEventListener") &&
        error.message.includes("Window")
      ) {
        return null; // Don't send this error to Sentry
      }
    }

    return event;
  },

  // Ignore specific errors
  ignoreErrors: [
    // PostHog session recorder SecurityErrors
    /Failed to read a named property 'removeEventListener' from 'Window'/,
    /An attempt was made to break through the security policy of the user agent/,
  ],
});
