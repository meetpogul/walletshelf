# Phase 11 Part 1 Pre-Research: Auth UX & UI Performance

This document outlines the architectural specifications, UX patterns, and implementation strategies for implementing **Forgot Password**, **Change Password**, **Password Visibility Toggles**, **Mobile-First Responsive UI**, and **Multi-Click Prevention**.

---

## 1. Authentication Polish: Password Management & Visibility

### A. Forgot Password Flow

To enable users to recover their accounts without relying on third-party OAuth, we implement a full email password reset flow integrated with Supabase Auth.

```mermaid
sequenceDiagram
    actor User
    participant UI as client-side (AuthForm)
    participant Server as server-side (AuthActions)
    participant Supabase as Supabase Auth

    User->>UI: Enter Email & Click "Forgot Password"
    UI->>Server: invoke resetPasswordAction(email)
    Server->>Supabase: resetPasswordForEmail(email, redirectUrl)
    Supabase-->>User: Sends reset email with link + token/code
    User->>Supabase: Clicks email link
    Supabase->>UI: Redirects to /auth/callback?code=...&next=/settings
    UI->>Server: Exchanges code for session
    Server-->>UI: Sets auth cookie & redirects to /settings
    UI->>User: Displays Change Password form
```

#### Detailed UX/UI Requirements

- **Forgot Password Link**: Rendered inside the login view of `AuthForm` as a subtle, underlined link (`text-xs text-primary underline-offset-4 hover:underline cursor-pointer`) placed adjacent to the password input field.
- **State Transition**: Clicking the link changes the form state to `"forgot_password"` dynamically, replacing the password input field with a message box, showing only the email input, and changing the primary button label to `"Send Reset Link"`.
- **Validation Feedbacks**: Use interactive client-side email format validation. Upon success, display a slide-in success alert (`bg-primary/5 text-primary border-primary/20`) with instruction details: `"Check your email for the recovery link."`
- **Brute Force Alert**: If a user submits multiple recovery requests within a short window, return a clean error without disclosing user existence: `"If this email is registered, a recovery link has been sent."`

#### Proposed Changes

1. **[`actions.ts`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/auth/server/actions.ts)**
   - Create a new server action `resetPasswordAction(formData: FormData): Promise<ActionState>`:

     ```ts
     export async function resetPasswordAction(
       _previousState: ActionState,
       formData: FormData,
     ): Promise<ActionState> {
       const supabase = await createClient();
       const email = String(formData.get("email") ?? "").trim();
       const siteUrl = getSiteUrl();

       if (!email) {
         return actionError("Email is required.");
       }

       const { error } = await supabase.auth.resetPasswordForEmail(email, {
         redirectTo: `${siteUrl}/auth/callback?next=/settings`,
       });

       if (error) {
         return actionError(error.message);
       }

       return {
         ok: true,
         message: "Password reset link sent! Check your inbox.",
       };
     }
     ```

   - Create a new server action `updatePasswordAction(formData: FormData): Promise<ActionState>`:

     ```ts
     export async function updatePasswordAction(
       _previousState: ActionState,
       formData: FormData,
     ): Promise<ActionState> {
       const supabase = await createClient();
       const password = String(formData.get("password") ?? "");
       const confirmPassword = String(formData.get("confirm_password") ?? "");

       if (!password || password.length < 8) {
         return actionError("Password must be at least 8 characters long.");
       }
       if (
         !/[A-Z]/.test(password) ||
         !/[a-z]/.test(password) ||
         !/[0-9]/.test(password) ||
         !/[^A-Za-z0-9]/.test(password)
       ) {
         return actionError(
           "Password must contain uppercase, lowercase, numbers, and symbols.",
         );
       }
       if (password !== confirmPassword) {
         return actionError("Passwords do not match.");
       }

       const { error } = await supabase.auth.updateUser({ password });

       if (error) {
         return actionError(error.message);
       }

       return {
         ok: true,
         message: "Password updated successfully.",
       };
     }
     ```

2. **[`auth-form.tsx`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/auth/components/auth-form.tsx)**
   - Add `"forgot_password"` to the local `mode` state (`signin` | `signup` | `forgot_password`).
   - Render a toggle trigger below the form: `"Forgot password?"` which sets mode to `forgot_password`.
   - Update submit action conditional check: If mode is `forgot_password`, submit using `resetPasswordAction`.

3. **[`settings-view.tsx`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/settings/settings-view.tsx)**
   - Add a "Security" section inside the Card or in a new Card.
   - Render a secure "Change Password" form displaying a Password input and a Confirm Password input.
   - **Password Strength Indicators**: Render a real-time progress bar detailing password strength (e.g. Weak, Medium, Strong) based on character types and entropy rules.
   - Wire the form to use `updatePasswordAction` wrapped in React's `useActionState`.

