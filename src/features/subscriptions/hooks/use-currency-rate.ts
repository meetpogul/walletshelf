"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/query/use-indexed-query";

import type { FOREIGN_CURRENCIES } from "../domain/constants";

type ForeignCurrency = (typeof FOREIGN_CURRENCIES)[number];

type CurrencyRate = {
  base: string;
  date: string;
  quote: "INR";
  rate: number;
};

export function useCurrencyRate(currency: ForeignCurrency, enabled: boolean) {
  return useQuery({
    enabled,
    queryFn: () =>
      fetchJson<CurrencyRate>(`/api/currency/rate?from=${currency}`),
    queryKey: ["currency-rate", currency, "INR"],
    staleTime: 60 * 60 * 1000,
  });
}
