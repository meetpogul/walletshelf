# Project memory

Why things are the way they are, with the evidence. Commands and rules are in
[AGENTS.md](AGENTS.md).

## 2026-12-29: A foreign key is not an ownership check

**Question:** with row level security on all 26 tables, can one account reach another?

**Evidence:** yes, if it knew a record id. On a local copy, a user with no right to read another account could still insert a transaction pointing at its bank account (`INSERT 0 1`). That blocked the other account's deletion, and the scheduler, which runs with the service role, joined the other person's schedule name and amount. A probe of 43 links accepted 41 of them.

**Decision:** `enforce_same_owner` triggers check every link between owned records, including the ones with no foreign key (`to_account_id`, `linked_entity_id`, `related_entity_id`). A new column that points at another owned record must be added to that trigger's list. Only links being set are checked, so a delete that clears one column cannot fail because of another.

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

## How do money forms avoid recording a payment twice? (2026-12-26)

**Evidence:** with the reply dropped after the server had saved, pressing Save
again stored a loan or debt payment twice. A double tap did the same.

**Decision:** the form sends a `request_id` that stays the same until a save
succeeds, and the database function ignores an id it has already applied
(`record_loan_payment`, `claim_request`). Accounts, budgets, goals and the
other non-money forms do not have this yet.

## What does deleting a loan or debt entry do? (2026-12-26)

**Evidence:** deleting the transaction returned the money to the account but left
the loan or debt showing the payment.

**Decision:** `delete_transaction` also reverses the linked loan or debt record,
and marks a linked scheduled event as skipped so it is not posted again. Changing
the amount or type of such an entry is refused; delete it and record it again.

## 2026-12-29: Why did a tap in the More menu seem to do nothing?

With 1.5s added to each page request, a tap showed nothing for 3.4-3.9s: the
drawer closes only once the address changes, and the top progress bar ran after
that. Its links are drawn only when the drawer opens, so nothing was fetched in
time. Once fetched ahead, a page showed in under 0.2s with no request.

**Decision:** spin the tapped icon (`useLinkStatus`) and fetch the More menu
pages 1.5s after a page opens.

The same day the owner saw no Open app icon in Chrome on their phone although
the app was installed; the cause on the phone itself was not observed. The app
now notes in storage that it has run, which its browser shares on Android and
computers, and forgets when the browser offers to install again.

## 2026-12-29: Why did the screen blink on each change of page?

Three causes, seen on a local production build with a phone-sized screen.
Custom `::view-transition` fade-out (120ms) and fade-in (180ms) let the whole
screen pale, header and bar included. The browser's default cross-fade keeps it
bright but draws both pages over each other, which the owner rejected.
Each page builds its own header, so state starting at `false` hid the Open app
button for 0.1-0.2s per switch. A cold open showed saved lists in ID order, then
reordered when the server answered (Categories: 780ms, then 1472ms).

**Decision:** no page transition at all, placeholders wait 200ms before showing,
remember the installed answer, and save the server's order beside each saved list. Moving the header into a shared
layout would also end the rebuild, but touches every page.

## 2026-12-26: Browser tests show "Too many requests"

**Question:** why do e2e specs fail with missing text, passing when run alone?

**Evidence:** the app allows 120 reads a minute per user. One full page load
makes 23 to 32 `/api` calls (many twice: the sync download plus the page's own
query); clicking through all 8 pages makes only 13. Specs reload constantly, so
a file, sometimes a single test, runs out. 42 failures in the first full run.

Measured again 2026-12-27: one save costs 1 read, one full page reload 22, so
a person moving between screens stays far below the limit.

**Decision:** leave the limit alone. Run spec files with pauses, or one test at a
time. Fewer calls per page load would still help (open).

## 2026-12-27: How do users get editable default categories?

**Question:** defaults were shared rows (`user_id` null), which nobody can edit.

**Decision:** every user gets their own copy; the shared rows stay but are
hidden per user through `category_copies`, and a trigger swaps a shared id for
the user's copy so entries queued offline still land. Entries are repointed
once; each move is logged in `category_moves` and
`supabase/rollback/20261229000000_default_categories.sql` puts them back.