---

### B. Password Input Eye Toggle (Visibility)

To improve mobile usability and prevent typos, all password fields must feature a togglable visibility state using absolute-positioned Lucide icons (`Eye` and `EyeOff`).

#### Proposed Component

Create a new file **[`password-input.tsx`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/ui/password-input.tsx)**:

```tsx
"use client";

import * as React from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function PasswordInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <div className="relative w-full">
      <Input
        type={showPassword ? "text" : "password"}
        className={cn("pr-10", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none z-10"
        aria-label={showPassword ? "Hide password" : "Show password"}
      >
        {showPassword ? (
          <EyeOffIcon className="size-4 select-none" />
        ) : (
          <EyeIcon className="size-4 select-none" />
        )}
      </button>
    </div>
  );
}
```

---

## 2. Mobile-Friendly UI/UX & Improved Notifications

For native-app feel on iOS and Android devices, layouts and notification presentation must conform to the following specifications:

### A. Dynamic Layouts & Spacing

1. **Dynamic Safe Area Margins**
   - The application header (`src/components/layout/app-header.tsx`) and bottom navigation (`src/components/layout/app-nav.tsx`) must incorporate safe-area-insets to avoid cutoffs on devices with notches or home indicators.
   - **Header Styling**:
     ```css
     padding-top: max(1rem, env(safe-area-inset-top));
     ```
   - **Bottom Nav Styling**:
     ```css
     height: calc(4.5rem + env(safe-area-inset-bottom));
     padding-bottom: env(safe-area-inset-bottom);
     ```

2. **Scroll Overlays and Body Bounds**
   - To prevent viewport shifting when the on-screen keyboard appears, use body height boundary locks.
   - In `src/app/globals.css`, enforce:
     ```css
     html,
     body {
       height: 100%;
       overflow: hidden;
       overscroll-behavior-y: contain;
     }
     ```
   - Make the main content view container the only scrollable element:
     ```css
     main {
       height: 100%;
       overflow-y: auto;
       -webkit-overflow-scrolling: touch;
       padding-bottom: calc(5.5rem + env(safe-area-inset-bottom));
     }
     ```

3. **Touch Targets & Click Delay**
   - Touch elements (buttons, links, tab items) must be styled with `touch-manipulation` to disable double-tap zoom delay.
   - Check touch surface size: Buttons must resolve to a minimum size of `44px` (48px preferred).
   - Forms must set `autoCapitalize="none" autoCorrect="off"` on email and password inputs.

### B. Improved Notification UI/UX

To make notifications more useful, we enrich the visual display and in-app alerts management:

1. **In-App Notification Drawer (Sheet Panel)**:
   - A slide-over panel triggered by a bell icon in the App Header. Displays a list of all active scheduled events (`pending` EMIs, subscription renewals, bills, or overdue peer payments) sorted chronologically.
   - Uses `bg-card` containers with indicators for unread alerts.

2. **Overdue / Due Indicator Badges**:
   - Mapped using rich semantic colors:
     - **Red (`destructive`)**: Overdue transactions (past next_due_date).
     - **Amber (`warning`)**: Due today.
     - **Blue (`info`)**: Upcoming scheduled events (due in 1-3 days).
     - **Green (`success`)**: Processed/settled items.

3. **Inline Quick Actions inside Notifications**:
   - Notifications must support direct interactive targets within the drawer item layout:
     - **"Confirm" Button**: Instantly posts the transaction (e.g. EMI payment) to the ledger without forcing the user to leave the drawer or open a details page.
     - **"Skip" Button**: Advances the recurring rule schedule to the next period without ledger impact.
     - **"Reschedule" Button**: Launches an inline date selector dropdown to postpone the due date.

4. **Floating Toast Notifications**:
   - Sliding toast cards showing temporary success or warning actions. Includes a visual progress bar indicating countdown before auto-dismissal, supporting swipe-to-dismiss gestures for mobile comfort.

---

## 3. High-Performance Speed & Multi-Click Protections

To avoid duplicate submissions, double entries, and race conditions, we implement robust submission locks.

### A. Core Action Form Guard

Our base **[`OfflineActionForm`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/ui/offline-action-form.tsx)** already disables its children via `fieldset` disabling when `submitting` or `pending` is active.

```tsx
function OfflineFormContent({
  children,
  submitting,
}: {
  children: ReactNode;
  submitting: boolean;
}) {
  const { pending } = useFormStatus();
  const disabled = submitting || pending;
  return (
    <fieldset disabled={disabled} className="contents">
      {children}
    </fieldset>
  );
}
```

