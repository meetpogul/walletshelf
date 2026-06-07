# Phase 9 — Production Hardening & Native Experience

> **Goal:** Turn the app from a working prototype into a production-grade,
> native-feeling mobile application — fast, secure, resilient, and polished.
>
> **Effort:** 3–5 weeks · **Risk:** Medium · **Depends on:** Phase 8
>
> **Ref:** [Architecture](file:///C:/Users/meets/.gemini/antigravity/brain/273120fe-1a1a-4e3b-aef7-117e6863d326/architecture.md)

---

## What This Phase Delivers

| Before (Phase 8)                             | After (Phase 9)                                            |
| -------------------------------------------- | ---------------------------------------------------------- |
| Basic React Query caching (30s stale, 1h gc) | Smart prefetching, deduplication, optimistic updates       |
| Skeleton shows for entire page               | Granular content-aware skeletons per section               |
| Standard Next.js page transitions            | View Transitions API — native app-like page switching      |
| Double-click can submit forms twice          | All buttons debounced, disabled during pending             |
| No rate limiting on API routes               | Per-user rate limiting, security headers, input validation |
| Email/password only                          | Google + GitHub SSO via Supabase OAuth                     |
| PWA only, no native features                 | Capacitor wrapper with native haptics, splash, status bar  |

---

## Workstream 1 — Advanced Caching (2 days)

### Current State

[query-provider.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/providers/query-provider.tsx): `staleTime: 30_000`, `gcTime: 1h`, `retry: 1`

[use-indexed-query.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/lib/query/use-indexed-query.ts): Reads from IndexedDB as `initialData`, then fetches API and writes back. No deduplication, no prefetching, no optimistic updates.

### Changes

#### 1a. Smart staleTime by query type

#### [MODIFY] [query-provider.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/providers/query-provider.tsx)

```tsx
const queryClientConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 60_000, // Default: 1 min (was 30s — too aggressive)
      gcTime: 1000 * 60 * 60 * 4, // 4h in-memory (was 1h)
      refetchOnWindowFocus: "always",
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
    },
  },
};
```

#### 1b. Per-hook staleTime overrides

| Hook               | staleTime              | Reason                                |
| ------------------ | ---------------------- | ------------------------------------- |
| `use-accounts`     | `5 * 60_000` (5 min)   | Rarely changes                        |
| `use-categories`   | `10 * 60_000` (10 min) | Almost static                         |
| `use-transactions` | `30_000` (30s)         | Changes frequently                    |
| `use-dashboard`    | `60_000` (1 min)       | Aggregate, can be slightly stale      |
| `use-insights`     | `5 * 60_000` (5 min)   | Expensive computation, ok to be stale |

#### 1c. Query deduplication

Already handled by React Query (same `queryKey` = single flight). No code needed.

#### 1d. Route prefetching

#### [MODIFY] [app-nav.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/layout/app-nav.tsx)

Prefetch queries when the user hovers a nav link (desktop) or on viewport
intersection (mobile):

```tsx
// In NavLink component
<Link
  href={item.href}
  prefetch={true}  // Prefetch Next.js page bundle
  onPointerEnter={() => prefetchRoute(item.href)}
>
```

#### [NEW] `src/lib/query/prefetch-map.ts`

Map routes to their React Query keys for prefetch:

```ts
export const ROUTE_PREFETCH_MAP: Record<string, string[][]> = {
  "/": [["dashboard"], ["accounts"], ["transactions"]],
  "/transactions": [["transactions"], ["categories"], ["accounts"]],
  "/accounts": [["accounts"]],
  "/budgets": [["budgets"]],
  "/planning": [["goals"], ["projects"], ["wishlist"]],
  "/advanced-finance": [["loans"], ["debts"], ["subscriptions"]],
  "/insights": [["insights"]],
  "/recurring": [["recurring"]],
  "/categories": [["categories"]],
};
```

#### [NEW] `src/lib/query/use-route-prefetch.ts`

```tsx
export function usePrefetchRoute() {
  const queryClient = useQueryClient();

  return useCallback(
    (href: string) => {
      const keys = ROUTE_PREFETCH_MAP[href];
      if (!keys) return;

      for (const key of keys) {
        const state = queryClient.getQueryState(key);
        // Only prefetch if data is stale or missing
        if (
          !state ||
          state.isInvalidated ||
          state.dataUpdatedAt < Date.now() - 60_000
        ) {
          queryClient.prefetchQuery({
            queryKey: key,
            queryFn: () => fetchJson(`/api/${key[0]}`),
          });
        }
      }
    },
    [queryClient],
  );
}
```

#### 1e. Optimistic updates for create/edit

#### [MODIFY] [use-indexed-query.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/lib/query/use-indexed-query.ts)

Add `useOptimisticAppend` and `useOptimisticUpdate` helpers:

```tsx
export function useOptimisticAppend<TStore extends StoreName>(
  store: TStore,
  queryKey: QueryKey,
) {
  const queryClient = useQueryClient();

  return async (optimisticRow: StoreValue<TStore>) => {
    await queryClient.cancelQueries({ queryKey });
    const previous =
      queryClient.getQueryData<StoreValue<TStore>[]>(queryKey) ?? [];
    queryClient.setQueryData(queryKey, [...previous, optimisticRow]);
    await upsertMany(store, [optimisticRow]);
    return { previous };
  };
}
```

---

## Workstream 2 — Granular Skeleton Loaders (1 day)

### Current State

[page-skeleton.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/ui/page-skeleton.tsx) has `variant="list" | "detail" | "form" | "dashboard"`. All views use `<PageSkeleton>` as a single block.

### Changes

#### 2a. Content-aware shimmer skeletons

#### [NEW] `src/components/ui/section-skeleton.tsx`

Smaller, composable skeleton blocks for inline loading within views:

```tsx
export function CardListSkeleton({ count = 3 }: { count?: number }) { ... }
export function ChartSkeleton() { ... }
export function StatGridSkeleton({ count = 4 }: { count?: number }) { ... }
export function TableSkeleton({ rows = 5 }: { rows?: number }) { ... }
export function FormSkeleton({ fields = 4 }: { fields?: number }) { ... }
```

#### 2b. Use in dashboard (mixed layout)

```tsx
// dashboard-view.tsx
if (accountsLoading) return <StatGridSkeleton count={3} />;
// Each section can independently show skeleton while other sections render
```

#### 2c. Shimmer animation

#### [MODIFY] [skeleton.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/ui/skeleton.tsx)

Add a shimmer gradient animation:

```css
@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.skeleton-shimmer {
  background: linear-gradient(
    90deg,
    hsl(var(--muted)) 25%,
    hsl(var(--muted-foreground) / 0.08) 50%,
    hsl(var(--muted)) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
}
```

---

## Workstream 3 — App-Like Speed (2 days)

### Current State

- No view transitions — standard full-page re-render on navigation
- No route prefetching on `<Link>`
- No loading indicator during navigation
- FAB and nav buttons have basic `active:scale-95` but no haptic feedback pattern

### Changes

#### 3a. View Transitions API

#### [NEW] `src/lib/transitions/use-view-transition.ts`

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

export function useViewTransitionRouter() {
  const router = useRouter();

  const push = useCallback(
    (href: string) => {
      if (!document.startViewTransition) {
        router.push(href);
        return;
      }

      document.startViewTransition(() => {
        router.push(href);
      });
    },
    [router],
  );

  return { push, back: router.back, replace: router.replace };
}
```

#### [NEW] CSS view transition rules

#### [MODIFY] [globals.css](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/globals.css)

```css
/* Page-level crossfade */
::view-transition-old(root) {
  animation: fade-out 150ms ease-out;
}
::view-transition-new(root) {
  animation: fade-in 200ms ease-in;
}

@keyframes fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

/* Shared element transition for cards → detail pages */
.transition-card {
  view-transition-name: card-hero;
}

/* Reduce motion preference */
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

#### 3b. Navigation progress indicator

#### [NEW] `src/components/layout/nav-progress.tsx`

Thin progress bar at top of page during route transitions (like NProgress):

```tsx
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function NavProgress() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  // Animate a thin bar across the top when navigating between routes
  // Uses CSS animation — no external deps
}
```

#### 3c. Link prefetch on all nav items

#### [MODIFY] [app-nav.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/layout/app-nav.tsx)

```tsx
<Link href={item.href} prefetch={true}>
```

Next.js will prefetch the page JS bundle when the link is in viewport.

---

## Workstream 4 — Fix Multi-Click Issue (1 day)

### Current State

**Forms:** All 13 form components properly disable the submit button via
`disabled={isPending}`. ✅ Create/update forms are protected.

**Inline actions (delete/toggle):** `OfflineActionForm` has **no** `isPending`
state — the submit button stays enabled during the server action. ❌
Rapid clicking can trigger duplicate deletes/toggles.

**All inline action buttons in views** (delete account, delete category, settle
debt, toggle budget, etc.) are vulnerable.

### Changes

#### 4a. Add pending state to OfflineActionForm

#### [MODIFY] [offline-action-form.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/ui/offline-action-form.tsx)

```tsx
export function OfflineActionForm({ ... }: OfflineActionFormProps) {
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (submitting) {
      event.preventDefault();
      return;
    }
    setSubmitting(true);

    if (navigator.onLine !== false) {
      // Let native form action run, but block re-clicks
      return;
    }

    event.preventDefault();
    await enqueueMutation({ ... });
    setSubmitting(false);
  }

  return (
    <form action={action} className={className} onSubmit={handleSubmit}>
      {/* Clone children to inject disabled prop */}
      {Children.map(children, (child) =>
        isValidElement(child) && child.type === Button
          ? cloneElement(child, { disabled: submitting })
          : child
      )}
    </form>
  );
}
```

#### 4b. Global transition guard hook

#### [NEW] `src/lib/actions/use-transition-guard.ts`

For any ad-hoc action buttons not using `OfflineActionForm`:

```tsx
"use client";

import { useCallback, useRef, useTransition } from "react";

export function useTransitionGuard<TArgs extends unknown[]>(
  action: (...args: TArgs) => void | Promise<void>,
) {
  const [isPending, startTransition] = useTransition();
  const guardRef = useRef(false);

  const guarded = useCallback(
    (...args: TArgs) => {
      if (guardRef.current || isPending) return;
      guardRef.current = true;

      startTransition(async () => {
        try {
          await action(...args);
        } finally {
          guardRef.current = false;
        }
      });
    },
    [action, isPending, startTransition],
  );

  return { execute: guarded, isPending };
}
```

#### 4c. Apply to all toggle/inline action patterns

Audit and wrap every inline action in views:

| View                        | Action                     | Current                        | Fix                            |
| --------------------------- | -------------------------- | ------------------------------ | ------------------------------ |
| `accounts-view.tsx`         | `softDeleteAccountAction`  | `OfflineActionForm` (no guard) | ✅ Fixed by 4a                 |
| `categories-view.tsx`       | `softDeleteCategoryAction` | `OfflineActionForm` (no guard) | ✅ Fixed by 4a                 |
| `budgets-view.tsx`          | `setBudgetActiveAction`    | Inline                         | Wrap with `useTransitionGuard` |
| `dashboard-view.tsx`        | Quick actions              | Inline                         | Wrap with `useTransitionGuard` |
| `advanced-finance-view.tsx` | Toggle/delete              | Inline                         | Wrap with `useTransitionGuard` |
| `planning-view.tsx`         | Toggle/delete              | Inline                         | Wrap with `useTransitionGuard` |
| All detail views            | Delete/toggle              | Various                        | Audit each                     |

---

## Workstream 5 — Backend Hardening (2 days)

### Current State

- **Rate limiting:** None ❌
- **Security headers:** Only `poweredByHeader: false` in next.config.ts ❌
- **Input validation on API routes:** None — API routes pass raw data through ❌
- **Error handling:** Generic 401 for all errors ❌
- **CORS:** Default Next.js (permissive) ⚠️

### Changes

#### 5a. Rate limiting middleware

#### [NEW] `src/lib/api/rate-limit.ts`

Token-bucket rate limiter using in-memory Map (suitable for single-server):

```ts
const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 100; // per user per window

const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(userId: string): {
  ok: boolean;
  remaining: number;
} {
  const now = Date.now();
  const bucket = buckets.get(userId);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(userId, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, remaining: MAX_REQUESTS - 1 };
  }

  if (bucket.count >= MAX_REQUESTS) {
    return { ok: false, remaining: 0 };
  }

  bucket.count++;
  return { ok: true, remaining: MAX_REQUESTS - bucket.count };
}
```

#### [MODIFY] [json.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/lib/api/json.ts)

Add rate limiting to the shared `supabaseJson` helper:

```ts
export async function supabaseJson<TData>(
  load: (supabase: SupabaseClient) => Promise<TData>,
) {
  try {
    const { supabase, user } = await getSupabaseAndUser();

    // Rate limit check
    const limit = checkRateLimit(user.id);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }

    const data = await load(supabase);
    return NextResponse.json(data, {
      headers: { "X-RateLimit-Remaining": String(limit.remaining) },
    });
  } catch { ... }
}
```

#### 5b. Security headers

#### [MODIFY] [next.config.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/next.config.ts)

```ts
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
      `connect-src 'self' ${process.env.NEXT_PUBLIC_SUPABASE_URL} https://accounts.google.com`,
      `img-src 'self' data: blob: https://*.googleusercontent.com`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};
