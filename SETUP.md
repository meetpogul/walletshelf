# Setup

## 1. What you need

| Tool                          | For                               |
| ----------------------------- | --------------------------------- |
| Node.js (version in `.nvmrc`) | Running the app                   |
| pnpm                          | Packages (do not use npm or yarn) |
| Docker                        | Only for a local Supabase         |
| A Supabase project            | Only if you do not run it locally |

## 2. Get the code

```bash
pnpm install
cp .env.example .env.local
```

## 3. Environment variables

| Variable                                        | Needed             | What it is                                              |
| ----------------------------------------------- | ------------------ | ------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                      | Yes                | Supabase API address                                    |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`          | Yes                | Publishable (anon) key. Never the service role key      |
| `NEXT_PUBLIC_SITE_URL`                          | For deploys        | Real address, used in emails, sitemap and link previews |
| `NEXT_PUBLIC_SENTRY_DSN`                        | Error alerts       | DSN of your Sentry project; empty sends nothing         |
| `CRON_SECRET`                                   | Scheduled payments | Long random value Vercel sends with its daily calls     |
| `SUPABASE_SERVICE_ROLE_KEY`                     | Scheduled payments | Secret. Reads every user's data, server only            |
| `E2E_TEST_USER_EMAIL`, `E2E_TEST_USER_PASSWORD` | Browser tests      | A throwaway account                                     |
| `NEXT_PUBLIC_FIREBASE_*`                        | Push notifications | Firebase web app config                                 |
| `FIREBASE_*`                                    | Push notifications | Server credentials, set as Supabase secrets             |
| `CAP_SERVER_URL`                                | Android wrapper    | Address the wrapper loads                               |

## 4. Database

The files in `supabase/migrations` build the whole database, on an empty one too.

**Local** (needs Docker; migrations are applied on first start):

```bash
pnpm dlx supabase@latest start
pnpm dlx supabase@latest status   # copy the API URL and publishable key into .env.local
```

**Hosted project** (only the database password, no Supabase account login):

1. In Supabase, choose **Connect**, copy the **Session pooler** string and put it
   in `.env` as `SUPABASE_DB_URL`, with your database password in place of the
   placeholder. In a password, write `@` as `%40`, `#` as `%23`, `/` as `%2F`
   and `%` as `%25`, or reset it to letters and numbers.
2. Run from the project folder. PowerShell:

```powershell
$db = (Get-Content .env | Where-Object { $_ -like 'SUPABASE_DB_URL=*' }) -replace '^SUPABASE_DB_URL=', ''
pnpm dlx supabase@3.8.0 db push --remote="$db" --dry-run
pnpm dlx supabase@3.8.0 db push --remote="$db"
```

macOS or Linux:

```bash
db="$(grep '^SUPABASE_DB_URL=' .env | cut -d= -f2- | tr -d '\r')"
pnpm dlx supabase@3.8.0 db push --remote="$db" --dry-run
pnpm dlx supabase@3.8.0 db push --remote="$db"
```

Keep `--remote`: without it, Supabase CLI 3 pushes to the local database.
The direct address (`db.<ref>.supabase.co`) usually needs IPv6, so use the pooler.

Read the dry run first. Take a backup before pushing to a database that already
holds data.

## 5. Run

```bash
pnpm dev
```

Open `http://localhost:3000`, then create an account.

The service worker runs in production builds only. To try offline use:

```bash
pnpm build
pnpm start
```

Open the app, sign in, wait about ten seconds while it saves its pages, then turn
the network off.

## 6. Tests

| Command               | Does                     |
| --------------------- | ------------------------ |
| `pnpm lint`           | ESLint                   |
| `pnpm typecheck`      | TypeScript               |
| `pnpm test:run`       | Unit tests               |
| `pnpm check:coverage` | Unit tests with coverage |

Browser tests create records, so point them at a local or test project only.

1. `pnpm exec playwright install chromium`
2. Create a throwaway account in the app and put it in `.env.local` as
   `E2E_TEST_USER_EMAIL` and `E2E_TEST_USER_PASSWORD`.
3. `pnpm build`
4. `pnpm test:e2e` (Windows; elsewhere `bash e2e/scripts/run.sh`)
5. `pnpm test:e2e:sw` for the offline tests

One account may make 120 reads a minute. A spec file that reloads pages many
times can reach that; run it on its own, or one test at a time with `-g`.

## 7. Deploy

1. Push the migrations (section 4).
2. Set the variables in your host, including `NEXT_PUBLIC_SITE_URL`. The planned
   address is `https://walletshelf.vercel.app` (set it under the Vercel project's
   Domains).
3. In Supabase, under Authentication:
   - set the Site URL to the real address;
   - add `<address>/auth/update-password` and `<address>/auth/callback` to the
     redirect URLs;
   - paste `supabase/templates/recovery.html` into the "Reset password" email;
   - paste `supabase/templates/confirmation.html` into the "Confirm signup" email;
   - connect your own email sender (SMTP).
4. Decide whether new accounts must confirm their email (Authentication ->
   Providers -> Email -> Confirm email). Leaving it on needs the email sender.
5. Set `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` for Production. Without
   them no recurring payment, renewal, instalment or repayment ever becomes due.
6. On an address of your own, change the `id` under `related_applications` in
   `public/manifest.json` to that address. It is how the landing page knows the
   app is installed and offers **Open app**.

`vercel.json` schedules two daily calls; Vercel runs them on production only:

| Path                          | When (IST)  | What it does                                     |
| ----------------------------- | ----------- | ------------------------------------------------ |
| `/api/health/database`        | about 08:30 | Keeps a free Supabase project from pausing       |
| `/api/cron/finance-schedules` | about 00:30 | Creates what is due and posts automatic payments |

To check the second one after deploying, run it once from Vercel (Settings, Cron
Jobs, Run) and read the function log.

### Error alerts (Sentry)

1. Create a free project at sentry.io (platform: Next.js).
2. Set `NEXT_PUBLIC_SENTRY_DSN` in your host and deploy again.
3. In the project's security settings, turn on "Prevent Storing of IP Addresses".
4. Optionally add an uptime monitor on the home page address, to hear when the
   site itself is down. Database trouble arrives as error reports.

The app removes names, emails, amounts, cookies and request contents before a
report is sent (`src/shared/application/error-report.ts`).

Without source maps, a browser error shows minified code. To upload them,
create an organization token in Sentry and set it as `SENTRY_AUTH_TOKEN` for
Production in your host. Set `SENTRY_ORG` and `SENTRY_PROJECT` to your own
names; the defaults in `next.config.ts` belong to this app. The maps are
deleted after the upload.

## 8. Optional parts

| Part                        | Where to look                                                        |
| --------------------------- | -------------------------------------------------------------------- |
| Sign in with Google         | [docs/sso-setup.md](docs/sso-setup.md)                               |
| Push notifications          | [docs/firebase-fcm-setup.md](docs/firebase-fcm-setup.md)             |
| Android wrapper (Capacitor) | `pnpm cap:build`, `pnpm cap:android`. Not being worked on at present |

## 9. If something is wrong

| You see                               | Check                                                                   |
| ------------------------------------- | ----------------------------------------------------------------------- |
| "Continue with Google" fails          | The Google provider is not set up in Supabase                           |
| The password reset link does not work | The redirect URLs and the email template (section 7); a link works once |
| "You are offline" on a page           | The app was not yet saved: go online, open it, wait a few seconds       |
| "Too many requests"                   | The limit of 120 reads a minute; wait a minute                          |
