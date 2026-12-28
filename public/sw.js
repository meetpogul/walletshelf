/// <reference lib="webworker" />

const CACHE_VERSION = "v8";
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `runtime-${CACHE_VERSION}`;
// Pages saved ahead of time. The "runtime-" start gets them cleared on sign-out.
const PAGE_CACHE = `runtime-pages-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
// The list of this build's scripts, styles and fonts.
const ASSET_LIST_URL = "/precache.json";
// The signed-in home; "/" is the public landing page.
const APP_HOME = "/dashboard";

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
    event.waitUntil(warmApp(event.data.urls ?? []));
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

  // Always asked of the server: it is how a new build is noticed.
  if (url.pathname === ASSET_LIST_URL) {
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
    event.notification.data?.url ?? APP_HOME,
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
      .filter((key) => ![STATIC_CACHE, RUNTIME_CACHE, PAGE_CACHE].includes(key))
      .map((key) => caches.delete(key)),
  );
}

async function cacheFirst(request) {
  // Build files carry their content in their name, so a query changes nothing.
  const hashed = new URL(request.url).pathname.startsWith("/_next/static/");
  const cached = await caches.match(request, { ignoreSearch: hashed });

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

// A connection that never answers must not leave a saved page unopened.
const SLOW_NETWORK_MS = 8000;

function withTimeLimit(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Network too slow")), ms);
  });

  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

async function savedPage(request) {
  const url = new URL(request.url);
  const pages = await caches.open(PAGE_CACHE);
  // The copy saved on the last start is from the current build. A page's
  // filters are read from the address, so one copy serves them all.
  return (
    (await pages.match(url.pathname, { ignoreVary: true })) ||
    (await caches.match(request)) ||
    (url.pathname === "/" ? await pages.match(APP_HOME) : undefined)
  );
}

async function fromNetwork(request, preloadResponsePromise) {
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
  const response = await fetch(request);

  if (isCacheable(response)) {
    await putRuntimeResponse(request, response);
  }

  return response;
}

async function networkFirstWithFallback(request, preloadResponsePromise) {
  const saved = await savedPage(request);

  try {
    const network = fromNetwork(request, preloadResponsePromise);
    // With nothing saved there is nothing better to do than wait.
    return await (saved ? withTimeLimit(network, SLOW_NETWORK_MS) : network);
  } catch (error) {
    console.log("Network fetch failed, trying cache:", error);

    // 3. Network failed (offline) or too slow: the saved copy, else the
    // offline page.
    const cached = saved || (await caches.match(OFFLINE_URL));

    if (cached) {
      return cached;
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

// Saves the whole app after a start with a network, so that pages and forms
// never opened before work without one.
async function warmApp(paths) {
  try {
    const response = await fetch(ASSET_LIST_URL, { cache: "no-store" });
    if (!response.ok) return;

    const { assets } = await response.json();
    const cache = await caches.open(STATIC_CACHE);
    const previous = await cache.match(ASSET_LIST_URL);
    const last = previous ? await previous.json() : { assets: [], older: [] };
    const changed = last.assets.join() !== assets.join();

    await saveFiles(cache, assets);
    await savePages(paths, changed);

    // One earlier build is kept, for a tab that is still running it.
    const older = changed ? last.assets : last.older;
    await dropFiles(cache, new Set([...assets, ...older]));

    // Written last, so an interrupted save is done again on the next start.
    await cache.put(
      ASSET_LIST_URL,
      new Response(JSON.stringify({ assets, older })),
    );
  } catch {
    // No network: the next start tries again.
  }
}

async function saveFiles(cache, urls) {
  const saved = new Set(
    (await cache.keys()).map((request) => new URL(request.url).pathname),
  );

  for (const url of urls) {
    if (saved.has(url)) continue;
    const response = await fetch(url);
    if (isCacheable(response)) await cache.put(url, response);
  }
}

// A page's HTML only changes with a build, so it is fetched again then, or when
// it is missing, as after a sign-out.
async function savePages(paths, all) {
  const cache = await caches.open(PAGE_CACHE);

  for (const path of paths) {
    const url = new URL(path, self.location.origin);
    if (url.origin !== self.location.origin) continue;
    if (!all && (await cache.match(url.pathname, { ignoreVary: true }))) {
      continue;
    }

    const response = await fetch(new Request(url));
    // A redirect means signed out: that page must not be saved as this one.
    if (isCacheable(response) && !response.redirected) {
      await cache.put(url.pathname, response);
    }
  }
}

async function dropFiles(cache, keep) {
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/_next/static/") && !keep.has(pathname)) {
      await cache.delete(request);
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
