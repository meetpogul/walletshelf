# 06 — Notification System

## Purpose

Deliver timely reminders for all scheduled financial events (EMI dues, debt repayments, subscription renewals, recurring bills) via two channels:

1. **Push notifications** — Firebase Cloud Messaging (FCM), delivered to the user's device even when the app is closed
2. **In-app notification centre** — A persistent log of all notifications (read and unread), accessible from the app at any time

These two channels are independent. Push delivery may fail (device offline, token expired), but the in-app log always reflects the full notification history.

---

## Notification Channels

### Push Notifications (FCM)

- Triggered by **Supabase Edge Functions** on a scheduled cron (runs daily, checks for due events)
- FCM delivers the notification to registered devices
- Works on Android (native-style: banner, lock screen, notification tray)
- Works on iOS 16.4+ when app is installed as PWA via Safari — or natively via FCM SDK if app is wrapped
- Works on desktop browsers (Chrome, Edge, Firefox) when the user has granted notification permission

### In-App Notification Centre

- Accessible via a bell icon / dedicated screen in the app
- Shows all notifications (push delivered or not) with read / unread status
- Notifications are never auto-dismissed
- Unread count shown as a badge on the bell icon
- User can mark individual notifications as read, or mark all as read

---

## Device Token Management

Each device the user logs in from registers an FCM token.

### `device_tokens` table

```
id: UUID
user_id: UUID
fcm_token: String           ← current valid FCM registration token
device_type: "android" | "ios" | "web"
device_name: String | null  ← optional label (e.g., "Meet's Phone")
last_refreshed_at: Timestamp ← updated on every login / token refresh
is_active: Boolean          ← false if token is known to be expired
created_at: Timestamp
```

### Token Lifecycle

- On app open / login: app requests a fresh FCM token and upserts it to `device_tokens`
- FCM tokens can expire or rotate — `last_refreshed_at` tracks staleness
- If FCM returns a `token not registered` error on send: `is_active = false` for that token
- On next login from that device: a new token is registered, old one is deactivated

### Multiple Devices

- A user can have multiple active `device_tokens` (phone + laptop + tablet)
- When a notification is sent, it is delivered to **all active tokens** for that user
- If the user acts on the notification from one device, the in-app notification is marked read across all devices (since it is a server-side record)

---

## Notification Record Structure

Every notification (push or in-app) is stored in the `notifications` table:

```
id: UUID
user_id: UUID
type: "loan_emi" | "debt_repayment" | "subscription_renewal" | "recurring_bill" | "interest_accrual" | "overdue" | "info"
title: String                   ← short title shown in push banner
body: String                    ← detail text
related_entity_type: "loan" | "debt" | "subscription" | "recurring_rule" | null
related_entity_id: UUID | null
scheduled_event_id: UUID | null ← links to the specific scheduled occurrence
status: "pending" | "sent" | "delivered" | "failed"
is_read: Boolean
read_at: Timestamp | null
created_at: Timestamp
```

### Delivery Status

- `pending` — notification created, FCM send not yet attempted
- `sent` — FCM API accepted the message
- `delivered` — FCM confirmed delivery (where available)
- `failed` — FCM returned an error (token expired, device unreachable)

Failed notifications are visible in the in-app notification centre regardless. The user does not miss the event — they just didn't get a push.

---

## Notification Types & Wording

### Loan EMI Due

```
Title: "EMI Due — [Loan Name]"
Body:  "₹[amount] EMI is due today. Tap to confirm or reschedule."
```

### Loan EMI Overdue

```
Title: "Overdue — [Loan Name] EMI"
Body:  "Your ₹[amount] EMI from [original_date] is still unpaid."
```

### Debt Repayment (They Owe You)

```
Title: "[Person Name]'s repayment due"
Body:  "₹[amount] repayment from [Person] is due today. Did you receive it?"
```

### Debt Repayment (You Owe Them)

```
Title: "Repayment due to [Person Name]"
Body:  "You owe ₹[amount] to [Person] today. Tap to confirm payment."
```

### Subscription Renewal (Auto-Debit)

```
Title: "[Subscription] charged today"
Body:  "₹[amount] was auto-debited. Tap to confirm and record."
```

### Subscription Renewal (Manual Pay)

```
Title: "[Subscription] renewal due"
Body:  "Your ₹[amount] [Subscription] payment is due today."
```

### Recurring Bill (Variable)

```
Title: "[Rule Name] is due"
Body:  "Enter today's amount to record your [Rule Name] payment."
```

### Informational (Auto-Post Confirmation)

```
Title: "Auto-posted — [Rule Name]"
Body:  "₹[amount] was automatically recorded for [Rule Name]."
```

---

## Notification Scheduling Logic

The Supabase Edge Function runs daily (e.g., at 8:00 AM IST). On each run:

1. Query all active `recurring_rules` where `next_due_date <= today`
2. For each due rule:
   a. Create a `scheduled_event` record (if not already exists — idempotency key check)
   b. Create a `notifications` record with `status = "pending"`
   c. Call FCM API for all active `device_tokens` of the user
   d. Update notification `status` based on FCM response
3. Query all `scheduled_events` where `due_date < today` and `status = "pending"` — these are overdue
4. For overdue events with no existing overdue notification: create an overdue notification

### Missed Schedules (App Not Opened for Several Days)

- Edge Function runs daily regardless of app state
- All missed due dates are caught within 24 hours
- Each missed occurrence gets its own notification entry — they are not merged
- Example: 5-day absence with a daily rule → 5 separate overdue notifications on next Edge Function run

---

## In-App Notification Centre UI Behaviour

- Notifications listed in reverse chronological order (newest first)
- Unread notifications shown with a visual indicator (dot, bold text, etc.)
- Overdue notifications shown with an "Overdue" badge
- Tapping a notification opens the relevant module (loan detail, debt account, subscription, etc.) with the action panel pre-opened
- "Mark all as read" clears the unread count without dismissing any events
- No auto-expiry — notifications stay until the user reads them or takes action

---

## What Notifications Are NOT

- Notifications are **not the same as confirmations**. A notification is a reminder. A confirmation is a user action that posts to the ledger.
- Notifications do **not re-send** after N days of being ignored. They stay in the in-app list as unread/overdue. The user is responsible for actioning them.
- Notifications are **not deleted** when the user acts on them. They are marked as read. The history is always preserved.

---

## Advanced View (In-App — Collapsed by Default)

- Per-notification delivery status (sent / delivered / failed)
- Device management: view registered devices, remove old devices
- Re-send failed notification manually (triggers a new FCM send attempt)

---

## Edge Cases

| Scenario                                                                | Handling                                                                                                          |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| FCM token expired — push not delivered                                  | Notification still created in in-app log, visible on next app open                                                |
| User has no active device tokens                                        | Notification created in in-app log only, no push attempt                                                          |
| User acts on notification from Device A while Device B also has it open | Server-side `scheduled_event` status updated — Device B sees resolved state on next refresh                       |
| Notification sent for auto-post rule — user disputes the amount         | User edits the auto-posted transaction directly (within 24h edit window)                                          |
| Duplicate notification for same event                                   | Idempotency key on `scheduled_event` prevents duplicate events — notification creation checks for existing record |
| User marks notification read without taking action                      | Event remains as `pending` in `scheduled_events` — it is still actionable, just read                              |
