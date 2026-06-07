import type { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import type { Money } from "@/shared/domain/value-objects";
import type { NewTransaction } from "@/shared/application/records";
import type {
  DeviceToken,
  Notification,
  NotificationType,
  RelatedEntityType,
  ScheduledEvent,
  SchedulerRule,
} from "../domain/types";

export type NewScheduledEvent = {
  userId: string;
  recurringRuleId: string;
  dueDate: string;
  idempotencyKey: string;
};

export type ScheduledEventActionUpdate = {
  actualAmount?: number | null;
  note?: string | null;
  postedDate?: string | null;
  status: ScheduledEvent["status"];
  transactionId?: string | null;
};

export type NewNotification = {
  userId: string;
  scheduledEventId: string | null;
  type: NotificationType;
  title: string;
  body: string;
  relatedEntityType: RelatedEntityType | null;
  relatedEntityId: string | null;
};

export type RegisterDeviceTokenRecord = {
  userId: string;
  fcmToken: string;
  deviceType: DeviceToken["device_type"];
  deviceName: string | null;
};

export type SchedulerRepository = {
  confirmScheduledEventAtomically?(input: {
    actualAmount: number | null;
    applyPenalty: boolean;
    eventId: string;
    note: string | null;
    postedDate: string;
  }): Promise<{
    status: "already_actioned" | "confirmed" | "confirmed_without_ledger";
    transactionId: string | null;
  }>;
  createScheduledEvent(input: NewScheduledEvent): Promise<{
    created: boolean;
    event: ScheduledEvent;
  }>;
  findScheduledEventByKey(
    idempotencyKey: string,
  ): Promise<ScheduledEvent | null>;
  getScheduledEventWithRule(eventId: string): Promise<{
    event: ScheduledEvent;
    rule: SchedulerRule;
  }>;
  insertNotification(input: NewNotification): Promise<Notification>;
  updateScheduledEvent(
    eventId: string,
    update: ScheduledEventActionUpdate,
  ): Promise<void>;
  rescheduleScheduledEvent(
    eventId: string,
    input: {
      debtId: string | null;
      newDueDate: string;
      note: string | null;
    },
  ): Promise<void>;
  updateRuleExecutionState(
    ruleId: string,
    state: { isActive: boolean; nextDueDate: string },
  ): Promise<void>;
  insertTransaction(transaction: NewTransaction): Promise<{ id: string }>;
  softDeleteTransaction(
    transactionId: string,
    deletedAt: string,
  ): Promise<void>;
  getAccountBalance(accountId: AccountId): Promise<Money>;
  setAccountBalance(accountId: AccountId, balance: Money): Promise<void>;
  registerDeviceToken(input: RegisterDeviceTokenRecord): Promise<void>;
  markEventNotificationsRead(eventId: string, readAt: string): Promise<void>;
};