**Evidence (local database):** 4 users; after the move, account balances and
per-category totals were identical, 0 rows on a shared category; after
rollback every `category_id` matched the original. The first version lacked
`grant select` on `category_copies`, so a signed-in user could not have read any
category: keep that grant, the categories policy reads the table as the user.

**Not done:** not applied to the hosted project. Back it up first.

## 2026-12-27: Popup everywhere, steps only where a form does not fit

**Question:** side cards on some pages, popups on others, and long forms that
scrolled inside a box or hid their Save button.

**Decision:** every add and edit opens `FormSheet` (bottom sheet on phones,
popup from 640px). Long forms split into Back/Next screens below 860px tall or
640px wide (`useFormSteps`); Add Transaction below 760px. Fields are hidden,
not removed, so Save reads all of them.

**Add Transaction on small screens, as the user chose it:** screen 1 is amount,
own number pad (`inputMode="none"`, so no phone keyboard), Paid from, date with
arrows, and only Next. Screen 2 is category with nothing preselected, More
options (Paid to, note) and Save.

**Trap:** `{onNext ? <Button type="button"> : <Button>}` in one place reuses the
same DOM button. `trigger()` resolves in a microtask, React redraws it as a
submit button before the click finishes, and **Next saves the entry**. Expense
only looked right because a missing category blocked it; income and transfer
saved at once. Give the two buttons different `key`s. Firing events in jsdom
does not reproduce it, so the tests check that Next is a new node, and a browser
test counts the requests.

**Pickers, chosen from drawn samples:** round category icons, "All" opens a
searchable list on top, accounts are a one-row dropdown. Dropdowns are real
`<select>` elements styled with `appearance: base-select`; browsers without it
keep their own list. Chart colours are hue turns of `--primary`, checked with
the dataviz palette validator (worst neighbouring colour-blind distance 10.0).

## 2026-12-27: What stopped the app working offline?

Measured on a production build with the server stopped, 1,101 transactions.

- **Six of nine pages showed the Dashboard** when not opened online first. Only
  three pages were saved, as HTML without their lazy scripts. `/precache.json`
  is a `force-static` route that lists `.next/static` at build time (1.8 MB, 61
  files), so no extra build step is needed. The service worker saves those files
  and every app page after a new build, or when a page is missing.
- **Empty lists loaded forever.** An empty store read as "never downloaded".
  `_sync_meta.lastSyncedAt` is what tells the two apart. React Query assumes it
  is online until an `offline` event, so a cold start offline ends in a failed
  fetch, not a paused one.
- **Only 1,000 transactions reached the phone**: the database caps one answer at
  1,000 rows. `readAllRows` pages through; the order needs `id` as a tie-break.
- **An edit form with its own address cannot be saved ahead.** The list opens
  `/transactions?edit=id`, served by the saved list page. Other detail pages
  (`/budgets/[id]` and the like) still need one online visit.

## 2026-12-27: Keeping the free database from pausing

Supabase pauses a free project after 7 days of low activity; its docs say a few
requests a day are typically enough, with no promise. `vercel.json` calls
`/api/health/database` daily (three one-row reads). Vercel runs crons only for
the production deployment, so it starts once `main` has it.

## 2026-12-27: Which change wins when two devices edit the same entry?

Before: whichever synced last. In a two-device run an older offline edit (501)
replaced a newer online one (502), silently. Chosen by the owner: newest edit
wins, and say which was skipped.

- Devices send the _age_ of a change (`x-edit-age-ms`), not a timestamp, so a
  wrong phone clock does not matter. The database stores `edited_at`; a change
  more than 5s older is refused (`newer_edit`). The margin covers network delay
  between two quick saves.
- `updated_at` could not be used: balance and total updates bump it, and it
  records when a change arrived, not when it was made.
- A trigger stamps only direct table writes (`request.path = '/<table>'`), so
  balance shifts do not count as edits. Transactions are written by functions,
  which check for themselves. The migration lists the app-maintained columns.
- A deletion is final: deleting also reverses linked loan and debt payments, so
  restoring the row alone would leave those wrong.
- Replay moved into a server action (`replayChange`), the one place that can
  attach the age to every database request.

Verified on two browser profiles: eight conflict cases and the balance matched.