All standard mutation forms in the project must be verified to wrap their buttons within this context or directly bind `disabled={pending}` via the `useFormStatus` hook.

### B. Inline Actions Guard

For standalone buttons (e.g. deletion buttons, toggle flags, status shifts) that do not sit inside standard form layouts, we establish a global hook **`useTransitionGuard`** to track and lock active states.

#### Implementation Pattern

Create **`src/lib/actions/use-transition-guard.ts`**:

```tsx
"use client";

import { useCallback, useState, useTransition } from "react";

export function useTransitionGuard<TArgs extends unknown[]>(
  action: (...args: TArgs) => void | Promise<void>,
) {
  const [isPending, startTransition] = useTransition();
  const [isLocalPending, setIsLocalPending] = useState(false);

  const execute = useCallback(
    (...args: TArgs) => {
      if (isPending || isLocalPending) return;
      setIsLocalPending(true);

      startTransition(async () => {
        try {
          await action(...args);
        } finally {
          setIsLocalPending(false);
        }
      });
    },
    [action, isPending, isLocalPending],
  );

  return {
    execute,
    isPending: isPending || isLocalPending,
  };
}
```

#### Application in Views

- **Category Deletion Toggle**: Use `useTransitionGuard` to lock the trash button until database action completes.
- **Budget Active State Toggle**: Use `useTransitionGuard` on the Switch component to disable changes while execution is pending.
- **Transaction Quick Add**: Disable click tracking immediately upon register confirmation.

---

## 4. Architectural Decisions & Open Questions

### Question 1: Change Password Form Placement

- **Option A (Settings View Consolidation)**: Embed the "Change Password" form fields directly within the main Profile card in [`settings-view.tsx`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/settings/settings-view.tsx).
  _Pros_: Keeps settings centralized on a single screen; fast to access.
  _Cons_: Clutters the screen when other profile attributes grow.
- **Option B (Separate Route / Page)**: Dedicate a clean route at `/settings/change-password` containing only the security update form.
  _Pros_: Clear separation of concerns; easier to link to from redirect callbacks.
  _Cons_: Requires a new route shell and navigation elements.
- **Option C (Drawer Modal Overlay)**: Keep it in settings, but trigger the form inside a mobile bottom sheet drawer modal.
  _Pros_: Conserves screen space; preserves context.
  _Cons_: Extra overlay complexity; doesn't have a static link target.

### Question 2: Multi-click Prevention Strategy

- **Option A (Global Layout Overlay)**: Implement a global state flag that renders a transparent pointer-events blocking layer across the screen during any pending router transitions.
  _Pros_: Solves double-clicks globally without modifying individual action buttons.
  _Cons_: Might prevent legitimate user interactions (e.g. canceling or going back) if a transition runs slow.
- **Option B (Local useTransitionGuard Hooks)**: Wrap each deletion/toggle click handler in `useTransitionGuard` manually.
  _Pros_: Precise control; allows disabling only the clicked button while keeping the rest of the screen interactive.
  _Cons_: Requires code reviews to ensure developer discipline across future feature pages.

### Question 3: Password Recovery Redirection Behavior

What is the desired authentication state when a user clicks the recovery link?

- **Option A (Instant Session Magic Link)**: Supabase logs the user in immediately via the link, directing them to settings.
  _Pros_: Lower friction; standard modern PWA flow.
  _Cons_: Less secure if mail scanners pre-fetch links or if the email is forwarded.
- **Option B (Single-Use Token Recovery Page)**: Redirect users to a `/auth/reset-password?token=...` form. The user must manually input their email + token and set a new password before they are logged in.
  _Pros_: High enterprise-level security control.
  _Cons_: Increases typing steps on mobile viewports.

### Question 4: Client-Side Input Validation Trigger Timing

When should input error indicators be rendered?

- **Option A (Real-Time Keystrokes / On-Change)**: Validate and render errors immediately as the user types.
  _Pros_: Immediate response feedback.
  _Cons_: High visual distraction (e.g. showing "Invalid email" while the user has only typed "j").
- **Option B (Focus Departure / On-Blur)**: Validate when the cursor leaves the input field.
  _Pros_: Cleanest UX balance; allows the user to finish typing before validation executes.
  _Cons_: Errors only appear after the user has already moved to the next input.
- **Option C (Form Submission / On-Submit)**: Validate only when the submit button is clicked.
  _Pros_: Lowest visual noise during writing.
  _Cons_: User has to scroll back up to fix errors.
