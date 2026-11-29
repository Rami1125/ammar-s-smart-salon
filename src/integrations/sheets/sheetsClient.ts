import type { Session } from "@supabase/supabase-js";
import { getGasWebAppUrl } from "./config";

const STORAGE_KEY = "ammar_salon_gas_session_v1";

type StoredAdminSession = {
  token: string;
  admin: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
};

type GasEnvelope<T = unknown> = {
  ok: boolean;
  data?: T;
  error?: string;
};

type QueryResult = {
  data: unknown;
  error: { message: string } | null;
  count?: number;
};

type QueryFilter =
  | { kind: "eq"; col: string; val: unknown }
  | { kind: "gte"; col: string; val: unknown }
  | { kind: "lt"; col: string; val: unknown };

function todayInIsrael(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

function inferDayFromRange(startIso?: unknown, endIso?: unknown): string {
  if (typeof startIso === "string" && typeof endIso === "string") {
    const s = new Date(startIso).getTime();
    const e = new Date(endIso).getTime();
    if (Number.isFinite(s) && Number.isFinite(e)) {
      const mid = new Date((s + e) / 2);
      return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(mid);
    }
  }
  return todayInIsrael();
}

function readStoredSession(): StoredAdminSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAdminSession;
    if (!parsed?.token || !parsed?.admin?.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredSession(session: StoredAdminSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function toSupabaseSession(stored: StoredAdminSession | null): Session | null {
  if (!stored) return null;
  return {
    access_token: stored.token,
    refresh_token: stored.token,
    expires_in: 21600,
    expires_at: Math.floor(Date.now() / 1000) + 21600,
    token_type: "bearer",
    user: {
      id: stored.admin.id,
      aud: "authenticated",
      role: "authenticated",
      email: stored.admin.email,
      app_metadata: { role: stored.admin.role },
      user_metadata: { name: stored.admin.name },
      created_at: new Date().toISOString(),
    },
  };
}

function getApiEndpoint(): string {
  if (typeof window !== "undefined") {
    return "/api/gas";
  }
  return getGasWebAppUrl();
}

async function gasGet<T = unknown>(
  action: string,
  params: Record<string, string | number | boolean | undefined> = {},
): Promise<GasEnvelope<T>> {
  const endpoint = getApiEndpoint();
  const search = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) {
      search.set(k, String(v));
    }
  }
  const url = `${endpoint}?${search.toString()}`;
  const res = await fetch(url, {
    method: "GET",
    redirect: "follow",
  });
  const text = await res.text();
  return JSON.parse(text) as GasEnvelope<T>;
}

async function gasPost<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
  token?: string | null,
): Promise<GasEnvelope<T>> {
  const endpoint = getApiEndpoint();
  const bodyObj: Record<string, unknown> = { action, ...payload };
  if (token) bodyObj["token"] = token;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(bodyObj),
    redirect: "follow",
  });
  const text = await res.text();
  return JSON.parse(text) as GasEnvelope<T>;
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a ?? "").localeCompare(String(b ?? ""));
}

class SheetsTableBuilder implements PromiseLike<QueryResult> {
  private readonly table: string;
  private readonly getToken: () => string | null;
  private op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private selectOpts: { count?: "exact"; head?: boolean } | undefined;
  private payload: unknown;
  private filters: QueryFilter[] = [];
  private orderBy: { col: string; ascending: boolean } | undefined;
  private limitCount: number | undefined;

  constructor(table: string, getToken: () => string | null) {
    this.table = table;
    this.getToken = getToken;
  }

  select(_columns = "*", opts?: { count?: "exact"; head?: boolean }) {
    this.op = "select";
    this.selectOpts = opts;
    return this;
  }