```

#### 5c. API route input validation

#### [NEW] `src/lib/api/validate.ts`

```ts
import { z } from "zod";

export function validateSearchParams<T extends z.ZodSchema>(
  request: Request,
  schema: T,
): z.infer<T> | null {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams);
  const result = schema.safeParse(params);
  return result.success ? result.data : null;
}
```

Apply to API routes that accept query params (e.g., `/api/transactions?since=...&type=...`).

#### 5d. Supabase RLS audit

> [!IMPORTANT]
> Verify that ALL tables have Row Level Security policies that enforce
> `auth.uid() = user_id`. This is the most critical security measure.
> Create a verification script:

#### [NEW] `scripts/verify-rls.sql`

```sql
SELECT
  schemaname, tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Expected: ALL tables should have rowsecurity = true
```

---

## Workstream 6 — SSO (Google + GitHub) (1 day)

### Current State

[actions.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/auth/server/actions.ts): Only `signInWithPassword` and `signUp` (email/password).

No OAuth callback route. No social login buttons.

### Changes

#### 6a. OAuth callback route

#### [NEW] `src/app/auth/callback/route.ts`

```ts
import { NextResponse } from "next/server";
import { createClient } from "@/platform/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }

  return NextResponse.redirect(
    new URL("/auth/login?error=auth_failed", url.origin),
  );
}
```

#### 6b. OAuth sign-in actions

#### [MODIFY] [actions.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/auth/server/actions.ts)

```ts
export async function signInWithGoogleAction() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) {
    return actionError("Google sign in failed");
  }

  redirect(data.url);
}