## 2026-12-27: Password reset and account deletion

- The reset email links to `/auth/update-password?token_hash=…`
  (`supabase/templates/recovery.html`, pasted into the dashboard by hand). The
  token is verified only when the new password is submitted, so a mail scanner
  opening the link cannot use it up, and it works in any browser. Supabase's
  default template sends `?code=`, which works only in the asking browser.
- `delete_my_account()` removes transactions and recurring rules first: their
  account link is `on delete restrict`, so deleting the sign-in alone fails for
  anyone with data. Trialled with a rollback on accounts holding 360 and 1,166
  rows: none left, no orphans.

## 2026-12-27: Why did an offline save end on the "You are offline" page?

**Evidence:** after sign-in the service worker needs 3 to 10 seconds to save the
9 pages (4 saved at +3s, all 9 at +10s, on a local server). Going offline inside
that window abandoned the save, and the page asked for it only once per app
start, so an app left open never retried. Leaving an edit form offline then
loaded a page that was not on the device.

**Decision:** ask again whenever the network returns (`savePagesAgain`), and let
`offline.html` reload itself on reconnect. The first seconds after a first
sign-in still need a network.

## 2026-12-27: Could a new project be built from the migrations?

**Evidence:** not at first, in two ways. On an empty database the baseline failed
with `column l.deleted_at does not exist`, because a test database patched by
hand had hidden it. And once it did build, no migration granted the API roles
any right on the original tables: Supabase is changing new projects to grant
nothing by default, so every read would have been refused. Comparing columns,
policies and functions (561, no difference) did not catch that. Rebuilt with the
default grants revoked first, all 16 migrations apply and `authenticated` and
`service_role` hold the same rights as on the tested database.

**Decision:** grants are written out in a migration. A new table needs its own
`grant`. Re-check from empty, comparing rights too, after any migration change.

## 2026-12-27: Why are untouched fields left out of an edit?

**Evidence:** editing an account wrote back the balance the form had loaded, so
"add 100 offline, then rename the account" undid the 100. Loans (balance owed,
next date, instalment) and goals (saved amount) had the same shape.

**Decision:** the edit form sends what it was filled with (`loaded_*`), and a
field sent unchanged is not written. Not a difference added to the balance: a
resent difference would be applied twice.

## 2026-12-27: What must a public repository not carry?

**Evidence:** tracked in git were a dev server log, the Supabase CLI state folder
(project address and database host, no password), a test login in a phase note
and machine paths in docs. CI would have uploaded the Playwright report, whose
traces hold the typed password and session cookies, to anyone who can see the
repository.

**Decision:** untrack the log and CLI state, replace the values with placeholders,
do not upload the report, and blank the login in the test output CI posts. Older
commits still hold the old values: changing the password matters more than
rewriting history.

## 2026-12-27: Where do scheduled payments run?

**Question:** the only job that made entries due was a Supabase Edge Function,
needing its own deploy, secrets and Vault setup. Can it run with the app?

**Evidence:** yes. A Vercel cron calls a route that runs the app's own scheduler
with the service role key. Against the local database one run handled 30 due
schedules and posted one automatic payment once; a second run changed nothing.
Doing this showed the app's auto-post read the oldest 100 events of any status,
so with history nothing new would ever have posted.

**Decision:** `/api/cron/finance-schedules`, daily. The Edge Function stays only
for phone push alerts, which the route does not send.

## 2026-12-28: What does the app do when Supabase cannot be reached?

**Question:** does an outage, a paused project or a slow service mislead people?

**Evidence** (local stack, API gateway container stopped):

- Before: an idle app kept saying "Synced" or asked "Sign in again", because a
  failed sign-in check was treated as no sign-in. No request had a time limit.
- An entry saved during the outage stayed on the device and was stored exactly
  once afterwards, before and after the change.
- With the token expired (100 s lifetime for the test), pages still opened, the
  API answered 503 and the bar said "Can't reach the server".
- An idle app notices in up to about 80 s: it syncs every 60 s and a request
  is given 20 s. Saving something notices at once.

