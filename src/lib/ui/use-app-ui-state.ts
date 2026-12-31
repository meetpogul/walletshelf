"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export type AppUiState = {
  activeModal: string | null;
  isMoreDrawerOpen: boolean;
  isTransactionDrawerOpen: boolean;
  transactionDrawerType: "expense" | "income" | "transfer";
  // Preselected in the add form; the usual account when not given.
  transactionDrawerAccountId?: string;
};

const APP_UI_QUERY_KEY = ["ui"] as const;

const initialAppUiState: AppUiState = {
  activeModal: null,
  isMoreDrawerOpen: false,
  isTransactionDrawerOpen: false,
  transactionDrawerType: "expense",
};

export function useAppUiState() {
  const queryClient = useQueryClient();
  const { data = initialAppUiState } = useQuery({
    queryKey: APP_UI_QUERY_KEY,
    queryFn: () => initialAppUiState,
    initialData: initialAppUiState,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const updateState = useCallback(
    (changes: Partial<AppUiState>) => {
      queryClient.setQueryData<AppUiState>(APP_UI_QUERY_KEY, (current) => ({
        ...(current ?? initialAppUiState),
        ...changes,
      }));
    },
    [queryClient],
  );

  const setActiveModal = useCallback(
    (activeModal: string | null) => updateState({ activeModal }),
    [updateState],
  );

  const setMoreDrawerOpen = useCallback(
    (isMoreDrawerOpen: boolean) => updateState({ isMoreDrawerOpen }),
    [updateState],
  );

  const setTransactionDrawerOpen = useCallback(
    (
      isTransactionDrawerOpen: boolean,
      transactionDrawerType: AppUiState["transactionDrawerType"] = "expense",
      transactionDrawerAccountId?: string,
    ) =>
      updateState({
        isTransactionDrawerOpen,
        transactionDrawerType,
        transactionDrawerAccountId,
      }),
    [updateState],
  );

  return {
    ...data,
    setActiveModal,
    setMoreDrawerOpen,
    setTransactionDrawerOpen,
  };
}

export { APP_UI_QUERY_KEY, initialAppUiState };