export async function signInWithGitHubAction() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  });

  if (error || !data.url) {
    return actionError("GitHub sign in failed");
  }

  redirect(data.url);
}
```

#### 6c. Social login buttons

#### [MODIFY] [auth-form.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/auth/components/auth-form.tsx)

Add SSO buttons above the email form:

```tsx
<div className="flex flex-col gap-3">
  <form action={signInWithGoogleAction}>
    <Button variant="outline" className="w-full h-11 gap-3">
      <GoogleIcon className="size-5" />
      Continue with Google
    </Button>
  </form>
  <form action={signInWithGitHubAction}>
    <Button variant="outline" className="w-full h-11 gap-3">
      <GithubIcon className="size-5" />
      Continue with GitHub
    </Button>
  </form>

  <div className="relative my-2">
    <div className="absolute inset-0 flex items-center">
      <span className="w-full border-t" />
    </div>
    <div className="relative flex justify-center text-xs uppercase">
      <span className="bg-background px-2 text-muted-foreground">or</span>
    </div>
  </div>

  {/* Existing email/password form below */}
</div>
```

#### 6d. Supabase dashboard config

> [!IMPORTANT]
> **Manual step — not code.** In the Supabase dashboard:
>
> 1. Go to **Authentication → Providers**
> 2. Enable **Google** — add Client ID + Secret from Google Cloud Console
> 3. Enable **GitHub** — add Client ID + Secret from GitHub Developer Settings
> 4. Set **Site URL** to your production URL
> 5. Add `http://localhost:3000/auth/callback` to **Redirect URLs**

