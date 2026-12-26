import { friendlyMessage } from "./friendly-message";

export type ActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
};

export const emptyActionState: ActionState = {
  ok: false,
  message: "",
};

export const OFFLINE_ACTION_QUEUED_MESSAGE =
  "Saved offline. It will sync when you're back online.";

export function actionError(message: string): ActionState {
  return { ok: false, message: friendlyMessage(message) };
}

export function actionSuccess(message: string): ActionState {
  return { ok: true, message };
}
