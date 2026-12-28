import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";

import {
  scrubEvent,
  sentryDsn,
  sentryOptions,
} from "@/shared/application/error-report";

export function register() {
  if (!sentryDsn || process.env.NEXT_RUNTIME !== "nodejs") return;

  Sentry.init({
    ...sentryOptions,
    // Failures the app catches and answers politely are logged, not thrown.
    integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
    beforeSend(event) {
      // A serverless function can be frozen as soon as it has answered.
      try {
        after(() => Sentry.flush(2000));
      } catch {
        // Outside a request there is nothing to wait for.
      }

      return scrubEvent(event);
    },
  });
}

export const onRequestError = Sentry.captureRequestError;
