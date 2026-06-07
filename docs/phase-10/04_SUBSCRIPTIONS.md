# 04 — Subscriptions Module

## Purpose

Track recurring service payments such as streaming platforms, mobile recharges, SaaS tools, and any other subscription-based expense. Subscriptions are specialized `recurring_rules` with additional metadata. Every renewal posts a transaction to the ledger after user confirmation.

---

## Subscription vs Standard Recurring

Subscriptions differ from standard recurring rules in the following ways:

| Property                          | Subscription                     | Standard Recurring |
| --------------------------------- | -------------------------------- | ------------------ |
| Has provider metadata (URL, name) | Yes                              | No                 |
| Supports foreign currency         | Yes                              | No                 |
| Has trial period                  | Yes                              | No                 |
| Has cancellation flow             | Yes (with optional refund entry) | No                 |
| Auto-debit vs manual flag         | Yes                              | No                 |
| Default ledger action             | Manual approval                  | Manual approval    |

---

## Creation Form

### Simple Fields (always visible)

- Subscription name (e.g., "Netflix", "Jio Recharge", "Notion")
- Amount (₹) — or foreign currency amount if applicable
- Billing frequency: Monthly / Quarterly / Yearly / Custom
- Next billing date
- Linked bank account
- Auto-debit toggle: **Yes** (bank charges automatically) / **No** (I pay manually)

### Advanced Fields (collapsed by default)

- Foreign currency toggle
  - Currency selector: USD / CAD / EUR
  - Foreign amount field (e.g., $9.99)
  - INR equivalent shown (fetched from currency API, editable)
- Provider URL (optional — for quick access)
- Trial end date (optional — delays notifications and ledger entries until trial ends)
- Notes (optional)

---

## Auto-Debit vs Manual Pay

This flag changes the wording and timing of notifications.

### Auto-Debit (bank charges without action)

- Notification sent on billing date: **"Netflix charged ₹649 today — confirm the amount"**
- User verifies the amount (may differ from stored amount due to price hike)
- User confirms → transaction posted to ledger
- If amount differs from stored: user enters actual amount, stored amount updated for future cycles

### Manual Pay (user initiates payment)

- Notification sent on billing date: **"Your Jio recharge of ₹239 is due today"**
- User pays manually, then confirms in app
- User confirms → transaction posted to ledger

Both flows end with the same ledger action. The difference is only in notification wording and user intent.

---

## Renewal Confirmation Flow

1. Notification arrives on billing date (push + in-app)
2. User opens notification
3. Options:
   - **Confirm** — verify amount (pre-filled, editable), select account, post to ledger
   - **Amount Changed** — shortcut to update stored amount before confirming
   - **Skip this cycle** — no ledger entry, schedule advances to next billing date
   - **Cancel Subscription** — opens cancellation flow (see below)

---

## Foreign Currency Handling

For subscriptions billed in USD, CAD, or EUR:

### At Notification Time

- Currency API is called to fetch current exchange rate
- Notification shows: "Notion $10 ≈ ₹855 (at 85.50)"
- This is an estimate

### At Confirmation Time

- Currency API is called again for the current rate at the moment of confirmation
- User sees: "Notion $10 — Current rate: 85.72 = ₹857.20"
- User can **override** the INR amount if their bank charged a different rate (e.g., bank's own forex rate)

### Transaction Storage

```
transaction {
  amount: 857.20              ← INR amount actually deducted (user-confirmed)
  foreign_amount: 10.00
  foreign_currency: "USD"
  exchange_rate: 85.72        ← rate used at confirmation (or manual override)
  rate_source: "api"          ← or "manual" if user overrode
}
```

Both the foreign amount and the INR amount are stored for historical reporting accuracy.

---

## Free Trial Handling

If a subscription has a trial period:

- `trial_end_date` is set at creation
- No renewal notifications are sent before `trial_end_date`
- No ledger entries are created during trial period
- On `trial_end_date`, a special notification: **"[Subscription] trial ends today — first billing of ₹X will occur on [date]"**
- First billing notification follows on the actual billing date

---

## Price Hike Handling

If a subscription's price changes (e.g., Netflix increases from ₹649 to ₹799):

- User edits the subscription amount manually, or
- On next renewal, the confirmation step allows entering the new amount
- If user enters a different amount at confirmation, the app asks: "Update stored amount for future cycles?" — Yes / No / Just this once
- Historical transactions retain their original amounts

---

## Cancellation Flow

User taps "Cancel Subscription" from the subscription detail view or from a renewal notification.

Steps:

1. Confirmation prompt: "Are you sure you want to cancel [Subscription]?"
2. Optional refund/charge step (skippable):
   - "Did you receive a refund or incur a cancellation fee?"
   - If yes: enter amount, direction (credit / debit), linked account → posts to ledger
   - If no / skip: proceed without ledger entry
3. Subscription marked as `cancelled` (`is_deleted = true`, `deleted_at = now()`)
4. `recurring_rule` deactivated (soft deleted)
5. Subscription remains visible in archived/history view with all past transactions

---

## Skip Cycle

If user skips a renewal cycle (e.g., they cancelled the service themselves mid-cycle):

- No transaction posted to ledger
- `next_due_date` advances by one full frequency period from the **scheduled** date (not today's date)
- Example: Monthly subscription due June 1st, skipped on June 10th → next due July 1st (not July 10th)
- User can override the next due date if needed

---

## Edge Cases

| Scenario                                                           | Handling                                                                                           |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Currency API is unavailable at notification time                   | Show last known rate with "Rate unavailable — estimated" label, allow manual entry at confirmation |
| Currency API is unavailable at confirmation time                   | User must manually enter INR amount, `rate_source = "manual"`                                      |
| Subscription renews while user is offline                          | Notification queued, delivered on next app open or FCM delivery retry                              |
| Trial end date passes while app not opened                         | On next app open, notification shown immediately as overdue                                        |
| Two renewals missed (app not opened for 2 months)                  | Both shown as separate overdue notifications, resolved independently                               |
| Auto-debit amount differs from stored (price hike not yet updated) | Confirmation step always shows editable amount — user corrects before posting                      |
| Subscription with ₹0 trial (free tier converting to paid)          | Trial end date used as first billing trigger — amount set to ₹0 during trial                       |
