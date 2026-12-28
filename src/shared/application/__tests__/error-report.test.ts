import { describe, expect, it } from "vitest";

import { scrubEvent, scrubText, sentryOptions } from "../error-report";

import type { ErrorEvent } from "@sentry/nextjs";

describe("scrubText", () => {
  it.each([
    ["sent to meet@example.com", "sent to [hidden]"],
    [
      "Key (user_id, name)=(8f14e45f-ceea-467f-a0e6-5d8b7c2a9f11, Cash) exists",
      "Key (user_id, name)=([hidden]) exists",
    ],
    [
      'invalid input for numeric: "HDFC Bank"',
      'invalid input for numeric: "[hidden]"',
    ],
    [
      "balance 125000.50 is too low by 1,200",
      "balance [hidden] is too low by [hidden]",
    ],
    [
      "GET /api/accounts?since=today failed",
      "GET /api/accounts?[hidden] failed",
    ],
  ])("cleans %s", (text, expected) => {
    expect(scrubText(text)).toBe(expected);
  });

  it("keeps what is needed to find the fault", () => {
    const text = 'permission denied for table "accounts" (status 503)';

    expect(scrubText(text)).toBe(text);
  });
});

describe("scrubEvent", () => {
  it("keeps the fault and drops who and what", () => {
    const event = scrubEvent({
      type: undefined,
      breadcrumbs: [{ message: "clicked Cash" }],
      exception: {
        values: [
          {
            type: "Error",
            value: "no account a@b.test",
            stacktrace: { frames: [{ filename: "a.ts", vars: { amount: 5 } }] },
          },
        ],
      },
      extra: { arguments: [{ name: "Cash" }] },
      logentry: { message: "failed for a@b.test", params: ["Cash"] },
      message: "failed for a@b.test",
      request: {
        method: "POST",
        url: "https://app.test/api/sync?user=1",
        cookies: { session: "s" },
        data: { amount: 500 },
        headers: { authorization: "Bearer t" },
      },
      server_name: "host",
      user: { email: "a@b.test", ip_address: "1.2.3.4" },
    } satisfies ErrorEvent);

    expect(event.request).toEqual({
      method: "POST",
      url: "https://app.test/api/sync",
    });
    expect(JSON.stringify(event)).not.toMatch(
      /a@b\.test|Cash|Bearer|session|1\.2\.3\.4|host"|amount/,
    );
    expect(event.exception?.values?.[0].stacktrace?.frames?.[0]).toEqual({
      filename: "a.ts",
    });
  });

  it("switches off what would be collected by default", () => {
    expect(sentryOptions.dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    });
    expect(sentryOptions.maxBreadcrumbs).toBe(0);
  });
});
