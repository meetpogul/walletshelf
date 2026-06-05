import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Simple dynamic mock DB store on global
if (typeof global !== "undefined" && !(global as any)._mockDb) {
  (global as any)._mockDb = {
    accounts: [],
    categories: [],
    transactions: [],
    budgets: [],
    goals: [],
    projects: [],
    loans: [],
    recurring: [],
    profiles: [],
  };
}

class MockQueryBuilder {
  private table: string;
  private data: any[];

  constructor(table: string) {
    this.table = table;
    const db = (global as any)._mockDb || {};
    this.data = db[table] || [];
  }

  select() {
    return this;
  }

  eq(column: string, value: any) {
    this.data = this.data.filter((item) => {
      if (column === "is_active" && item[column] === undefined) return true;
      return item[column] === value;
    });
    return this;
  }

  neq(column: string, value: any) {
    this.data = this.data.filter((item) => item[column] !== value);
    return this;
  }

  gt(column: string, value: any) {
    this.data = this.data.filter((item) => item[column] > value);
    return this;
  }

  gte(column: string, value: any) {
    this.data = this.data.filter((item) => item[column] >= value);
    return this;
  }

  lt(column: string, value: any) {
    this.data = this.data.filter((item) => item[column] < value);
    return this;
  }

  lte(column: string, value: any) {
    this.data = this.data.filter((item) => item[column] <= value);
    return this;
  }

  is(column: string, value: any) {
    this.data = this.data.filter((item) => item[column] === value);
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    const asc = options?.ascending !== false;
    this.data = [...this.data].sort((a, b) => {
      const valA = a[column];
      const valB = b[column];
      if (valA === valB) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;
      if (typeof valA === "string") {
        return asc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return asc ? valA - valB : valB - valA;
    });
    return this;
  }

  limit(count: number) {
    this.data = this.data.slice(0, count);
    return this;
  }

  async insert(values: any) {
    const array = Array.isArray(values) ? values : [values];
    const inserted: any[] = [];
    const db = (global as any)._mockDb;
    for (const val of array) {
      const newItem = {
        id: val.id || randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true,
        ...val,
      };
      db[this.table] = db[this.table] || [];
      db[this.table].push(newItem);
      inserted.push(newItem);
    }
    return {
      data: Array.isArray(values) ? inserted : inserted[0],
      error: null,
    };
  }

  async update(values: any) {
    const db = (global as any)._mockDb;
    const dbList = db[this.table] || [];
    const idsToUpdate = new Set(this.data.map((item) => item.id));
    const updated: any[] = [];
    for (let i = 0; i < dbList.length; i++) {
      if (idsToUpdate.has(dbList[i].id)) {
        dbList[i] = {
          ...dbList[i],
          ...values,
          updated_at: new Date().toISOString(),
        };
        updated.push(dbList[i]);
      }
    }
    return { data: updated, error: null };
  }

  async delete() {
    const idsToDelete = new Set(this.data.map((item) => item.id));
    const db = (global as any)._mockDb;
    db[this.table] = (db[this.table] || []).filter(
      (item: any) => !idsToDelete.has(item.id),
    );
    return { data: this.data, error: null };
  }

  then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    const db = (global as any)._mockDb || {};
    const populatedData = this.data.map((item) => {
      const copy = { ...item };
      if (this.table === "transactions") {
        if (!copy.accounts && copy.account_id) {
          const accounts = db["accounts"] || [];
          const act = accounts.find((a: any) => a.id === copy.account_id);
          copy.accounts = act
            ? { id: act.id, name: act.name, type: act.type }
            : null;
        }
        if (!copy.categories && copy.category_id) {
          const categories = db["categories"] || [];
          const cat = categories.find((c: any) => c.id === copy.category_id);
          copy.categories = cat
            ? {
                id: cat.id,
                name: cat.name,
                icon: cat.icon,
                type: cat.type,
                color: cat.color,
              }
            : null;
        }
      }
      return copy;
    });
    return Promise.resolve({ data: populatedData, error: null }).then(
      onfulfilled,
      onrejected,
    );
  }

  async single() {
    const item = this.data[0];
    if (!item) {
      return { data: null, error: { message: "Not found" } };
    }
    const copy = { ...item };
    const db = (global as any)._mockDb || {};
    if (this.table === "transactions") {
      if (!copy.accounts && copy.account_id) {
        const accounts = db["accounts"] || [];
        const act = accounts.find((a: any) => a.id === copy.account_id);
        copy.accounts = act
          ? { id: act.id, name: act.name, type: act.type }
          : null;
      }
      if (!copy.categories && copy.category_id) {
        const categories = db["categories"] || [];
        const cat = categories.find((c: any) => c.id === copy.category_id);
        copy.categories = cat
          ? {
              id: cat.id,
              name: cat.name,
              icon: cat.icon,
              type: cat.type,
              color: cat.color,
            }
          : null;
      }
    }
    return { data: copy, error: null };
  }
}

const mockAuth = {
  getUser: async () => ({
    data: {
      user: {
        id: "offline-user-id",
        email: "meet.pogul.test@gmail.com",
        user_metadata: { full_name: "Test User" },
      },
    },
    error: null,
  }),
  getSession: async () => ({
    data: {
      session: {
        user: {
          id: "offline-user-id",
          email: "meet.pogul.test@gmail.com",
        },
      },
    },
    error: null,
  }),
  signUp: async (credentials: any) => ({
    data: {
      user: { id: "offline-user-id", email: credentials.email },
      session: { user: { id: "offline-user-id", email: credentials.email } },
    },
    error: null,
  }),
  signInWithPassword: async (credentials: any) => ({
    data: {
      user: { id: "offline-user-id", email: credentials.email },
      session: { user: { id: "offline-user-id", email: credentials.email } },
    },
    error: null,
  }),
  signOut: async () => ({ error: null }),
  signInWithOAuth: async () => ({ data: { url: "/" }, error: null }),
};

function createMockSupabaseClient() {
  return {
    auth: mockAuth,
    from: (table: string) => new MockQueryBuilder(table),
  };
}

let isSupabaseReachable: boolean | null = null;

async function checkReachability(): Promise<boolean> {
  if (isSupabaseReachable !== null) {
    return isSupabaseReachable;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    isSupabaseReachable = false;
    return false;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    // Ping a simple health endpoint or url root
    await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
    });
    clearTimeout(timer);
    isSupabaseReachable = true;
  } catch {
    isSupabaseReachable = false;
  }
  return isSupabaseReachable;
}

/**
 * If using Fluid compute: Don't put this client in a global variable. Always create a new client within each
 * function when using it.
 */
export async function createClient() {
  const reachable = await checkReachability();
  if (!reachable) {
    return createMockSupabaseClient() as any;
  }

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    },
  );
}