  insert(values: Record<string, unknown>) {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  upsert(values: Record<string, unknown>) {
    this.op = "upsert";
    this.payload = values;
    return this;
  }

  update(values: Record<string, unknown>) {
    this.op = "update";
    this.payload = values;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push({ kind: "eq", col, val });
    return this;
  }

  gte(col: string, val: unknown) {
    this.filters.push({ kind: "gte", col, val });
    return this;
  }

  lt(col: string, val: unknown) {
    this.filters.push({ kind: "lt", col, val });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy = { col, ascending: opts?.ascending !== false };
    return this;
  }

  limit(n: number) {
    this.limitCount = n;
    return this;
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private applyClientFilters(rows: Record<string, unknown>[]): Record<string, unknown>[] {
    let matched = rows.filter((row) => {
      for (const f of this.filters) {
        const v = row[f.col];
        if (f.kind === "eq" && v !== f.val) return false;
        if (f.kind === "gte" && compareValues(v, f.val) < 0) return false;
        if (f.kind === "lt" && compareValues(v, f.val) >= 0) return false;
      }
      return true;
    });
    if (this.orderBy) {
      const { col, ascending } = this.orderBy;
      matched = [...matched].sort((a, b) => {
        const cmp = compareValues(a[col], b[col]);
        return ascending ? cmp : -cmp;
      });
    }
    if (this.limitCount !== undefined) {
      matched = matched.slice(0, this.limitCount);
    }
    return matched;
  }

  private async execute(): Promise<QueryResult> {
    try {
      const token = this.getToken();

      if (this.table === "services" || this.table === "products") {
        if (this.op === "select") {
          const res = await gasGet<{
            services: Record<string, unknown>[];
            products: Record<string, unknown>[];
          }>("getCatalog");
          if (!res.ok) return { data: null, error: { message: res.error || "LOAD_FAILED" } };
          const rawRows =
            this.table === "services" ? (res.data?.services ?? []) : (res.data?.products ?? []);
          const out = this.applyClientFilters(rawRows);
          return { data: out, error: null };
        }

        if (this.op === "insert") {
          const action = this.table === "services" ? "adminSaveService" : "adminSaveProduct";
          const res = await gasPost(action, this.payload as Record<string, unknown>, token);
          if (!res.ok) return { data: null, error: { message: res.error || "SAVE_FAILED" } };
          return { data: [res.data], error: null };
        }

        if (this.op === "update") {
          const idFilter = this.filters.find((f) => f.kind === "eq" && f.col === "id");
          const action = this.table === "services" ? "adminSaveService" : "adminSaveProduct";
          const res = await gasPost(
            action,
            { id: idFilter?.val, ...(this.payload as Record<string, unknown>) },
            token,
          );
          if (!res.ok) return { data: null, error: { message: res.error || "UPDATE_FAILED" } };
          return { data: null, error: null };
        }
      }

      if (this.table === "working_days") {
        if (this.op === "select") {
          const res = token
            ? await gasPost<Record<string, unknown>[]>("adminGetDays", {}, token)
            : await gasGet<Record<string, unknown>[]>("getOpenDays");
          if (!res.ok) return { data: null, error: { message: res.error || "LOAD_FAILED" } };
          const out = this.applyClientFilters(res.data ?? []);
          return { data: out, error: null };
        }
        if (this.op === "upsert") {
          const res = await gasPost(
            "adminUpsertDay",
            this.payload as Record<string, unknown>,
            token,
          );
          if (!res.ok) return { data: null, error: { message: res.error || "UPSERT_FAILED" } };
          return { data: [res.data], error: null };
        }
        if (this.op === "delete") {
          const dayFilter = this.filters.find((f) => f.kind === "eq" && f.col === "day");
          const res = await gasPost("adminDeleteDay", { day: dayFilter?.val }, token);
          if (!res.ok) return { data: null, error: { message: res.error || "DELETE_FAILED" } };
          return { data: null, error: null };
        }
      }

      if (this.table === "appointments") {
        if (this.op === "select" && this.selectOpts?.head) {
          const res = await gasPost<{
            today: number;
            pending: number;
            completed: number;
            vipReady: number;
          }>("adminDashboard", {}, token);
          if (!res.ok) return { data: null, error: { message: res.error || "LOAD_FAILED" } };
          const statusFilter = this.filters.find((f) => f.kind === "eq" && f.col === "status");
          const count =
            statusFilter?.val === "PENDING"
              ? (res.data?.pending ?? 0)
              : statusFilter?.val === "COMPLETED"
                ? (res.data?.completed ?? 0)
                : (res.data?.today ?? 0);
          return { data: null, error: null, count };
        }

        if (this.op === "select") {
          const gteFilter = this.filters.find((f) => f.kind === "gte" && f.col === "starts_at");
          const ltFilter = this.filters.find((f) => f.kind === "lt" && f.col === "starts_at");
          const day = inferDayFromRange(gteFilter?.val, ltFilter?.val);
          const res = await gasPost<Record<string, unknown>[]>(
            "adminGetAppointments",
            { day },
            token,
          );
          if (!res.ok) return { data: null, error: { message: res.error || "LOAD_FAILED" } };
          const mapped = (res.data ?? []).map((a) => {
            const cust = a["customer"] as Record<string, unknown> | null;
            const svc = a["service"] as Record<string, unknown> | null;
            const prods = Array.isArray(a["products"])
              ? (a["products"] as Record<string, unknown>[])
              : [];
            return {
              ...a,
              customers: cust
                ? {
                    full_name: cust["full_name"],
                    phone: cust["phone"],
                    completed_visits: cust["completed_visits"],
                  }
                : null,
              services: svc ? { name_ar: svc["name_ar"], name_he: svc["name_he"] } : null,
              appointment_products: prods.map((p) => ({
                products: { name_ar: p["name_ar"], name_he: p["name_he"] },
              })),
            };
          });
          return { data: mapped, error: null };
        }
      }

      if (this.table === "customers" && this.op === "select") {
        const res = await gasPost<Record<string, unknown>[]>("adminGetCustomers", {}, token);
        if (!res.ok) return { data: null, error: { message: res.error || "LOAD_FAILED" } };
        const out = this.applyClientFilters(res.data ?? []);
        return { data: out, error: null };
      }

      if (this.table === "blocked_times") {
        if (this.op === "select") {
          const res = await gasPost<Record<string, unknown>[]>("adminGetBlocks", {}, token);
          if (!res.ok) return { data: null, error: { message: res.error || "LOAD_FAILED" } };
          const out = this.applyClientFilters(res.data ?? []);
          return { data: out, error: null };
        }
        if (this.op === "delete") {
          const idFilter = this.filters.find((f) => f.kind === "eq" && f.col === "id");
          const res = await gasPost("adminDeleteBlock", { id: idFilter?.val }, token);
          if (!res.ok) return { data: null, error: { message: res.error || "DELETE_FAILED" } };
          return { data: null, error: null };
        }
      }

      return { data: [], error: null };
    } catch (err) {
      return {
        data: null,
        error: { message: err instanceof Error ? err.message : String(err) },
      };
    }
  }
}

export function createSheetsSupabaseClient() {
  const authListeners = new Set<(event: string, session: Session | null) => void>();

  const getToken = () => readStoredSession()?.token ?? null;

  const notifyAuth = (event: string, session: Session | null) => {
    for (const cb of authListeners) {
      cb(event, session);
    }
  };

  return {
    from(table: string) {
      return new SheetsTableBuilder(table, getToken);
    },

    async rpc(fn: string, args: Record<string, unknown> = {}): Promise<QueryResult> {
      try {
        const token = getToken();

        if (fn === "get_availability") {
          const res = await gasGet("getAvailability", {
            day: String(args["_day"] ?? ""),
            service_id: String(args["_service_id"] ?? ""),
          });
          if (!res.ok) return { data: null, error: { message: res.error || "LOAD_FAILED" } };
          return { data: res.data ?? [], error: null };
        }

        if (fn === "book_appointment") {
          const res = await gasPost("bookAppointment", {
            service_id: args["_service_id"],
            day: args["_day"],
            time: args["_time"],
            full_name: args["_full_name"],
            phone: args["_phone"],
            language: args["_language"],
            notes: args["_notes"],
            product_ids: args["_product_ids"],
          });
          if (!res.ok) return { data: null, error: { message: res.error || "BOOK_FAILED" } };
          return { data: res.data, error: null };
        }

        if (fn === "get_vip_card") {
          const res = await gasGet("getVipCard", {
            phone: String(args["_phone"] ?? ""),
            member_no: Number(args["_member_no"]),
          });
          if (!res.ok) return { data: null, error: { message: res.error || "VIP_FAILED" } };
          return { data: res.data ?? null, error: null };
        }

        if (fn === "is_admin") {
          if (!token) return { data: false, error: null };
          const res = await gasPost<{ admin: { role: string } | null }>("adminSession", {}, token);
          const valid = Boolean(res.ok && res.data?.admin?.role === "admin");
          if (!valid) {
            writeStoredSession(null);
            notifyAuth("SIGNED_OUT", null);
          }
          return { data: valid, error: null };
        }

        if (fn === "admin_set_status") {
          const res = await gasPost(
            "adminSetStatus",
            {
              appointment_id: args["_appointment_id"],
              status: args["_status"],
            },
            token,
          );
          if (!res.ok) return { data: null, error: { message: res.error || "STATUS_FAILED" } };
          return { data: res.data, error: null };
        }

        if (fn === "admin_redeem_reward") {
          const res = await gasPost(
            "adminRedeemReward",
            { customer_id: args["_customer_id"] },
            token,
          );
          if (!res.ok) return { data: null, error: { message: res.error || "REDEEM_FAILED" } };
          return { data: res.data, error: null };
        }

        if (fn === "admin_block_time") {
          const res = await gasPost(
            "adminBlockTime",
            {
              day: args["_day"],
              from: args["_from"],
              to: args["_to"],
              reason: args["_reason"],
            },
            token,
          );
          if (!res.ok) return { data: null, error: { message: res.error || "BLOCK_FAILED" } };
          return { data: res.data, error: null };
        }

        return { data: null, error: { message: `Unknown RPC: ${fn}` } };
      } catch (err) {
        return {
          data: null,
          error: { message: err instanceof Error ? err.message : String(err) },
        };
      }
    },

    auth: {
      async getSession() {
        const stored = readStoredSession();
        return { data: { session: toSupabaseSession(stored) }, error: null };
      },

      onAuthStateChange(cb: (event: string, session: Session | null) => void) {
        authListeners.add(cb);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                authListeners.delete(cb);
              },
            },
          },
        };
      },

