"use client";

import { createContext } from "react";

// Set by a sheet around a form, so a successful save can close it.
export const FormDoneContext = createContext<
  ((message: string) => void) | null
>(null);