#### 6e. Environment variable

Add to `.env.local`:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## Workstream 7 — Mobile Native Support (3 days)

### Current State

- PWA with `manifest.json` (standalone, portrait, icons) ✅
- Service worker with cache-first navigation ✅
- IndexedDB offline storage ✅
- **No native wrapper** — no access to haptics, biometrics, native splash, status bar, push notifications via APNs/FCM

### Changes

#### 7a. Add Capacitor

```bash
pnpm add @capacitor/core @capacitor/cli
pnpm add @capacitor/haptics @capacitor/status-bar @capacitor/splash-screen
pnpm add @capacitor/app @capacitor/keyboard @capacitor/network
pnpm exec cap init "Expense Manager" "com.expense.manager" --web-dir=out
pnpm exec cap add android
pnpm exec cap add ios
```

#### [NEW] `capacitor.config.ts`

```ts
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.expense.manager",
  appName: "Expense Manager",
  webDir: "out",
  server: {
    // In dev, proxy to Next.js dev server
    url:
      process.env.NODE_ENV === "development"
        ? "http://192.168.29.115:3000"
        : undefined,
    cleartext: true,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1500,
      backgroundColor: "#0d1117",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#0d1117",
    },
    Keyboard: {
      resize: "body",
      resizeOnFullScreen: true,
    },
  },
};

export default config;
```

