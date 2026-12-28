import { z } from "zod";

import "@/shared/domain/plain-errors";

import { DEVICE_TYPES } from "./constants";

const optionalTextFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}, z.string().nullable());

const requiredTextFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}, z.string().min(1));

const positiveAmountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  const normalized = value.replace(/,/g, "").trim();
  return normalized.length > 0 ? Number(normalized) : null;
}, z.number().finite().positive().nullable());

const dateFromForm = z
  .string()
  .min(1, "Choose a valid date.")
  .refine(
    (value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
    "Choose a valid date.",
  );

const checkboxFromForm = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }

  return value === "on" || value === "true";
}, z.boolean());

export const scheduledEventIdSchema = z.object({
  id: requiredTextFromForm,
});

export const confirmScheduledEventSchema = z.object({
  applyPenalty: checkboxFromForm,
  id: requiredTextFromForm,
  actualAmount: positiveAmountFromForm,
  postedDate: dateFromForm,
  note: optionalTextFromForm,
});

export const skipScheduledEventSchema = z.object({
  id: requiredTextFromForm,
  note: optionalTextFromForm,
});

export const rescheduleScheduledEventSchema = z.object({
  id: requiredTextFromForm,
  newDueDate: dateFromForm,
  note: optionalTextFromForm,
});

export const registerDeviceTokenSchema = z.object({
  fcmToken: requiredTextFromForm,
  deviceType: z.enum(DEVICE_TYPES, "Choose a valid device type."),
  deviceName: optionalTextFromForm,
});

export type ConfirmScheduledEventInput = Omit<
  z.output<typeof confirmScheduledEventSchema>,
  "applyPenalty"
> & {
  applyPenalty?: boolean;
};
export type SkipScheduledEventInput = z.output<typeof skipScheduledEventSchema>;
export type RescheduleScheduledEventInput = z.output<
  typeof rescheduleScheduledEventSchema
>;
export type RegisterDeviceTokenInput = z.output<
  typeof registerDeviceTokenSchema
>;
