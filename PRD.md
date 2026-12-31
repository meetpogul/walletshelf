# Product requirements

## Purpose

Let a person record where their money comes from and goes, in a few seconds,
with or without a network, and see where they stand this month.

## Who it is for

One person tracking their own money, in rupees, mostly on a phone.

## Principles

| Principle                   | What it means here                                           |
| --------------------------- | ------------------------------------------------------------ |
| Adding an entry comes first | Income, expense and transfer are reachable from every screen |
| Never lose an entry         | It is saved on the device first and sent when possible       |
| Same way everywhere         | Every page adds and edits in the same kind of popup          |
| Plain words                 | Messages say what happened and what to do next               |
| The data is the user's      | Export and delete are built in; no analytics or adverts      |

## Core flows

| Flow                     | Steps                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------ |
| Add an expense or income | Amount, account and date; then category; notes and payee are optional                |
| Move money               | Choose Transfer, amount, from and to                                                 |
| See the month            | Dashboard: balances, income and spending, spending by category                       |
| Find an entry            | Search and type filters in view; category, account and date range under More filters |
| Use a second device      | Sign in; entries from both devices merge                                             |

## Features

| Area                        | Requirement                                                                                        |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| Accounts                    | Bank, cash, card and wallet accounts with running balances                                         |
| Balance check               | Enter the real balance, see the +/- gap, save it as unaccounted (not income or spending)           |
| Categories                  | Every account starts with its own editable set, and can add more                                   |
| Budgets                     | A limit per category and period, with progress                                                     |
| Planning                    | Savings goals, projects and a wishlist                                                             |
| Loans and EMIs              | Schedule, payments, outstanding amount                                                             |
| Lent and borrowed           | Who owes whom, part payments, settlement                                                           |
| Subscriptions and recurring | Next due date, reminders, automatic posting where chosen                                           |
| Insights                    | Financial health, trends and a monthly report                                                      |
| Account                     | Email and password or Google sign-in, password reset, export, reset of records, deletion, feedback |

## Rules that hold everywhere

- Amounts are in rupees.
- Dates are typed or picked as DD-MM-YYYY and shown as DD MMM YYYY.
- When two devices change the same entry, the newest edit wins and the person is
  told which change was skipped.
- A long form is split into steps only where it does not fit the screen.
- Nothing important is hidden behind the keyboard or inside a small scrolling box.
- Works on phone, tablet and desktop, and can be installed from the browser.

## Offline

After the first sign-in the app opens without a network, shows saved data, and
takes new and changed income, expense and transfer entries, which are sent later.
Insights are saved on the device too, and show the figures from the last download.

Needs a network: signing in, password reset, export, resetting records, account deletion, exchange
rates, phone alerts, and any detail page that was never opened online.

## Not in scope for now

Bank connections, shared or organisation accounts, payments or subscriptions for
the app itself, and app store releases.

## How we will know it works

People keep using it for their daily entries, and tell us what is missing through
the feedback box in Settings.
