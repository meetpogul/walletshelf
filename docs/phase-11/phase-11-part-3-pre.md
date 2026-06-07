# Phase 11 Part 3 Pre-Research: Enterprise Security & Domain-Driven Design (DDD)

This document details the architectural requirements for transforming the application into a secure, **Enterprise-Grade financial system** and raising its **Domain-Driven Design (DDD) score** through rigorous layering, aggregates, and domain events.

---

## 1. Enterprise-Grade Security Architecture

### A. Next.js Edge-Level Rate Limiting

To prevent resource exhaustion attacks and API abuse, we implement a cluster-compatible token-bucket rate limiter at the Edge Middleware layer using a fast store (e.g., Upstash Redis) before routing queries to API handlers.

```ts
// src/middleware.ts (Edge Compatible)
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { rateLimit } from "@/lib/api/edge-rate-limiter";

export async function middleware(request: NextRequest) {
  const ip = request.ip ?? "127.0.0.1";
  const limit = await rateLimit(ip, { limit: 100, window: 60 }); // 100 reqs/min

  if (!limit.ok) {
    return new NextResponse("Too Many Requests", {
      status: 429,
      headers: {
        "Retry-After": "60",
        "X-RateLimit-Limit": "100",
        "X-RateLimit-Remaining": "0",
      },
    });
  }

  return NextResponse.next();
}
```

### B. Client-Side Data Encryption at Rest (IndexedDB)

Financial data stored in the browser's IndexedDB must be encrypted to protect against physical device compromise or malware scans.

- **Crypto Engine**: Web Crypto API (supported natively in modern browsers and WebViews).
- **Cipher**: **AES-GCM-256** with unique initialization vectors (IV) for every transaction payload.
- **Key Derivation**: Derive the encryption key using **PBKDF2** (100,000 iterations of SHA-256) from a user-provided 6-digit PIN or password, ensuring the key is never persisted in plaintext.

```ts
// src/lib/crypto/db-encrypt.ts
export async function encryptData(
  plaintext: string,
  key: CryptoKey,
): Promise<{ ciphertext: ArrayBuffer; iv: Uint8Array }> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 12-byte IV for GCM
  const encoder = new TextEncoder();
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext),
  );
  return { ciphertext, iv };
}
```

### C. Multi-Factor Authentication (MFA)

We implement TOTP-based (Time-based One-Time Password) Multi-Factor Authentication via Supabase Auth.

- **Enrollment**: Generate QR codes using authenticator app payloads (`authenticator.generateQrCode`).
- **Verification**: Intercept routing requests if a user has enrolled in MFA but has not yet completed the second-factor check, redirecting them to an `/auth/mfa` verification challenge view.

### D. CSRF, XSS, and SQL Injection Defenses

- **Secure Cookies**: Enforce `HttpOnly`, `Secure`, and `SameSite=Strict` attributes on all session cookies.
- **Content Security Policy (CSP)**: Implement randomized nonces for inline script blocks to prevent script injection.
- **Parameterized Queries**: All database mutations must utilize the Supabase client OR parameters in raw PostgreSQL functions to prevent SQL injection.

### E. Immutable Database Audit Logging

For compliance and security auditing, all write operations (INSERT, UPDATE, DELETE) trigger a trigger function that duplicates changes into a read-only `audit_logs` table.

