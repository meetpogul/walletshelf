import {
  getDatabase,
  type StoreName,
  type StoreValue,
  type SyncMeta,
} from "./config";

type Identified = {
  id: string;
};

export async function readAll<TStore extends StoreName>(
  store: TStore,
): Promise<StoreValue<TStore>[]> {
  const db = await getDatabase();

  return db.getAll(store);
}

export async function readOne<TStore extends StoreName>(
  store: TStore,
  id: string,
): Promise<StoreValue<TStore> | undefined> {
  const db = await getDatabase();

  return db.get(store, id);
}

export async function writeAll<TStore extends StoreName>(
  store: TStore,
  rows: StoreValue<TStore>[],
) {
  const db = await getDatabase();
  const tx = db.transaction(store, "readwrite");

  await tx.store.clear();

  for (const row of rows) {
    await tx.store.put(row);
  }

  await tx.done;
}

export async function upsertMany<TStore extends StoreName>(
  store: TStore,
  rows: StoreValue<TStore>[],
) {
  const db = await getDatabase();
  const tx = db.transaction(store, "readwrite");

  for (const row of rows) {
    await tx.store.put(row);
  }

  await tx.done;
}

export async function deleteOne<TStore extends StoreName>(
  store: TStore,
  id: string,
) {
  const db = await getDatabase();

  await db.delete(store, id);
}

export async function readById<TStore extends StoreName>(
  store: TStore,
  id: string,
) {
  return readOne(store, id);
}

export async function replaceWithRows<TStore extends StoreName>(
  store: TStore,
  rows: Array<StoreValue<TStore> & Identified>,
) {
  await writeAll(store, rows);
}

export async function getSyncMeta(store: string): Promise<SyncMeta> {
  const db = await getDatabase();
  const existing = await db.get("_sync_meta", store);

  return (
    existing ?? {
      store,
      lastSyncedAt: null,
      status: "idle",
      error: null,
    }
  );
}

export async function setSyncMeta(
  store: string,
  changes: Partial<Omit<SyncMeta, "store">>,
) {
  const current = await getSyncMeta(store);
  const db = await getDatabase();

  await db.put("_sync_meta", {
    ...current,
    ...changes,
    store,
  });
}
