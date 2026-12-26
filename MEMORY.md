# Project memory

Why things are the way they are, with the evidence. Commands and rules are in
[AGENTS.md](AGENTS.md).

## Where should account balances be changed? (2026-12-26)

**Evidence:** the app read the balance, changed it in code and wrote it back.
Two devices saving at the same moment ten times stored all 20 rows but left the
balance 10 rupees wrong. A replayed delete could also reverse a balance twice.

**Decision:** the database functions `create_transaction`, `update_transaction`
and `delete_transaction` change the row and the balance together, and a repeated
id changes nothing. Not a trigger on `transactions`: the existing loan, recurring
and scheduling functions already change balances, so a trigger would count twice.

## Why does the savings goal lock use `for no key update`? (2026-12-26)

**Evidence:** with `for update`, 12 saves linked to one goal at the same moment
left its total at 0 and the database log filled with "deadlock detected". The
inserts' foreign key check locks the goal row too. With `for no key update` the
total was correct (120) and no deadlock was logged.

## Why do saves have their own request limit? (2026-12-26)

**Evidence:** saves shared the 120 requests a minute limit with screen loading,
and one download is 17 requests. With two devices saving every 2.5s, only 4 of
20 entries had reached the server while the rest queued behind 429 replies. With
a separate `write:` allowance all 20 arrived.

## Why is cached data marked as already stale? (2026-12-26)

**Evidence:** `setQueryData` counts as fresh, and `staleTime` is 60s, so a page
showed the copy stored on the device without asking the server, hiding entries
made on another device. The copy is now set with `updatedAt: 0`.

## Why is a transaction saved to the device first, even when online? (2026-12-26)

**Evidence:** `navigator.onLine` is true on Wi-Fi without internet. Calling a
server action there showed "This page couldn't load" and lost the entry.

**Decision:** one path for all cases: outbox, then `/api/sync/transactions`. An
API route rather than a server action, so entries queued before a deployment can
still be sent after it.
