import { expect, test } from "@playwright/test";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

test.describe("Scheduler API", () => {
  test("lists scheduled events for sync clients", async ({ request }) => {
    const response = await request.get("/api/scheduler");

    skipIfAuthRedirected(response);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(expect.any(Array));
  });

  test("generates and auto-posts due events with stable counters", async ({
    request,
  }) => {
    const dueOn = todayKey();
    const generate = await request.post("/api/scheduler", {
      data: { action: "generate_due", dueOn },
    });
    const autoPost = await request.post("/api/scheduler", {
      data: { action: "auto_post_due", dueOn },
    });

    skipIfAuthRedirected(generate);
    skipIfAuthRedirected(autoPost);

    expect(generate.status()).toBe(200);
    expect(autoPost.status()).toBe(200);
    await expect(generate.json()).resolves.toMatchObject({
      dueOn,
      result: {
        created: expect.any(Number),
        duplicate: expect.any(Number),
        scanned: expect.any(Number),
      },
    });
    await expect(autoPost.json()).resolves.toMatchObject({
      dueOn,
      result: {
        failures: expect.any(Array),
        posted: expect.any(Number),
        scanned: expect.any(Number),
        skipped: expect.any(Number),
      },
    });
  });

  test("rejects unknown scheduler actions", async ({ request }) => {
    const response = await request.post("/api/scheduler", {
      data: { action: "delete_everything" },
    });

    skipIfAuthRedirected(response);

    expect(response.status()).toBe(400);
  });
});

function skipIfAuthRedirected(response: {
  headers(): Record<string, string>;
  status(): number;
}) {
  const contentType = response.headers()["content-type"] ?? "";

  test.skip(
    response.status() === 405 || contentType.includes("text/html"),
    "Authenticated API cookies are unavailable in local mock-auth mode.",
  );
}
