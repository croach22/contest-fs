// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { ENVIRONMENT } from "./app/api/config/config";

Sentry.init({
  dsn: "https://25d8baa8df764d99063f8db232887145@o4509254451462144.ingest.us.sentry.io/4509254716948481",

  // Add optional integrations for additional features
  integrations: [
    Sentry.replayIntegration(),
    Sentry.browserTracingIntegration(),
    Sentry.browserProfilingIntegration(),
  ],

  // Define how likely Replay events are sampled.
  // This sets the sample rate to be 10%. You may want this to be 100% while
  // in development and sample at a lower rate in production
  replaysSessionSampleRate: 0.1,

  // Define how likely Replay events are sampled when an error occurs.
  replaysOnErrorSampleRate: 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Tracing
  tracesSampleRate: 1.0, //  Capture 100% of the transactions
  // Set 'tracePropagationTargets' to control for which URLs distributed tracing should be enabled
  // tracePropagationTargets: ["localhost", /^https:\/\/clikphotos\.app\/api/],
  // Set profilesSampleRate to 1.0 to profile every transaction.
  // Since profilesSampleRate is relative to tracesSampleRate,
  // the final profiling rate can be computed as tracesSampleRate * profilesSampleRate
  // For example, a tracesSampleRate of 0.5 and profilesSampleRate of 0.5 would
  // results in 25% of transactions being profiled (0.5*0.5=0.25)
  profilesSampleRate: 1.0,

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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