**Decision:** 401 means signed out, 503 means unreachable, and the two are told
apart by `isUnreachable()` (`platform/supabase/reachability.ts`): no answer,
5xx or 402. Server requests to Supabase get 10 s, screen requests 20 s, a
batch of saved entries 60 s, a page with a saved copy 8 s. A sync that finds
the server unreachable retries every 10 s. Google sign-in is checked against
`/auth/v1/settings` first, so a switched-off provider is said on our page.

## 2026-12-28: What would Sentry receive from a money app?

**Question:** can error reports be turned on without sending people's data?

**Evidence:** `@sentry/nextjs` 11 collects user details, cookies, headers,
request bodies and query strings unless each is switched off in
`dataCollection`. With the settings here, and a stand-in server on this
computer: three forced failures (browser log, uncaught browser error, the daily
job with the database stopped) arrived; no email, amount, typed text, cookie,
token or IP address was in anything sent.

**Decision:** one scrubbing function for browser and server
(`shared/application/error-report.ts`), no breadcrumbs, no tracing, no session
replay. Caught failures are reported through `console.error`. Without
`NEXT_PUBLIC_SENTRY_DSN` nothing is initialised. No source map upload, so
browser stack traces are minified.

## 2026-12-28: Was anything lost by renaming the internal names?

**Question:** the app became WalletShelf; is it safe to rename the on-device
database, keys and cookie too?

**Evidence:** IndexedDB, local storage and cookies belong to one web address.
WalletShelf is deployed to a new address with a new database, and there is no
live data, so there was nothing saved under the old names to carry over.

**Decision:** everything is renamed. After real people use it, changing
`DB_NAME` again would leave unsynced entries behind.

## 2026-12-28: Why does the offline-page browser test fail now and then?

**Question:** `e2e/features/offline.spec.ts` ("offline page for uncached route")
sometimes finds an empty page or the "not found" page. Is offline broken?

**Evidence:** Playwright's `setOffline` did not reliably cut off the service
worker: the page reported `onLine=false` while the worker still fetched the real
404 from the server. In one repeat of seven tests, five failed. With the server
process stopped instead, the offline page showed 3 of 3 times, and the signed-in
dashboard, transactions and accounts pages opened 2 of 2.

**Also:** `page.waitForFunction` with an `async` predicate passed at once, before
any page was saved. Poll with `expect.poll` and `page.evaluate` instead.

**Decision:** the app is not at fault. A trustworthy offline test has to stop the
server, not flip the browser's offline switch.

**2026-12-31:** the same test showed an empty page when the network was cut
before the offline page had been saved. It now waits for the worker and the
saved page first (4 of 4 passed, one run). The unreliable offline switch above
still applies.

## 2026-12-28: How are migrations pushed to a hosted project without a Supabase login?

**Question:** can the tables be created with only the database password, and do
the old `db push` commands in SETUP.md still work?

**Evidence:** Supabase CLI 3.8.0 (`@latest` that day) says of `db push`: "Local
by default. Pass --remote". So the old hosted commands, without `--remote`, aimed
at the local database. `db push --remote=<connection string>` against an empty
local database listed 16 migrations, applied all 16 and left 26 public tables; a
second dry run from PowerShell said up to date. CLI 2.108.0 named the same
option `--db-url`.

**Decision:** SETUP.md pins 3.8.0 and passes `--remote` with `SUPABASE_DB_URL`
from `.env`. Not yet run against a hosted project.

## 2026-12-28: Can the website open the installed app?

**Question:** a browser tab should hand over to the installed app, both from our
own button and from a direct link. What does the browser allow?

**Evidence:** Chrome's guide says desktop Chrome 139+ (Windows, Mac, Linux)
opens an installed app for a captured navigation by default, and a navigation is
capturable only if it "creates a new frame and does not open in an auxiliary
browsing context". So a same-tab link stays in the tab. On Android, links from
other apps reach an installed (WebAPK) app; a typed address is documented for
neither. `getInstalledRelatedApps()` answers for a web app on Android Chrome 84+
and desktop Chrome/Edge 140+, only if the manifest names itself, and desktop
needs an absolute `id`. Not tried on a real installed app.