```sql
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  action VARCHAR(20) NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
  table_name VARCHAR(50) NOT NULL,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### F. Coexistence and Non-Regression of Progressive Web App (PWA) Capabilities

Integrating Capacitor must not degrade, alter, or compromise the standalone PWA execution. The application must run identically in a standard browser (as a PWA) and within native shells (via Capacitor), with clean fallback behaviors and regression checks.

1. **Runtime Platform Detection & Clean Fallbacks**:
   - The application must not use hardcoded build flags that disable PWA features when compiling Capacitor shells. Instead, use dynamic runtime detection:

     ```ts
     import { Capacitor } from "@capacitor/core";

     export const isNative = Capacitor.isNativePlatform();
     ```

   - All native APIs (e.g. status bar modification, custom keyboard behaviors, local haptic vibrations) must be guarded. If `isNative` is false, they must fall back to standard Web APIs (e.g. `navigator.vibrate`, Web Share API) or fail silently without throwing runtime exceptions.

2. **Unified Storage Integrity**:
   - Both PWA and Capacitor shells must use the same client-side IndexedDB persistence logic.
   - Monorepo package restructuring must not isolate or duplicate the storage schema definition. The IndexedDB hydration and offline queue system must operate exactly the same way when accessed via web browser or WebView.

3. **Web App Manifest & SEO Assets**:
   - Next.js configurations inside `/apps/web` must continue to host and serve a fully valid `/manifest.json` and associated favicon/icon packages.
   - PWA installability requirements (including offline page fallbacks, service worker registrations, and minimal icon dimensions) must remain 100% compliant and audited via Lighthouse or automated checks.

4. **Notification Routing Coexistence**:
   - The service worker (`public/sw.js`) must safely manage push events. In Capacitor shells, push notifications are handled by native plugins (`@capacitor/push-notifications`) that route to iOS APNs or Android FCM.
   - To prevent duplicate notification banners (one native, one browser service worker):
     ```javascript
     // public/sw.js
     self.addEventListener("push", (event) => {
       // If running inside custom native app WebView schemes, let native push plugins handle it
       if (self.location.protocol.startsWith("capacitor:")) {
         return;
       }
       // Standard PWA push logic...
     });
     ```

5. **Regression Verification Gate**:
   - Playwright E2E suites must execute testing projects under two distinct profiles:
     - **PWA Mode**: Running standard desktop browser setups validating service worker caching, offline mock transitions, and installation cues.
     - **Native Simulation Mode**: Emulating viewport structures and checking safe areas to verify Capacitor WebView routing bounds.

---

## 2. Improving the Domain-Driven Design (DDD) Score

To restore and elevate the DDD architecture, we refactor features to implement strict domain boundaries, entities with invariants, aggregates, and domain events.

```
   ┌───────────────────────────────────────────────────────────────────┐
   │                       Presentation Layer (UI)                     │
   └─────────────────────────────────┬─────────────────────────────────┘
                                     │
   ┌─────────────────────────────────▼─────────────────────────────────┐
   │                   Application Layer (Use Cases)                   │
   └─────────────────────────────────┬─────────────────────────────────┘
                                     │
   ┌─────────────────────────────────▼─────────────────────────────────┐
   │                   Domain Layer (Entities & Events)                │
   │  ┌───────────────────────┐             ┌───────────────────────┐  │
   │  │   TransactionEntity   ├────────────►│  TransactionCreated   │  │
   │  │  (Domain Invariants)  │             │      Domain Event     │  │
   │  └───────────────────────┘             └───────────┬───────────┘  │
   └────────────────────────────────────────────────────┼──────────────┘
                                                        │
   ┌────────────────────────────────────────────────────▼──────────────┐
   │               Infrastructure Layer (Adapters & Events Handlers)   │
   │  ┌───────────────────────┐             ┌───────────────────────┐  │
   │  │  Supabase Repository  │             │   NotifySyncHandler   │  │
   │  └───────────────────────┘             └───────────────────────┘  │
   └───────────────────────────────────────────────────────────────────┘
```

### A. Pure Domain Entities & Value Objects

Domain entities must be pure TypeScript classes containing **no external imports** from database SDKs or frameworks. They encapsulate business rules and domain invariants.

```ts
// src/features/transactions/domain/entities/transaction.entity.ts
export class TransactionEntity {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly amount: number,
    public readonly type: "income" | "expense" | "transfer",
    public readonly date: Date,
  ) {
    this.validateInvariants();
  }

  private validateInvariants() {
    if (this.amount <= 0) {
      throw new Error("Transaction amount must be greater than zero.");
    }
    if (this.date > new Date()) {
      throw new Error("Transaction date cannot be in the future.");
    }
  }
}
```

### B. Aggregate Roots

We define Aggregate Roots to manage clusters of related domain objects that must remain consistent as a single transactional boundary.

- **Account Aggregate**: Groups an `Account` entity with its current balance and a listing of recent transaction entries. Any mutation (e.g. posting a new transaction) must execute through the `AccountAggregate` root to ensure balances are computed correctly and invariants are met.

### C. Domain Events

Domain events decouple workflows and dependencies between features.

1. When a transaction is saved, the application publishes a `TransactionCreatedEvent`.
2. Asynchronous subscribers intercept the event and trigger side effects:
   - **Notification Service**: Sends push notifications if transactions exceed budget alerts.
   - **Account Balances Sync**: Recalculates the checking account balance.

```ts
// src/features/transactions/domain/events/transaction-created.event.ts
export class TransactionCreatedEvent {
  public readonly name = "TransactionCreated";
  constructor(
    public readonly transactionId: string,
    public readonly amount: number,
    public readonly accountId: string,
  ) {}
}

// src/lib/events/event-dispatcher.ts
export class EventDispatcher {
  private static handlers = new Map<string, Function[]>();

