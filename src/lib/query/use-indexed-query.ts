"use client";

import {
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { NotFoundError } from "@/lib/api/errors";
import { useOnline } from "@/lib/ui/use-online";
import {
  deleteOne,
  getSyncMeta,
  readAll,
  readOne,
  setSyncMeta,
  upsertMany,
  writeAll,
} from "@/platform/indexed-db/crud";

import type { StoreName, StoreValue } from "@/platform/indexed-db/config";
import {
  CLIENT_TIMEOUT_MS,
  isOutageStatus,
  SERVER_UNREACHABLE_MESSAGE,
} from "@/shared/application/outage";

type IndexedListQueryOptions<TStore extends StoreName> = {
  queryKey: QueryKey;
  store: TStore;
  url: string;
};

type IndexedOneQueryOptions<TStore extends StoreName> =
  IndexedListQueryOptions<TStore> & {
    id: string;
  };

type IndexedDetailQueryOptions<
  TData,
  TStore extends StoreName,
> = IndexedOneQueryOptions<TStore> & {
  // The device copy is often the shorter list row. This fills in what a detail
  // page reads, so opening it before the server answers does not crash.
  fromCache?: (row: TData) => TData;
};

// The device copy is shown at once but counts as old, so the server is asked
// again: another device may have added entries since it was stored.
function showWhileLoading(
  queryClient: QueryClient,
  queryKey: QueryKey,
  data: unknown,
) {
  if (queryClient.getQueryData(queryKey) === undefined) {
    queryClient.setQueryData(queryKey, data, { updatedAt: 0 });
  }
}

// The device keeps rows by ID. Shown that way they would jump into the server's
// order a moment later, so that order is kept beside them. A row added since
// goes last.
const idOf = (row: unknown) => (row as { id?: string }).id ?? "";

function inServerOrder<TRow>(rows: TRow[], order: string[] = []) {
  const place = new Map(order.map((id, index) => [id, index]));
  const at = (row: TRow) => place.get(idOf(row)) ?? order.length;

  return [...rows].sort((a, b) => at(a) - at(b));
}

export function useIndexedListQuery<TStore extends StoreName>({
  queryKey,
  store,
  url,
}: IndexedListQueryOptions<TStore>) {
  const queryClient = useQueryClient();
  const [cachedData, setCachedData] = useState<StoreValue<TStore>[]>();
  const [hydrated, setHydrated] = useState(false);
  const queryKeyHash = JSON.stringify(queryKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- queryKeyHash keeps equivalent query keys stable across renders.
  const stableQueryKey = useMemo(() => queryKey, [queryKeyHash]);

  useEffect(() => {
    let active = true;

    // An empty list that was downloaded is a real answer; one that never was
    // is not. Only the download record can tell them apart.
    Promise.all([
      readAll(store),
      getSyncMeta(store).catch(() => ({
        lastSyncedAt: null,
        order: undefined,
      })),
    ])
      .then(([stored, meta]) => {
        if (!active) {
          return;
        }

        const cached = inServerOrder(stored, meta.order);
        const known = cached.length > 0 || Boolean(meta.lastSyncedAt);
        setCachedData(known ? cached : undefined);

        if (known) {
          showWhileLoading(queryClient, stableQueryKey, cached);
        }
        setHydrated(true);
      })
      .catch(() => {
        if (active) {
          setHydrated(true);
        }
      });

    return () => {
      active = false;
    };
  }, [queryClient, queryKeyHash, stableQueryKey, store]);

  const result = useQuery({
    enabled: hydrated,
    initialData: cachedData,
    initialDataUpdatedAt: 0,
    queryKey: stableQueryKey,
    queryFn: async () => {
      const rows = await fetchJson<StoreValue<TStore>[]>(url);
      await writeAll(store, rows);
      await setSyncMeta(store, { order: rows.map(idOf) });

      return rows;
    },
  });

  const online = useOnline();
  // Nothing was ever saved here and there is no way to fetch it now.
  const needsInternet = hydrated && !online && result.data === undefined;

  return {
    ...result,
    // Until the device copy has been read it is too early to call anything empty.
    isLoading: needsInternet
      ? false
      : !hydrated && !result.data
        ? true
        : result.isLoading,
    needsInternet,
  };
}

export function useIndexedOneQuery<TStore extends StoreName>({
  id,
  queryKey,
  store,
  url,
}: IndexedOneQueryOptions<TStore>) {
  const queryClient = useQueryClient();
  const [cachedData, setCachedData] = useState<StoreValue<TStore>>();
  const [hydrated, setHydrated] = useState(false);
  const queryKeyHash = JSON.stringify(queryKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- queryKeyHash keeps equivalent query keys stable across renders.
  const stableQueryKey = useMemo(() => queryKey, [queryKeyHash]);

  useEffect(() => {
    let active = true;

    readOne(store, id)
      .then((cached) => {
        if (!active) {
          return;
        }

        setCachedData(cached);

        if (cached) {
          showWhileLoading(queryClient, stableQueryKey, cached);
        }
        setHydrated(true);
      })
      .catch(() => {
        if (active) {
          setHydrated(true);
        }
      });

    return () => {
      active = false;
    };
  }, [id, queryClient, queryKeyHash, stableQueryKey, store]);

  return useQuery({
    enabled: hydrated && Boolean(id),
    initialData: cachedData,
    initialDataUpdatedAt: 0,
    queryKey: stableQueryKey,
    queryFn: async () => {
      const row = await fetchJson<StoreValue<TStore>>(url);
      await upsertMany(store, [row]);

      return row;
    },
  });
}

export function useIndexedDetailQuery<
  TData extends { id: string },
  TStore extends StoreName,
>({
  fromCache,
  id,
  queryKey,
  store,
  url,
}: IndexedDetailQueryOptions<TData, TStore>) {
  const queryClient = useQueryClient();
  const [cachedData, setCachedData] = useState<TData>();
  const [hydrated, setHydrated] = useState(false);
  const queryKeyHash = JSON.stringify(queryKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- queryKeyHash keeps equivalent query keys stable across renders.
  const stableQueryKey = useMemo(() => queryKey, [queryKeyHash]);

  useEffect(() => {
    let active = true;

    readOne(store, id)
      .then((cached) => {
        if (!active) {
          return;
        }

        const data = cached as unknown as TData | undefined;
        const row = data && fromCache ? fromCache(data) : data;
        setCachedData(row);

        if (row) {
          showWhileLoading(queryClient, stableQueryKey, row);
        }
        setHydrated(true);
      })
      .catch(() => {
        if (active) {
          setHydrated(true);
        }
      });

    return () => {
      active = false;
    };
  }, [fromCache, id, queryClient, queryKeyHash, stableQueryKey, store]);

  return useQuery({
    enabled: hydrated && Boolean(id),
    initialData: cachedData,
    initialDataUpdatedAt: 0,
    queryKey: stableQueryKey,
    queryFn: async () => {
      try {
        const row = await fetchJson<TData>(url);
        await upsertMany(store, [row as unknown as StoreValue<TStore>]);

        return row;
      } catch (error) {
        if (!(error instanceof NotFoundError)) throw error;

        // Gone from the server, so the saved copy is out of date.
        await deleteOne(store, id);
        return null;
      }
    },
  });
}

function loadFailureMessage(status: number) {
  if (status === 401) return "Your sign-in has expired. Sign in again.";
  if (status === 429) return "Too many requests. Wait a minute, then retry.";
  if (isOutageStatus(status)) return SERVER_UNREACHABLE_MESSAGE;

  return "Couldn't load the latest data.";
}

export async function fetchJson<TData>(url: string): Promise<TData> {
  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
  } catch {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }

  if (!response.ok) {
    // Shown to the person as it is, so it says what to do.
    const message = loadFailureMessage(response.status);
    if (response.status === 404) throw new NotFoundError(message);

    throw new Error(message);
  }

  return response.json() as Promise<TData>;
}
