import type { AuthMode } from "./types";

export const AUTH_MODES = ["signin", "signup"] as const satisfies AuthMode[];

export const AUTH_MODE_LABELS: Record<AuthMode, string> = {
  signin: "Sign in",
  signup: "Sign up",
};

export const AUTH_TOGGLE_LABELS: Record<AuthMode, string> = {
  signin: "Don't have an account? Sign up",
  signup: "Already have an account? Sign in",
};

// Matches Supabase's own minimum.
export const MIN_PASSWORD_LENGTH = 6;

// Typed to confirm that an account is to be removed.
export const DELETE_CONFIRMATION = "DELETE";
export const RESET_CONFIRMATION = "RESET";