#### 7b. Native utilities

#### [NEW] `src/lib/native/haptics.ts`

```ts
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { Capacitor } from "@capacitor/core";

const isNative = Capacitor.isNativePlatform();

export async function tapHaptic() {
  if (isNative) await Haptics.impact({ style: ImpactStyle.Light });
}

export async function successHaptic() {
  if (isNative) await Haptics.notification({ type: "SUCCESS" });
}

export async function errorHaptic() {
  if (isNative) await Haptics.notification({ type: "ERROR" });
}
```

#### [NEW] `src/lib/native/status-bar.ts`

```ts
import { StatusBar, Style } from "@capacitor/status-bar";
import { Capacitor } from "@capacitor/core";

export async function initStatusBar() {
  if (!Capacitor.isNativePlatform()) return;

  await StatusBar.setStyle({ style: Style.Dark });
  await StatusBar.setBackgroundColor({ color: "#0d1117" });
}
```

#### [NEW] `src/lib/native/network.ts`

Enhanced network detection using Capacitor (more reliable than `navigator.onLine`):

```ts
import { Network } from "@capacitor/network";
import { Capacitor } from "@capacitor/core";

export async function addNetworkListener(
  onChange: (connected: boolean) => void,
) {
  if (!Capacitor.isNativePlatform()) {
    // Fallback to browser API
    window.addEventListener("online", () => onChange(true));
    window.addEventListener("offline", () => onChange(false));
    return;
  }

  Network.addListener("networkStatusChange", (status) => {
    onChange(status.connected);
  });
}
```

#### 7c. Wire haptics into UI actions

#### [MODIFY] Form submit buttons — add `tapHaptic()` on press

#### [MODIFY] FAB button — add `tapHaptic()` on click

#### [MODIFY] Toggle actions — add `successHaptic()` on toggle

#### [MODIFY] Error states — add `errorHaptic()` on validation failure

#### 7d. Native keyboard handling

#### [NEW] `src/lib/native/keyboard.ts`

```ts
import { Keyboard } from "@capacitor/keyboard";
import { Capacitor } from "@capacitor/core";

export async function initKeyboard() {
  if (!Capacitor.isNativePlatform()) return;

  Keyboard.addListener("keyboardWillShow", (info) => {
    document.body.style.setProperty(
      "--keyboard-height",
      `${info.keyboardHeight}px`,
    );
  });

  Keyboard.addListener("keyboardWillHide", () => {
    document.body.style.setProperty("--keyboard-height", "0px");
  });
}
```

#### [MODIFY] Bottom nav CSS — respect keyboard:

```css
.bottom-nav {
  transform: translateY(var(--keyboard-height, 0px));
  transition: transform 0.2s ease;
}
```

#### 7e. Build scripts

#### [MODIFY] `package.json` — add native build scripts:

```json
{
  "scripts": {
    "cap:build": "pnpm build && pnpm exec next export && pnpm exec cap sync",
    "cap:android": "pnpm exec cap open android",
    "cap:ios": "pnpm exec cap open ios",
    "cap:live": "pnpm exec cap run android --livereload --external"
  }
}
```

> [!WARNING]
> Capacitor requires `output: "export"` in Next.js for native builds.
> This means **no server-side rendering** on native — which is fine because
> Phase 7 already migrated all pages to CSR shells. The Next.js server is only
> needed for API routes, which the native app calls over the network.