      async signInWithPassword({ email, password }: { email: string; password: string }) {
        try {
          const res = await gasPost<StoredAdminSession>("adminLogin", { email, password });
          if (!res.ok || !res.data?.token) {
            const msg =
              res.error === "INVALID_CREDENTIALS"
                ? "Invalid login credentials"
                : res.error || "Invalid login credentials";
            return { data: { session: null, user: null }, error: { message: msg } };
          }
          writeStoredSession(res.data);
          const session = toSupabaseSession(res.data)!;
          notifyAuth("SIGNED_IN", session);
          return { data: { session, user: session.user }, error: null };
        } catch (err) {
          return {
            data: { session: null, user: null },
            error: { message: err instanceof Error ? err.message : String(err) },
          };
        }
      },

      async signUp({ email, password }: { email: string; password: string }) {
        try {
          const res = await gasPost<StoredAdminSession>("adminRegisterFirst", {
            email,
            password,
            name: email.split("@")[0] || "עמאר",
          });
          if (!res.ok || !res.data?.token) {
            const msg =
              res.error === "WEAK_PASSWORD"
                ? "Password should be at least 8 characters"
                : res.error === "ADMIN_ALREADY_EXISTS"
                  ? "כבר קיים חשבון מנהל בגיליון — יש להתחבר עם האימייל והסיסמה / يوجد حساب مدير بالفعل، يرجى تسجيل الدخول"
                  : res.error === "EMAIL_EXISTS"
                    ? "האימייל הזה כבר רשום כמנהל / هذا البريد مسجل بالفعل"
                    : res.error || "Sign up failed";
            return { data: { session: null, user: null }, error: { message: msg } };
          }
          writeStoredSession(res.data);
          const session = toSupabaseSession(res.data)!;
          notifyAuth("SIGNED_IN", session);
          return { data: { session, user: session.user }, error: null };
        } catch (err) {
          return {
            data: { session: null, user: null },
            error: { message: err instanceof Error ? err.message : String(err) },
          };
        }
      },