  static subscribe(eventName: string, handler: Function) {
    const list = this.handlers.get(eventName) ?? [];
    list.push(handler);
    this.handlers.set(eventName, list);
  }

  static publish(event: any) {
    const list = this.handlers.get(event.name) ?? [];
    list.forEach((handler) => handler(event));
  }
}
```

### D. Enforcing strict Layered Boundaries

- **Domain Layer**: Contains Entities, Value Objects, Domain Events, and Repository interfaces (ports).
- **Application Layer**: Contains Use Cases (e.g., `CreateTransactionUseCase`) that orchestrate domain logic and call repository interfaces.
- **Infrastructure Layer**: Implements repository interfaces (e.g., `SupabaseTransactionRepository`) and interacts with external clients (Supabase, Firebase, IndexedDB).
- **Interface Layer**: Controllers, API Routes, and UI components.
  This strict decoupling ensures that changes to databases (e.g., migrating from Supabase to another database engine) never require modifications to core financial domain logic.

---

## 3. Architectural Decisions & Open Questions

### Question 1: Enterprise Audit Logging Architecture

Where should the immutable write history audits be processed?

- **Option A (Database Triggers)**: Write PostgreSQL trigger functions on public tables that execute inside Supabase and copy records automatically.
  _Pros_: Completely secure; immune to application bugs; logs manual administrator SQL modifications; runs with zero latency on client app.
  _Cons_: Harder to capture application-specific HTTP metadata (e.g., device IP, client user-agent string).
- **Option B (Application use-cases / services)**: Log writes inside Next.js application use cases.
  _Pros_: Access to full network context (headers, client type, geolocation); easy to format message records in TypeScript.
  _Cons_: Vulnerable to developer bypass; doesn't log direct database operations performed in the Supabase dashboard.

### Question 2: Local Encryption Key Management (IndexedDB)

How should the AES encryption key be managed inside browser containers?

- **Option A (PIN-Derived Key)**: Derive the key on-the-fly via PBKDF2 from a user-entered 6-digit PIN. The key is held only in volatile memory.
  _Pros_: High security; compromise of the device filesystem alone does not compromise database contents.
  _Cons_: User must input their PIN regularly on startup; if they forget the PIN, local data is permanently lost.
- **Option B (Capacitor Secure Storage Key)**: Generate a random key on first boot and write it to Capacitor's Keychain/Keystore plugin.
  _Pros_: Fully transparent; no PIN queries; fast startup.
  _Cons_: Decoupled from user consciousness; device root/jailbreak vulnerabilities could expose the Keychain storage.

### Question 3: Domain Events Dispatcher Strategy

How should domain events be delivered to subscribers?

- **Option A (In-Memory Synchronous)**: Execute subscribers immediately within the same call stack and database transaction.
  _Pros_: Easy to write; synchronous; errors trigger instant rollbacks.
  _Cons_: High coupling; slow performance if a subscriber triggers heavy network operations.
- **Option B (Asynchronous Queue Bus)**: Queue events in a local database store (IndexedDB) and process them sequentially in the background.
  _Pros_: Resilient to offline restarts; does not block UI threads; handles retries.
  _Cons_: Higher implementation complexity; must handle eventual consistency issues.

### Question 4: Client-Side Local Encryption Key Recovery

How should we recover local data if a user loses/forgets their encryption key?

- **Option A (Cryptographic Master Recovery Seed)**: Generate a 12-word recovery seed phrase on initial setup and instruct the user to write it down.
  _Pros_: Fully self-custodial; data remains 100% private.
  _Cons_: Extremely high user friction; users frequently lose recovery keys, leading to permanent data loss complaints.
- **Option B (Escrowed Recovery Hash)**: Store a double-salted PBKDF2 hash of the recovery key in Supabase (encrypted on the client side using the account password).
  _Pros_: User-friendly; recovery triggers automatically during online login.
  _Cons_: Compromising the Supabase server metadata and the user password could hypothetically compromise local encrypted data at rest.

### Question 5: Domain Invariant Failure Handling

How should pure domain entities respond to invalid construction requests?

- **Option A (Throw Direct Runtime Exceptions)**: Throw a standard error immediately in constructors if parameters fail validations.
  _Pros_: Fails fast; guarantees no invalid entity instance can exist in application memory.
  _Cons_: Uncaught exceptions will crash the thread/UI unless caught by React Error Boundaries.
- **Option B (Result Wrapper Pattern)**: Return a monadic wrapper object `Result<Entity, ValidationError>`.
  _Pros_: Highly functional; type-safe; forces the application use-case layers to explicitly handle both success and error outcomes.
  _Cons_: Adds syntax boilerplate to every entity initialization call site.
