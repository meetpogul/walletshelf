# 07 — Database Schema

## Overview

All tables use Supabase (PostgreSQL). Every table has:

- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id UUID REFERENCES auth.users(id)` — RLS enforced on all tables
- `created_at TIMESTAMPTZ DEFAULT now()`
- `updated_at TIMESTAMPTZ DEFAULT now()`
- `is_deleted BOOLEAN DEFAULT false`
- `deleted_at TIMESTAMPTZ DEFAULT null`

RLS policy on all tables: `user_id = auth.uid()` for SELECT, INSERT, UPDATE.

---

## Core Tables

### `recurring_rules`

The central scheduling table. All repeating events reference this.

```sql
CREATE TABLE recurring_rules (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID REFERENCES auth.users(id) NOT NULL,

  name              TEXT NOT NULL,
  type              TEXT NOT NULL CHECK (type IN (
                      'standard', 'loan', 'subscription', 'debt', 'notification_only'
                    )),
  amount_type       TEXT NOT NULL CHECK (amount_type IN ('fixed', 'variable')),
  amount            NUMERIC(14,2),                        -- null if variable
  ledger_action     TEXT NOT NULL CHECK (ledger_action IN (
                      'auto_post', 'manual_approval', 'none'
                    )),

  frequency         TEXT NOT NULL CHECK (frequency IN (
                      'daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'custom'
                    )),
  custom_interval_days INT,                               -- used if frequency = 'custom'
  next_due_date     DATE NOT NULL,
  end_date          DATE,                                 -- null = no end

  linked_account_id UUID REFERENCES accounts(id),
  category_id       UUID REFERENCES categories(id),
  notes             TEXT,

  is_active         BOOLEAN DEFAULT true,
  is_deleted        BOOLEAN DEFAULT false,
  deleted_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);
```

---

### `scheduled_events`

One record per occurrence of a recurring rule. Tracks whether the event has been actioned.

```sql
CREATE TABLE scheduled_events (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID REFERENCES auth.users(id) NOT NULL,
  recurring_rule_id UUID REFERENCES recurring_rules(id) NOT NULL,

  due_date          DATE NOT NULL,
  idempotency_key   TEXT UNIQUE NOT NULL,  -- rule_id::due_date (YYYY-MM-DD)

  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
                      'pending', 'confirmed', 'skipped', 'overdue', 'auto_posted'
                    )),
  actual_amount     NUMERIC(14,2),         -- filled when user confirms (for variable rules)
  posted_date       DATE,                  -- actual date transaction was posted
  transaction_id    UUID REFERENCES transactions(id),

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);
```

---

### `transactions`

The ledger. Every real monetary event is stored here.

```sql
CREATE TABLE transactions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID REFERENCES auth.users(id) NOT NULL,
  account_id            UUID REFERENCES accounts(id) NOT NULL,

  amount                NUMERIC(14,2) NOT NULL,           -- INR amount
  type                  TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  direction             TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),

  -- Foreign currency fields (nullable)
  foreign_amount        NUMERIC(14,2),
  foreign_currency      TEXT CHECK (foreign_currency IN ('USD', 'CAD', 'EUR')),
  exchange_rate         NUMERIC(10,4),
  rate_source           TEXT CHECK (rate_source IN ('api', 'manual')),

  -- Source linkage (all nullable — only one populated per transaction)
  recurring_rule_id     UUID REFERENCES recurring_rules(id),
  scheduled_event_id    UUID REFERENCES scheduled_events(id),
  loan_id               UUID REFERENCES loans(id),
  debt_id               UUID REFERENCES debts(id),
  debt_event_id         UUID REFERENCES debt_events(id),
  subscription_id       UUID REFERENCES subscriptions(id),

  category_id           UUID REFERENCES categories(id),
  notes                 TEXT,
  transaction_date      DATE NOT NULL,                    -- date of actual transaction (may differ from posted_date)

  is_deleted            BOOLEAN DEFAULT false,
  deleted_at            TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);
