import * as Sentry from "@sentry/nextjs";

import { sentryDsn, sentryOptions } from "@/shared/application/error-report";

if (sentryDsn) {
  Sentry.init({
    ...sentryOptions,
    integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
    // Being offline is normal for this app, not a fault.
    ignoreErrors: [
      ...sentryOptions.ignoreErrors,
      /Failed to fetch|NetworkError|Load failed|network connection was lost/i,
    ],
  });
}