      async signOut() {
        const token = getToken();
        writeStoredSession(null);
        notifyAuth("SIGNED_OUT", null);
        if (token) {
          gasPost("adminLogout", {}, token).catch(() => {});
        }
        return { error: null };
      },
    },
  };
}

export type CustomerProfile = {
  id: string;
  member_no: number;
  full_name: string;
  phone: string;
  language: "ar" | "he";
  completed_visits: number;
  rewards_redeemed: number;
  threshold: number;
  stamps: number;
  reward_available: boolean;
  device_id?: string;
  onesignal_id?: string;
};

export type CustomerAppointment = {
  id: string;
  code: string;
  service_id: string;
  service_name_he: string;
  service_name_ar: string;
  day: string;
  time: string;
  starts_at: string;
  ends_at: string;
  duration_min: number;
  price: number;
  products: Array<{ id: string; name_ar: string; name_he: string; price: number }>;
  products_total: number;
  status: string;
  notes: string;
  stamped: boolean;
};

export type CustomerLoginResponse = {
  customer: CustomerProfile;
  appointments: CustomerAppointment[];
};

export type RescheduleResult = {
  id: string;
  code: string;
  starts_at: string;
  ends_at: string;
  day: string;
  time: string;
  old_day: string;
  old_time: string;
};

export async function customerLoginByPhoneApi(params: {
  phone: string;
  full_name?: string;
  language: "ar" | "he";
  device_id?: string;
  onesignal_id?: string;
  device_platform?: string;
}): Promise<CustomerLoginResponse> {
  const res = await gasPost<CustomerLoginResponse>("customerLoginByPhone", params);
  if (!res.ok || !res.data) {
    throw new Error(res.error || "LOGIN_FAILED");
  }
  return res.data;
}

export async function getCustomerAppointmentsApi(phone: string): Promise<CustomerAppointment[]> {
  const res = await gasGet<CustomerAppointment[]>("getCustomerAppointments", { phone });
  if (!res.ok) {
    throw new Error(res.error || "LOAD_FAILED");
  }
  return res.data ?? [];
}

export async function rescheduleAppointmentApi(params: {
  appointment_id: string;
  phone: string;
  day: string;
  time: string;
  notes?: string;
}): Promise<RescheduleResult> {
  const res = await gasPost<RescheduleResult>("rescheduleAppointment", params);
  if (!res.ok || !res.data) {
    throw new Error(res.error || "RESCHEDULE_FAILED");
  }
  return res.data;
}