```

### `transaction_splits`

For EMI transactions that split into principal + interest.

```sql
CREATE TABLE transaction_splits (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id  UUID REFERENCES transactions(id) NOT NULL,
  label           TEXT NOT NULL,      -- e.g., "Principal", "Interest", "Foreclosure Charge"
  amount          NUMERIC(14,2) NOT NULL,
  category_id     UUID REFERENCES categories(id),
  created_at      TIMESTAMPTZ DEFAULT now()
);
```

---

## Loans Tables

### `loans`

```sql
CREATE TABLE loans (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES auth.users(id) NOT NULL,
  recurring_rule_id   UUID REFERENCES recurring_rules(id) NOT NULL,
  linked_account_id   UUID REFERENCES accounts(id) NOT NULL,

  loan_name           TEXT NOT NULL,
  loan_type           TEXT NOT NULL CHECK (loan_type IN ('bank', 'informal')),
  informal_mode       TEXT CHECK (informal_mode IN (
                        'no_interest', 'flat_interest', 'interest_only', 'reducing_balance'
                      )),                               -- null if loan_type = 'bank'

  principal_amount    NUMERIC(14,2) NOT NULL,
  outstanding_balance NUMERIC(14,2) NOT NULL,           -- updated after each payment
  interest_rate       NUMERIC(6,4),                     -- annual %, null if no_interest mode
  interest_type       TEXT CHECK (interest_type IN ('reducing', 'flat')),
  emi_amount          NUMERIC(14,2),
  tenure_months       INT,

  penalty_type        TEXT CHECK (penalty_type IN ('flat_fee', 'compounding')),
  penalty_amount      NUMERIC(14,2),                    -- used for flat_fee type

  start_date          DATE NOT NULL,
  first_emi_date      DATE NOT NULL,

  status              TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
                        'active', 'closed', 'foreclosed'
                      )),
  closed_at           TIMESTAMPTZ,

  is_deleted          BOOLEAN DEFAULT false,
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);
```

### `loan_rate_history`

Tracks interest rate changes mid-loan.

```sql
CREATE TABLE loan_rate_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id         UUID REFERENCES loans(id) NOT NULL,
  old_rate        NUMERIC(6,4) NOT NULL,
  new_rate        NUMERIC(6,4) NOT NULL,
  old_emi         NUMERIC(14,2),
  new_emi         NUMERIC(14,2),
  changed_at      DATE NOT NULL,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);
```

### `loan_prepayments`

Extra payments beyond the standard EMI.

```sql
CREATE TABLE loan_prepayments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id             UUID REFERENCES loans(id) NOT NULL,
  transaction_id      UUID REFERENCES transactions(id),
  amount              NUMERIC(14,2) NOT NULL,
  prepayment_mode     TEXT NOT NULL CHECK (prepayment_mode IN ('reduce_emi', 'reduce_tenure')),
  payment_date        DATE NOT NULL,
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT now()
);
```

---

## Debts Tables

### `debts`

One record per person-debt relationship (or per separate debt if user chooses to split).

```sql
CREATE TABLE debts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES auth.users(id) NOT NULL,
  recurring_rule_id   UUID REFERENCES recurring_rules(id),  -- null if no repayment schedule

  person_name         TEXT NOT NULL,
  notes               TEXT,

  -- Running totals (computed from debt_events, cached here for performance)
  total_given         NUMERIC(14,2) NOT NULL DEFAULT 0,     -- sum of all debit events
  total_received      NUMERIC(14,2) NOT NULL DEFAULT 0,     -- sum of all credit events
  -- net_balance = total_given - total_received (computed, not stored)

  has_interest        BOOLEAN DEFAULT false,
  interest_rate       NUMERIC(6,4),
  interest_mode       TEXT CHECK (interest_mode IN ('simple', 'compounding')),

  status              TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
                        'active', 'settled', 'archived'
                      )),

  is_deleted          BOOLEAN DEFAULT false,
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);
```

### `debt_events`

Every event on a debt account (disbursement, repayment, settlement, interest accrual).

```sql
CREATE TABLE debt_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_id         UUID REFERENCES debts(id) NOT NULL,
  user_id         UUID REFERENCES auth.users(id) NOT NULL,
  transaction_id  UUID REFERENCES transactions(id),         -- null for non-cash events

  event_type      TEXT NOT NULL CHECK (event_type IN (
                    'i_gave', 'they_gave', 'i_repaid', 'they_repaid',
                    'settlement', 'interest_accrual', 'top_up', 'adjustment'
                  )),
  amount          NUMERIC(14,2) NOT NULL,
  reduces_side    TEXT CHECK (reduces_side IN ('given_side', 'received_side', 'net')),
                                                            -- for repayment events only
  event_date      DATE NOT NULL,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);