**Decision:** when the app is reported installed, the landing page offers "Open
app" and every app and sign-in page asks in a drawer: "Open app" or "Continue
here". Both are a `target="_blank" rel="noopener"` link or nothing, and the
answer is kept in a cookie for a week. A browser that can install and has not
is asked to install in the same drawer. Never asked inside the app, on `/` or on
the legal pages. Nothing tries to redirect a typed address.

**Corrected 2026-12-29:** on an Android phone the live `_blank` link opened only
the browser. Chromium's `ExternalNavigationHandler.shouldStayWithinHost` keeps
a same-host link from a page in scope in the tab, but returns early for external
protocols, so an `intent://` link can reach the installed app (read from the
code, not documented). `src/lib/pwa/app-link.ts` uses one on Android, with the
https page as the fallback. It opened the app on an Android phone on
2026-12-29; computer and iPhone never tried. A website cannot uninstall an
app, so Settings only gives the steps.

**Seen 2027-01-01:** on the same phone the button stayed in Chrome again,
although `chrome://webapks` listed the app (update status "Pending") and the
live link was the right `intent://` one. "Update WalletShelf" on that page
did not help; only uninstalling and installing again fixed it. The cause was not found, so try that before changing the code.

## 2026-12-28: Why did an offline test still load the live login page?

**Question:** after signing out offline, a browser test sometimes got the real
sign-in form instead of the offline page.

**Evidence:** Playwright's `context.setOffline(true)` cut the page
(`navigator.onLine` false) but the service worker still reached the server the
second time round. With a local relay dropping every connection as well, both
sign-outs ended on the offline page.

**Decision:** to test offline behaviour that goes through the service worker,
cut the connection itself, not only `setOffline`.

## 2026-12-30: Why did every Dependabot pull request fail to install?

**Evidence:** all five failed at `pnpm install --frozen-lockfile` with
`ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`: their lockfiles had lost the `overrides`
block, and `@grpc/grpc-js` was back to 1.9.16 from 1.14.7. pnpm 11 and 12 no
longer read the `pnpm` field in `package.json`, where the override was. On a
copy, both reproduced the error before moving it and passed after; pnpm 10.33.2
passed with the lockfile unchanged.

**Decision:** pnpm settings go in `pnpm-workspace.yaml`, never in
`package.json`. With no `packageManager` field, Dependabot picks its own pnpm.

## 2026-12-31: Why did a month-end bill move to the 28th for good?

**Question:** a monthly bill dated 31 January came due on 28 February, then on 28 March. Where was the 31 lost?

**Evidence:** the next date was worked out from the previous one, so one short month replaced the day. Loans kept `emi_day` but reversing a payment stepped back the same way.

**Decision:** `recurring_rules.anchor_day` holds the day, kept by the `keep_anchor_day` trigger: a date cut short by the month keeps the old anchor, any other date becomes the new one. Loans reuse `emi_day` (`aa_keep_emi_day`, named to run before the schedule copy). Checked on a local database: 31 Jan, 28 Feb, 31 Mar; picking the 15th moves the anchor to 15. The app selects the column, so the migration must be applied before the code is deployed.

## 2026-12-31: Why are due items posted before any are marked overdue?

**Question:** why did an automatic bill show as overdue on the day it was paid?

**Evidence:** the nightly job marked unpaid items overdue first and posted the automatic ones afterwards.

**Decision:** post first, then mark overdue (`scheduler/server/processor.ts`). A save that creates something due today runs the generator too, so it can be paid at once instead of after the next nightly run.

## 2026-12-31: Why did the browser tests fail to start, then fail at random?

**Question:** every spec stopped with "did not expect test() to be called here",
and after that, different tests failed on each run.

**Evidence:** `playwright` is at 1.66.1 (raised by Dependabot) while
`@playwright/test` is at 1.60.0, so `playwright test` loads two copies.
Run with `node node_modules/@playwright/test/cli.js`, it works. The random
failures showed "Too many requests": the app allows 120 reads a minute per user,
one full page load costs about 18, and the tests reload far faster than a person.
With 61 seconds between files, 46 of 54 passed first time, 5 more with one test
per minute, and the other 3 were outdated tests.

**Decision:** the limit stays. Pace the run. Until the two packages are on one
version, `pnpm test:e2e` does not work.
