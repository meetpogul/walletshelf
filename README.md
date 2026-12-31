# WalletShelf

A personal money tracker that keeps working without a network. Add income,
expenses and transfers in a few taps; entries made offline are saved on the
device and sync when you are back online, across all your devices.

**Live app:** <https://walletshelf.vercel.app>

| Document               | What is in it                                              |
| ---------------------- | ---------------------------------------------------------- |
| [SETUP.md](SETUP.md)   | Run it locally, set up the database, deploy, run the tests |
| [PRD.md](PRD.md)       | Who it is for, what it does and the rules it follows       |
| [COLORS.md](COLORS.md) | Colours, logo files and icons                              |
| [TODO.md](TODO.md)     | Open items, known limits and later plans                   |
| [MEMORY.md](MEMORY.md) | Why things are built the way they are                      |

## What it does

| Area        | Features                                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| Everyday    | Accounts and wallets, income, expense and transfer entries, your own categories, filters, monthly overview       |
| Planning    | Budgets, savings goals, projects, wishlist                                                                       |
| Commitments | Loans and EMIs, money lent or borrowed, subscriptions, recurring payments and reminders                          |
| Catching up | Check a balance against the bank, see the difference and record it, without filling in every missed day          |
| Offline     | Installable web app, offline entry, automatic sync; when two devices change the same entry, the newest edit wins |
| Your data   | Download as CSV or JSON, reset your records or delete your account, set, change or reset your password           |

## Built with

| Part           | Choice                                          |
| -------------- | ----------------------------------------------- |
| App            | Next.js 16 (App Router), React 19, TypeScript   |
| Interface      | Tailwind CSS 4, Radix primitives, Lucide icons  |
| Data on screen | TanStack Query, React Hook Form, Zod            |
| Server         | Supabase: Postgres, Auth and row-level security |
| Offline        | IndexedDB, a hand-written service worker        |
| Tests          | Vitest, Testing Library, Playwright             |

## Project layout

| Folder                  | Holds                                                   |
| ----------------------- | ------------------------------------------------------- |
| `src/app`               | Pages and API routes                                    |
| `src/features/<name>`   | One folder per feature: components, rules, server code  |
| `src/components`        | Shared layout and UI pieces                             |
| `src/platform`          | Supabase, IndexedDB, sync and install support           |
| `src/lib`, `src/shared` | Small shared helpers                                    |
| `public/sw.js`          | The service worker                                      |
| `supabase`              | Database migrations, email template, scheduled function |
| `e2e`                   | Browser tests                                           |

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in the Supabase address and publishable key
pnpm dev
```

The database has to be set up first: see [SETUP.md](SETUP.md).

## Security

Every table is protected by row-level security, so an account can only reach its
own rows. Keep the Supabase service role key and Firebase private key out of the
browser and out of Git. If you find a security problem, please report it
privately through the repository's Security tab instead of a public issue.

## Licence

Copyright © 2026 meetpogul.

[GNU Affero General Public License v3.0](LICENSE). You may use, study, change and
share this code. If you share a changed copy, or let people use it over a
network, you must publish your source under the same licence.

Third-party files keep their own licences.