#### 7f. Native vs. PWA detection

#### [NEW] `src/lib/native/platform.ts`

```ts
import { Capacitor } from "@capacitor/core";

export type Platform = "web" | "pwa" | "android" | "ios";

export function getPlatform(): Platform {
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform() as "android" | "ios";
  }

  if (window.matchMedia("(display-mode: standalone)").matches) {
    return "pwa";
  }

  return "web";
}
```

---

## Implementation Plan Summary

| #   | Workstream         | New files                                                                             | Modified files                                 | Time   |
| --- | ------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------- | ------ |
| 1   | Advanced caching   | 2 (prefetch-map, use-route-prefetch)                                                  | 3 (query-provider, app-nav, use-indexed-query) | 2 days |
| 2   | Granular skeletons | 1 (section-skeleton)                                                                  | 2 (skeleton.tsx, dashboard-view)               | 1 day  |
| 3   | App-like speed     | 3 (use-view-transition, nav-progress, CSS)                                            | 2 (globals.css, app-nav)                       | 2 days |
| 4   | Fix multi-click    | 1 (use-transition-guard)                                                              | ~8 (offline-action-form + view files)          | 1 day  |
| 5   | Backend hardening  | 3 (rate-limit, validate, verify-rls.sql)                                              | 2 (json.ts, next.config.ts)                    | 2 days |
| 6   | SSO                | 1 (callback/route.ts)                                                                 | 2 (actions.ts, auth-form.tsx)                  | 1 day  |
| 7   | Mobile native      | 7 (capacitor.config, haptics, status-bar, network, keyboard, platform, build scripts) | ~6 (forms, nav, CSS)                           | 3 days |

### Dependency Graph

```
Workstream 1 (caching)          ─── independent
Workstream 2 (skeletons)        ─── independent
Workstream 3 (app-like speed)   ─── after 1
Workstream 4 (multi-click)      ─── independent (HIGH PRIORITY)
Workstream 5 (backend)          ─── independent (HIGH PRIORITY)
Workstream 6 (SSO)              ─── independent
Workstream 7 (mobile native)    ─── after 3, 4
```

**Recommended order:** 4 → 5 → 1 → 6 → 2 → 3 → 7

---

## Open Questions

> [!IMPORTANT]
> **RTK Query vs React Query:** You mentioned "RTK Query" but the project
> already uses **TanStack React Query** (installed in Phase 7). RTK Query is a
> Redux Toolkit addon — switching to it would require replacing the entire
> data layer. I've planned **advanced React Query optimizations** instead
> (prefetching, deduplication, optimistic updates, smart staleTime). If you
> specifically want RTK Query, that would be a separate migration effort.

> [!IMPORTANT]
> **Capacitor requires a hosted API:** Native apps can't run Next.js server
> code. The API routes need to be deployed to a server (Vercel, Railway, etc.)
> and the Capacitor app pointed to that URL. Are you planning to deploy the
> backend separately?

> [!IMPORTANT]
> **Google/GitHub OAuth credentials:** SSO requires setting up OAuth apps in
> Google Cloud Console and GitHub Developer Settings. Do you have these
> credentials ready, or do you need guidance on creating them?

---

## Verification

```bash
pnpm typecheck
pnpm lint
pnpm test:run
pnpm build
node --check public/sw.js
```

### Manual Test Scenarios

| #   | Scenario                               | Expected                                               |
| --- | -------------------------------------- | ------------------------------------------------------ |
| 1   | Rapidly click delete button 5 times    | Only 1 delete fires, button disabled after first click |
| 2   | Hover nav link → navigate              | Data pre-loaded, instant display                       |
| 3   | Navigate between pages                 | Smooth crossfade transition (View Transitions API)     |
| 4   | Exceed 100 API requests in 1 min       | 429 Too Many Requests response                         |
| 5   | Click "Continue with Google"           | Redirects to Google OAuth, returns authenticated       |
| 6   | Click "Continue with GitHub"           | Redirects to GitHub OAuth, returns authenticated       |
| 7   | Open in Capacitor Android              | Native splash, status bar, haptic feedback on tap      |
| 8   | Create transaction on native (offline) | Queued locally, syncs when online                      |
| 9   | View page with slow data               | Granular skeletons per section, not full-page blank    |