```

### `debt_reschedule_log`

History of all reschedule actions on a debt's recurring schedule.

```sql
CREATE TABLE debt_reschedule_log (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_id             UUID REFERENCES debts(id) NOT NULL,
  scheduled_event_id  UUID REFERENCES scheduled_events(id),
  original_due_date   DATE NOT NULL,
  new_due_date        DATE NOT NULL,
  rescheduled_at      TIMESTAMPTZ DEFAULT now(),
  notes               TEXT
);
```

---

## Subscriptions Table

### `subscriptions`

```sql
CREATE TABLE subscriptions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES auth.users(id) NOT NULL,
  recurring_rule_id   UUID REFERENCES recurring_rules(id) NOT NULL,
  linked_account_id   UUID REFERENCES accounts(id) NOT NULL,

  subscription_name   TEXT NOT NULL,
  provider_url        TEXT,
  auto_debit          BOOLEAN DEFAULT false,

  -- Foreign currency (optional)
  foreign_currency    TEXT CHECK (foreign_currency IN ('USD', 'CAD', 'EUR')),
  foreign_amount      NUMERIC(14,2),                    -- null if INR only

  trial_end_date      DATE,                             -- null if no trial

  status              TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
                        'active', 'cancelled', 'paused'
                      )),
  cancelled_at        TIMESTAMPTZ,

  is_deleted          BOOLEAN DEFAULT false,
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);
```

---

## Notifications Tables

### `notifications`

```sql
CREATE TABLE notifications (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID REFERENCES auth.users(id) NOT NULL,
  scheduled_event_id    UUID REFERENCES scheduled_events(id),

  type                  TEXT NOT NULL CHECK (type IN (
                          'loan_emi', 'debt_repayment', 'subscription_renewal',
                          'recurring_bill', 'interest_accrual', 'overdue', 'info'
                        )),
  title                 TEXT NOT NULL,
  body                  TEXT NOT NULL,

  related_entity_type   TEXT CHECK (related_entity_type IN (
                          'loan', 'debt', 'subscription', 'recurring_rule'
                        )),
  related_entity_id     UUID,

  status                TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
                          'pending', 'sent', 'delivered', 'failed'
                        )),
  is_read               BOOLEAN DEFAULT false,
  read_at               TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);
```

### `device_tokens`

```sql
CREATE TABLE device_tokens (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID REFERENCES auth.users(id) NOT NULL,
  fcm_token         TEXT NOT NULL,
  device_type       TEXT NOT NULL CHECK (device_type IN ('android', 'ios', 'web')),
  device_name       TEXT,
  last_refreshed_at TIMESTAMPTZ DEFAULT now(),
  is_active         BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE (user_id, fcm_token)
);
```

---

## Key Indexes

```sql
-- Scheduling engine
CREATE INDEX idx_recurring_rules_next_due ON recurring_rules(next_due_date) WHERE is_active = true AND is_deleted = false;

-- Idempotency
CREATE UNIQUE INDEX idx_scheduled_events_idempotency ON scheduled_events(idempotency_key);

-- Debt event lookups
CREATE INDEX idx_debt_events_debt_id ON debt_events(debt_id);

-- Notification delivery
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_device_tokens_user_active ON device_tokens(user_id) WHERE is_active = true;

-- Transaction lookups by source
CREATE INDEX idx_transactions_loan ON transactions(loan_id) WHERE loan_id IS NOT NULL;
CREATE INDEX idx_transactions_debt ON transactions(debt_id) WHERE debt_id IS NOT NULL;
CREATE INDEX idx_transactions_subscription ON transactions(subscription_id) WHERE subscription_id IS NOT NULL;
```
