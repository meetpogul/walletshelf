/// <reference lib="webworker" />

const CACHE_VERSION = "v5";
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `runtime-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const APP_SCOPE = "/";

const STATIC_ASSETS = [
  OFFLINE_URL,
  "/manifest.json",
  "/icons/icon-180.png",
  "/icons/icon-192.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then(async (cache) => {
        for (const url of STATIC_ASSETS) {
          try {
            const response = await fetch(
              new Request(url, { cache: "reload", credentials: "same-origin" }),
            );
            if (response.ok) {
              try {
                await cache.put(url, response.clone());
              } catch (cacheErr) {
                // Workaround for redirected responses: construct a new Response object
                const blob = await response.blob();
                const cleanResponse = new Response(blob, {
                  status: response.status,
                  statusText: response.statusText,
                  headers: response.headers,
                });
                await cache.put(url, cleanResponse);
              }
            } else {
              console.warn(
                `Failed to precache asset ${url}: status ${response.status}`,
              );
            }
          } catch (err) {
            console.error(`Failed to fetch and precache asset ${url}:`, err);
          }
        }
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      deleteOldCaches(),
      self.clients.claim(),
      self.registration.navigationPreload
        ? self.registration.navigationPreload.enable()
        : Promise.resolve(),
    ]),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (event.data?.type === "WARM_PAGES") {
    event.waitUntil(warmPages(event.data.urls ?? []));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET" || request.headers.has("range")) {
    return;
  }

  const url = new URL(request.url);

  if (
    url.origin !== self.location.origin ||
    (url.protocol !== "http:" && url.protocol !== "https:")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstWithFallback(request, event.preloadResponse));
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    event.respondWith(networkOnly(request));
    return;
  }

  if (isStaticAsset(request)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});

self.addEventListener("push", (event) => {
  // If running inside custom native app WebView schemes, let native push plugins handle it
  if (self.location.protocol.startsWith("capacitor:")) {
    return;
  }

  const payload = parsePushPayload(event);
  const notification = payload.notification ?? payload;
  const data = { ...(payload.data ?? {}), ...(notification.data ?? {}) };
  const title = notification.title ?? "Expense Manager";

  event.waitUntil(
    self.registration.showNotification(title, {
      body: notification.body,
      data,
      icon: notification.icon ?? "/icons/icon-192.png",
      badge: notification.badge ?? "/icons/icon-192.png",
      tag: notification.tag ?? data.scheduledEventId,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url ?? APP_SCOPE,
    self.location.origin,
  ).href;

  event.waitUntil(focusOrOpenClient(targetUrl));
});

self.addEventListener("sync", (event) => {
  if (event.tag === "sync-mutations") {
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: "SYNC_REQUESTED" });
        });
      }),
    );
  }
});

function isStaticAsset(request) {
  const destination = request.destination;

  return ["font", "image", "script", "style"].includes(destination);
}

function isCacheable(response) {
  return response && response.ok && ["basic", "cors"].includes(response.type);
}

async function deleteOldCaches() {
  const keys = await caches.keys();

  await Promise.all(
    keys
      .filter((key) => ![STATIC_CACHE, RUNTIME_CACHE].includes(key))
      .map((key) => caches.delete(key)),
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request);

  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);

    if (isCacheable(response)) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }

    return response;
  } catch (error) {
    console.warn("Cache-first fetch failed:", error);
    // Return a 503 or empty response instead of rejecting
    return new Response("", { status: 503, statusText: "Offline" });
  }
}

async function networkFirstWithFallback(request, preloadResponsePromise) {
  // 1. Try navigation preload if available
  try {
    if (preloadResponsePromise) {
      const preloadResponse = await preloadResponsePromise;
      if (preloadResponse) {
        if (isCacheable(preloadResponse)) {
          await putRuntimeResponse(request, preloadResponse);
        }
        return preloadResponse;
      }
    }
  } catch (error) {
    console.warn(
      "Navigation preload failed, falling back to network fetch:",
      error,
    );
  }

  // 2. Try normal network fetch
  try {
    const response = await fetch(request);

    if (isCacheable(response)) {
      await putRuntimeResponse(request, response);
    }

    return response;
  } catch (error) {
    console.log("Network fetch failed, trying cache:", error);

    // 3. Network failed (offline), try cache fallback
    const cached =
      (await caches.match(request)) ||
      (await caches.match(APP_SCOPE)) ||
      (await caches.match(OFFLINE_URL));

    if (cached) {
      return cached;
    }

    // 4. If nothing in cache, return the offline fallback page
    const offlineResponse = await caches.match(OFFLINE_URL);
    if (offlineResponse) {
      return offlineResponse;
    }

    // Fallback to a basic fallback response if even offline.html is missing
    return new Response(
      "You are offline, and no cached content is available.",
      {
        status: 503,
        statusText: "Service Unavailable",
        headers: new Headers({ "Content-Type": "text/html" }),
      },
    );
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);

  const networkFetch = fetch(request)
    .then((response) => {
      if (isCacheable(response)) {
        void putRuntimeResponse(request, response);
      }
      return response;
    })
    .catch(() => {
      return cached || new Response("", { status: 503, statusText: "Offline" });
    });

  return cached || networkFetch;
}

// Stores pages reached by in-app navigation, so they open without a network.
async function warmPages(paths) {
  for (const path of paths) {
    try {
      const url = new URL(path, self.location.origin);
      if (url.origin !== self.location.origin) continue;

      const request = new Request(url);
      const response = await fetch(request);
      if (isCacheable(response) && !response.redirected) {
        await putRuntimeResponse(request, response);
      }
    } catch {
      return;
    }
  }
}

async function networkOnly(request) {
  try {
    return await fetch(request, { cache: "no-store" });
  } catch {
    return new Response(
      JSON.stringify({
        error: "Offline",
        message: "Cached application data remains available on this device.",
      }),
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "application/json",
        },
      },
    );
  }
}

async function putRuntimeResponse(request, response) {
  const url = new URL(request.url);
  const cacheControl = response.headers.get("Cache-Control") ?? "";

  if (
    url.pathname.startsWith("/auth/") ||
    cacheControl.includes("no-store") ||
    cacheControl.includes("private")
  ) {
    return;
  }

  const cache = await caches.open(RUNTIME_CACHE);
  await cache.put(request, response.clone());
  await pruneCache(cache, 60);
}

async function pruneCache(cache, maxEntries) {
  const keys = await cache.keys();
  const excess = keys.length - maxEntries;

  if (excess <= 0) return;

  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

function parsePushPayload(event) {
  try {
    return event.data?.json() ?? {};
  } catch {
    return {
      body: event.data?.text(),
    };
  }
}

async function focusOrOpenClient(url) {
  const allClients = await self.clients.matchAll({
    includeUncontrolled: true,
    type: "window",
  });

  const sameOriginUrl = new URL(url);

  for (const client of allClients) {
    const clientUrl = new URL(client.url);

    if (clientUrl.origin === sameOriginUrl.origin && "focus" in client) {
      return client.focus();
    }
  }

  if (self.clients.openWindow) {
    return self.clients.openWindow(url);
  }
}
