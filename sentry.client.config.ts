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

  environment: ENVIRONMENT?.toLowerCase() || "development",

  _experiments: { enableLogs: true },

  // Filter out errors that are not actionable
  beforeSend(event, hint) {
    const error = hint.originalException;

    // Check the error message in the event itself
    const errorMessage = event.exception?.values?.[0]?.value || "";

    // Filter out SecurityError from PostHog's removeEventListener calls
    if (
      errorMessage.includes("removeEventListener") &&
      errorMessage.includes("Window")
    ) {
      return null; // Don't send this error to Sentry
    }

    // Also check the original exception if it's an Error object
    if (error && error instanceof Error) {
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
    /SecurityError.*removeEventListener/,
    // Additional PostHog recorder errors
    /posthog.*SecurityError/i,
    // Clerk middleware errors from bots/crawlers
    /Clerk: auth\(\) was called but Clerk can't detect usage of clerkMiddleware/,
  ],

  // Ignore errors from PostHog scripts
  denyUrls: [/posthog-recorder\.js/i, /posthog/i],
});
