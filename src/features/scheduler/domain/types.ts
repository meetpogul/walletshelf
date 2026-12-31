import type {
  AMOUNT_TYPES,
  DEVICE_TYPES,
  LEDGER_ACTIONS,
  NOTIFICATION_STATUSES,
  NOTIFICATION_TYPES,
  RELATED_ENTITY_TYPES,
  SCHEDULE_KINDS,
  SCHEDULED_EVENT_STATUSES,
} from "./constants";
import type { RecurringFrequency } from "@/features/recurring/domain/types";
import type { EntryType } from "@/features/transactions/domain/types";

export type ScheduleKind = (typeof SCHEDULE_KINDS)[number];
export type AmountType = (typeof AMOUNT_TYPES)[number];
export type LedgerAction = (typeof LEDGER_ACTIONS)[number];
export type ScheduledEventStatus = (typeof SCHEDULED_EVENT_STATUSES)[number];
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];
export type RelatedEntityType = (typeof RELATED_ENTITY_TYPES)[number];
export type DeviceType = (typeof DEVICE_TYPES)[number];

export type SchedulerRule = {
  id: string;
  user_id: string;
  account_id: string | null;
  category_id: string | null;
  transaction_type: EntryType;
  schedule_kind: ScheduleKind;
  amount_type: AmountType;
  amount: number | null;
  ledger_action: LedgerAction;
  frequency: RecurringFrequency | "custom";
  custom_interval_days: number | null;
  next_due_date: string;
  anchor_day?: number | null;
  end_date: string | null;
  name: string;
  note: string | null;
  notification_message: string | null;
  linked_entity_type: RelatedEntityType | null;
  linked_entity_id: string | null;
  is_active: boolean;
};

export type ScheduledEvent = {
  id: string;
  user_id: string;
  recurring_rule_id: string;
  due_date: string;
  idempotency_key: string;
  status: ScheduledEventStatus;
  actual_amount: number | null;
  posted_date: string | null;
  transaction_id: string | null;
  rescheduled_from: string | null;
  action_note: string | null;
  created_at: string;
  updated_at: string;
  loan_penalty?: {
    amount: number;
    type: "compounding" | "flat_fee";
  } | null;
  rule?: Pick<
    SchedulerRule,
    | "amount"
    | "amount_type"
    | "account_id"
    | "category_id"
    | "ledger_action"
    | "name"
    | "schedule_kind"
    | "linked_entity_type"
    | "linked_entity_id"
    | "transaction_type"
  >;
};

export type Notification = {
  id: string;
  user_id: string;
  scheduled_event_id: string | null;
  type: NotificationType;
  title: string;
  body: string;
  related_entity_type: RelatedEntityType | null;
  related_entity_id: string | null;
  status: NotificationStatus;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DeviceToken = {
  id: string;
  user_id: string;
  fcm_token: string;
  device_type: DeviceType;
  device_name: string | null;
  last_refreshed_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
