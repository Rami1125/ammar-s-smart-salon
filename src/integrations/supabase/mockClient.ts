import type { Session } from "@supabase/supabase-js";
import type { Database } from "./types";

type Tables = Database["public"]["Tables"];
type ServiceRow = Tables["services"]["Row"];
type ProductRow = Tables["products"]["Row"];
type WorkingDayRow = Tables["working_days"]["Row"];
type CustomerRow = Tables["customers"]["Row"];
type AppointmentRow = Tables["appointments"]["Row"];
type AppointmentProductRow = Tables["appointment_products"]["Row"];
type BlockedTimeRow = Tables["blocked_times"]["Row"];
type BusinessSettingsRow = Tables["business_settings"]["Row"];
type ApptStatus = Database["public"]["Enums"]["appt_status"];

function todayInIsrael(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

function addDays(day: string, offset: number): string {
  const dt = new Date(`${day}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + offset);
  return dt.toISOString().slice(0, 10);
}

function israelLocalToDate(day: string, time: string): Date {
  const [y = 2026, m = 1, d = 1] = day.split("-").map(Number);
  const [hh = 0, mm = 0] = time.split(":").map(Number);
  const utcGuess = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(utcGuess);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const hourVal = get("hour") === 24 ? 0 : get("hour");
  const shown = Date.UTC(get("year"), get("month") - 1, get("day"), hourVal, get("minute"));
  const diff = shown - utcGuess.getTime();
  return new Date(utcGuess.getTime() - diff);
}

function formatTimeIsrael(dt: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(dt);
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function makeCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "A");
}

function cleanPhone(raw: string): string {
  return raw.replace(/[^0-9+]/g, "").replace(/^\+972/, "0");
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

interface MockStore {
  settings: BusinessSettingsRow;
  services: ServiceRow[];
  products: ProductRow[];
  working_days: WorkingDayRow[];
  customers: CustomerRow[];
  appointments: AppointmentRow[];
  appointment_products: AppointmentProductRow[];
  blocked_times: BlockedTimeRow[];
  nextMemberNo: number;
  session: Session | null;
  authListeners: Set<(event: string, session: Session | null) => void>;
}

function createInitialStore(): MockStore {
  const today = todayInIsrael();
  const workingDays: WorkingDayRow[] = Array.from({ length: 7 }, (_, i) => ({
    day: addDays(today, i),
    open_time: "09:00:00",
    close_time: "20:00:00",
    updated_at: new Date().toISOString(),
  }));

  const services: ServiceRow[] = [
    {
      id: "11111111-1111-4111-8111-111111111101",
      category: "haircut_adult",
      name_ar: "حلاقة رجالي",
      name_he: "תספורת גבר",
      price: 60,
      duration_min: 20,
      active: true,
      sort: 1,
      image_key: "fade",
    },
    {
      id: "11111111-1111-4111-8111-111111111102",
      category: "haircut_child",
      name_ar: "حلاقة ولد",
      name_he: "תספורת ילד",
      price: 40,
      duration_min: 20,
      active: true,
      sort: 2,
      image_key: "kid",
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      category: "beard",
      name_ar: "ترتيب لحية",
      name_he: "סידור זקן",
      price: 30,
      duration_min: 20,
      active: true,
      sort: 3,
      image_key: "designs",
    },
    {
      id: "11111111-1111-4111-8111-111111111104",
      category: "haircut_adult",
      name_ar: "حلاقة + لحية",
      name_he: "תספורת + זקן",
      price: 80,
      duration_min: 40,
      active: true,
      sort: 4,
      image_key: "salon",
    },
    {
      id: "11111111-1111-4111-8111-111111111105",
      category: "facial",
      name_ar: "تنظيف بشرة للوجه",
      name_he: "טיפול פנים",
      price: 90,
      duration_min: 40,
      active: true,
      sort: 5,
      image_key: "black-mask",
    },
  ];

  const products: ProductRow[] = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      name_ar: "واكس للشعر",
      name_he: "ווקס לשיער",
      price: 45,
      active: true,
      sort: 1,
      image_key: "gel",
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      name_ar: "زيت لحية",
      name_he: "שמן זקן",
      price: 55,
      active: true,
      sort: 2,
      image_key: "gel",
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      name_ar: "شامبو رجالي",
      name_he: "שמפו לגבר",
      price: 40,
      active: true,
      sort: 3,
      image_key: "gel",
    },
  ];

  const sampleCustomer: CustomerRow = {
    id: "33333333-3333-4333-8333-333333333301",
    member_no: 1,
    full_name: "أحمد منصور",
    phone: "0521234567",
    language: "ar",
    completed_visits: 7,
    rewards_redeemed: 0,
    created_at: new Date().toISOString(),
    last_visit: new Date().toISOString(),
  };

  return {
    settings: {
      id: true,
      default_duration_min: 20,
      vip_threshold: 10,
      fixed_rest_day: "NONE",
      hours_mode: "CUSTOM",
      whatsapp: "+972525887877",
      location: "Tayibe, Israel",
      timezone: "Asia/Jerusalem",
      vip_reward_ar: "حلاقة مجانية",
      vip_reward_he: "תספורת חינם",
    },
    services,
    products,
    working_days: workingDays,
    customers: [sampleCustomer],
    appointments: [],
    appointment_products: [],
    blocked_times: [],
    nextMemberNo: 2,
    session: null,
    authListeners: new Set(),
  };
}

let sharedStore: MockStore | undefined;
function getStore(): MockStore {
  if (!sharedStore) {
    sharedStore = createInitialStore();
  }
  return sharedStore;
}

type QueryFilter =
  | { kind: "eq"; col: string; val: unknown }
  | { kind: "gte"; col: string; val: unknown }
  | { kind: "lt"; col: string; val: unknown };

type QueryResult = {
  data: unknown;
  error: { message: string } | null;
  count?: number;
};

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a ?? "").localeCompare(String(b ?? ""));
}

function getField(row: Record<string, unknown>, col: string): unknown {
  return row[col];
}

class MockTableBuilder implements PromiseLike<QueryResult> {
  private readonly table: string;
  private readonly store: MockStore;
  private op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private selectStr = "*";
  private selectOpts: { count?: "exact"; head?: boolean } | undefined;
  private payload: unknown;
  private filters: QueryFilter[] = [];
  private orderBy: { col: string; ascending: boolean } | undefined;
  private limitCount: number | undefined;

  constructor(table: string, store: MockStore) {
    this.table = table;
    this.store = store;
  }

  select(columns = "*", opts?: { count?: "exact"; head?: boolean }) {
    this.op = "select";
    this.selectStr = columns;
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

  private getRows(): Record<string, unknown>[] {
    switch (this.table) {
      case "services":
        return this.store.services as unknown as Record<string, unknown>[];
      case "products":
        return this.store.products as unknown as Record<string, unknown>[];
      case "working_days":
        return this.store.working_days as unknown as Record<string, unknown>[];
      case "customers":
        return this.store.customers as unknown as Record<string, unknown>[];
      case "appointments":
        return this.store.appointments as unknown as Record<string, unknown>[];
      case "appointment_products":
        return this.store.appointment_products as unknown as Record<string, unknown>[];
      case "blocked_times":
        return this.store.blocked_times as unknown as Record<string, unknown>[];
      case "business_settings":
        return [this.store.settings as unknown as Record<string, unknown>];
      default:
        return [];
    }
  }

  private setRows(rows: Record<string, unknown>[]) {
    switch (this.table) {
      case "services":
        this.store.services = rows as unknown as ServiceRow[];
        break;
      case "products":
        this.store.products = rows as unknown as ProductRow[];
        break;
      case "working_days":
        this.store.working_days = rows as unknown as WorkingDayRow[];
        break;
      case "customers":
        this.store.customers = rows as unknown as CustomerRow[];
        break;
      case "appointments":
        this.store.appointments = rows as unknown as AppointmentRow[];
        break;
      case "blocked_times":
        this.store.blocked_times = rows as unknown as BlockedTimeRow[];
        break;
    }
  }

  private matches(row: Record<string, unknown>): boolean {
    for (const f of this.filters) {
      const v = getField(row, f.col);
      if (f.kind === "eq" && v !== f.val) return false;
      if (f.kind === "gte" && compareValues(v, f.val) < 0) return false;
      if (f.kind === "lt" && compareValues(v, f.val) >= 0) return false;
    }
    return true;
  }

  private hydrateRow(row: Record<string, unknown>): Record<string, unknown> {
    if (this.table !== "appointments") return { ...row };
    const hydrated: Record<string, unknown> = { ...row };
    if (this.selectStr.includes("customers(")) {
      const cust = this.store.customers.find((c) => c.id === row["customer_id"]) ?? null;
      hydrated["customers"] = cust
        ? {
            full_name: cust.full_name,
            phone: cust.phone,
            completed_visits: cust.completed_visits,
          }
        : null;
    }
    if (this.selectStr.includes("services(")) {
      const svc = this.store.services.find((s) => s.id === row["service_id"]) ?? null;
      hydrated["services"] = svc ? { name_ar: svc.name_ar, name_he: svc.name_he } : null;
    }
    if (this.selectStr.includes("appointment_products(")) {
      const links = this.store.appointment_products.filter((ap) => ap.appointment_id === row["id"]);
      hydrated["appointment_products"] = links.map((ap) => {
        const prod = this.store.products.find((p) => p.id === ap.product_id) ?? null;
        return {
          products: prod ? { name_ar: prod.name_ar, name_he: prod.name_he } : null,
        };
      });
    }
    return hydrated;
  }

  private async execute(): Promise<QueryResult> {
    const rows = this.getRows();

    if (this.op === "select") {
      let matched = rows.filter((r) => this.matches(r));
      if (this.orderBy) {
        const { col, ascending } = this.orderBy;
        matched = [...matched].sort((a, b) => {
          const cmp = compareValues(getField(a, col), getField(b, col));
          return ascending ? cmp : -cmp;
        });
      }
      if (this.limitCount !== undefined) {
        matched = matched.slice(0, this.limitCount);
      }
      const totalCount = matched.length;
      if (this.selectOpts?.head) {
        return { data: null, error: null, count: totalCount };
      }
      const out = matched.map((r) => this.hydrateRow(r));
      if (this.selectOpts?.count === "exact") {
        return { data: out, error: null, count: totalCount };
      }
      return { data: out, error: null };
    }

    if (this.op === "insert") {
      const item = { ...(this.payload as Record<string, unknown>) };
      if (!item["id"]) item["id"] = makeUuid();
      if (this.table === "services" && item["active"] === undefined) item["active"] = true;
      if (this.table === "services" && item["image_key"] === undefined) item["image_key"] = null;
      if (this.table === "products" && item["active"] === undefined) item["active"] = true;
      if (this.table === "products" && item["image_key"] === undefined) item["image_key"] = null;
      rows.push(item);
      return { data: [item], error: null };
    }

    if (this.op === "upsert") {
      const item = { ...(this.payload as Record<string, unknown>) };
      if (this.table === "working_days") {
        const idx = rows.findIndex((r) => r["day"] === item["day"]);
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], ...item };
        } else {
          rows.push(item);
        }
      } else {
        rows.push(item);
      }
      return { data: [item], error: null };
    }

    if (this.op === "update") {
      const patch = this.payload as Record<string, unknown>;
      for (let i = 0; i < rows.length; i++) {
        const current = rows[i];
        if (current && this.matches(current)) {
          rows[i] = { ...current, ...patch };
        }
      }
      return { data: null, error: null };
    }

    if (this.op === "delete") {
      const kept = rows.filter((r) => !this.matches(r));
      this.setRows(kept);
      return { data: null, error: null };
    }

    return { data: null, error: null };
  }
}

function makeMockSession(email: string): Session {
  const userId = "00000000-0000-4000-8000-000000000001";
  return {
    access_token: "mock-admin-token",
    refresh_token: "mock-refresh-token",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: {
      id: userId,
      aud: "authenticated",
      role: "authenticated",
      email,
      app_metadata: {},
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  };
}

export function createMockSupabaseClient() {
  const store = getStore();

  const notifyAuth = (event: string, session: Session | null) => {
    for (const cb of store.authListeners) {
      cb(event, session);
    }
  };

  return {
    from(table: string) {
      return new MockTableBuilder(table, store);
    },

    async rpc(fn: string, args: Record<string, unknown> = {}): Promise<QueryResult> {
      try {
        if (fn === "get_availability") {
          const day = String(args["_day"] ?? "");
          const serviceId = String(args["_service_id"] ?? "");
          const wd = store.working_days.find((w) => w.day === day);
          if (!wd) return { data: [], error: null };

          const step = store.settings.default_duration_min;
          const svc = store.services.find((s) => s.id === serviceId && s.active);
          const dur = svc ? svc.duration_min : step;

          let cursor = israelLocalToDate(day, wd.open_time);
          const closeTs = israelLocalToDate(day, wd.close_time);
          const nowMs = Date.now();
          const out: { slot_time: string; starts_at: string; state: string }[] = [];

          while (cursor.getTime() + dur * 60_000 <= closeTs.getTime()) {
            const startMs = cursor.getTime();
            const endMs = startMs + dur * 60_000;
            let state = "free";
            if (startMs <= nowMs) {
              state = "past";
            } else if (
              store.blocked_times.some((b) =>
                rangesOverlap(
                  new Date(b.starts_at).getTime(),
                  new Date(b.ends_at).getTime(),
                  startMs,
                  endMs,
                ),
              )
            ) {
              state = "blocked";
            } else if (
              store.appointments.some(
                (a) =>
                  a.status !== "CANCELLED" &&
                  a.status !== "NO_SHOW" &&
                  rangesOverlap(
                    new Date(a.starts_at).getTime(),
                    new Date(a.ends_at).getTime(),
                    startMs,
                    endMs,
                  ),
              )
            ) {
              state = "booked";
            }
            out.push({
              slot_time: formatTimeIsrael(cursor),
              starts_at: cursor.toISOString(),
              state,
            });
            cursor = new Date(startMs + step * 60_000);
          }
          return { data: out, error: null };
        }

        if (fn === "book_appointment") {
          const fullName = String(args["_full_name"] ?? "").trim();
          if (fullName.length < 2 || fullName.length > 80) {
            return { data: null, error: { message: "INVALID_NAME" } };
          }
          const cleanedPhone = cleanPhone(String(args["_phone"] ?? ""));
          if (!/^05[0-9]{8}$/.test(cleanedPhone)) {
            return { data: null, error: { message: "INVALID_PHONE" } };
          }
          const lang = args["_language"] === "he" ? "he" : "ar";
          const notes = typeof args["_notes"] === "string" ? args["_notes"].trim() : "";
          if (notes.length > 300) {
            return { data: null, error: { message: "INVALID_NOTES" } };
          }
          const time = String(args["_time"] ?? "");
          if (!/^[0-2][0-9]:[0-5][0-9]$/.test(time)) {
            return { data: null, error: { message: "INVALID_TIME" } };
          }
          const day = String(args["_day"] ?? "");
          const serviceId = String(args["_service_id"] ?? "");
          const svc = store.services.find((s) => s.id === serviceId && s.active);
          if (!svc) return { data: null, error: { message: "INVALID_SERVICE" } };
          const wd = store.working_days.find((w) => w.day === day);
          if (!wd) return { data: null, error: { message: "DAY_CLOSED" } };

          const openDate = israelLocalToDate(day, wd.open_time);
          const closeDate = israelLocalToDate(day, wd.close_time);
          const startDate = israelLocalToDate(day, time);
          const endDate = new Date(startDate.getTime() + svc.duration_min * 60_000);

          if (startDate.getTime() < openDate.getTime() || endDate.getTime() > closeDate.getTime()) {
            return { data: null, error: { message: "OUTSIDE_HOURS" } };
          }
          if (startDate.getTime() <= Date.now()) {
            return { data: null, error: { message: "PAST_TIME" } };
          }
          if (
            store.blocked_times.some((b) =>
              rangesOverlap(
                new Date(b.starts_at).getTime(),
                new Date(b.ends_at).getTime(),
                startDate.getTime(),
                endDate.getTime(),
              ),
            )
          ) {
            return { data: null, error: { message: "SLOT_BLOCKED" } };
          }
          if (
            store.appointments.some(
              (a) =>
                a.status !== "CANCELLED" &&
                a.status !== "NO_SHOW" &&
                rangesOverlap(
                  new Date(a.starts_at).getTime(),
                  new Date(a.ends_at).getTime(),
                  startDate.getTime(),
                  endDate.getTime(),
                ),
            )
          ) {
            return { data: null, error: { message: "SLOT_TAKEN" } };
          }

          let cust = store.customers.find((c) => c.phone === cleanedPhone);
          if (cust) {
            cust.full_name = fullName;
            cust.language = lang;
          } else {
            cust = {
              id: makeUuid(),
              member_no: store.nextMemberNo++,
              full_name: fullName,
              phone: cleanedPhone,
              language: lang,
              completed_visits: 0,
              rewards_redeemed: 0,
              created_at: new Date().toISOString(),
              last_visit: null,
            };
            store.customers.push(cust);
          }

          const appt: AppointmentRow = {
            id: makeUuid(),
            code: makeCode(),
            customer_id: cust.id,
            service_id: svc.id,
            starts_at: startDate.toISOString(),
            ends_at: endDate.toISOString(),
            duration_min: svc.duration_min,
            price: svc.price,
            status: "PENDING",
            language: lang,
            notes: notes || null,
            stamped: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          store.appointments.push(appt);

          const productIds = Array.isArray(args["_product_ids"])
            ? (args["_product_ids"] as string[])
            : [];
          let productsTotal = 0;
          for (const pid of productIds) {
            const prod = store.products.find((p) => p.id === pid && p.active);
            if (prod) {
              store.appointment_products.push({
                appointment_id: appt.id,
                product_id: prod.id,
                price: prod.price,
              });
              productsTotal += Number(prod.price);
            }
          }

          return {
            data: {
              code: appt.code,
              member_no: cust.member_no,
              starts_at: appt.starts_at,
              ends_at: appt.ends_at,
              duration_min: appt.duration_min,
              service_price: svc.price,
              products_total: productsTotal,
            },
            error: null,
          };
        }

        if (fn === "get_vip_card") {
          const phone = cleanPhone(String(args["_phone"] ?? ""));
          const memberNo = Number(args["_member_no"]);
          const cust = store.customers.find((c) => c.phone === phone && c.member_no === memberNo);
          if (!cust) return { data: null, error: null };
          const th = store.settings.vip_threshold;
          const stamps = cust.completed_visits - cust.rewards_redeemed * th;
          return {
            data: {
              full_name: cust.full_name,
              member_no: cust.member_no,
              completed_visits: cust.completed_visits,
              threshold: th,
              stamps,
              reward_available: stamps >= th,
              rewards_redeemed: cust.rewards_redeemed,
            },
            error: null,
          };
        }

        if (fn === "is_admin") {
          return { data: store.session !== null, error: null };
        }

        if (fn === "admin_set_status") {
          if (!store.session) return { data: null, error: { message: "FORBIDDEN" } };
          const apptId = String(args["_appointment_id"] ?? "");
          const status = String(args["_status"] ?? "") as ApptStatus;
          const appt = store.appointments.find((a) => a.id === apptId);
          if (!appt) return { data: null, error: { message: "NOT_FOUND" } };
          if (appt.stamped && status !== "COMPLETED") {
            return { data: null, error: { message: "ALREADY_COMPLETED" } };
          }
          appt.status = status;
          appt.updated_at = new Date().toISOString();
          if (status === "COMPLETED" && !appt.stamped) {
            appt.stamped = true;
            const cust = store.customers.find((c) => c.id === appt.customer_id);
            if (cust) {
              cust.completed_visits += 1;
              cust.last_visit = new Date().toISOString();
              const th = store.settings.vip_threshold;
              return {
                data: {
                  completed_visits: cust.completed_visits,
                  reward_available: cust.completed_visits - cust.rewards_redeemed * th >= th,
                },
                error: null,
              };
            }
          }
          return { data: { status }, error: null };
        }

        if (fn === "admin_redeem_reward") {
          if (!store.session) return { data: null, error: { message: "FORBIDDEN" } };
          const custId = String(args["_customer_id"] ?? "");
          const cust = store.customers.find((c) => c.id === custId);
          if (!cust) return { data: null, error: { message: "NOT_FOUND" } };
          const th = store.settings.vip_threshold;
          if (cust.completed_visits - cust.rewards_redeemed * th < th) {
            return { data: null, error: { message: "NO_REWARD" } };
          }
          cust.rewards_redeemed += 1;
          return { data: null, error: null };
        }

        if (fn === "admin_block_time") {
          if (!store.session) return { data: null, error: { message: "FORBIDDEN" } };
          const day = String(args["_day"] ?? "");
          const from = String(args["_from"] ?? "");
          const to = String(args["_to"] ?? "");
          const reason = typeof args["_reason"] === "string" ? args["_reason"] : null;
          const block: BlockedTimeRow = {
            id: makeUuid(),
            starts_at: israelLocalToDate(day, from).toISOString(),
            ends_at: israelLocalToDate(day, to).toISOString(),
            reason,
            created_at: new Date().toISOString(),
          };
          store.blocked_times.push(block);
          return { data: block.id, error: null };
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
        return { data: { session: store.session }, error: null };
      },
      onAuthStateChange(cb: (event: string, session: Session | null) => void) {
        store.authListeners.add(cb);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                store.authListeners.delete(cb);
              },
            },
          },
        };
      },
      async signInWithPassword({ email }: { email: string; password: string }) {
        const session = makeMockSession(email);
        store.session = session;
        notifyAuth("SIGNED_IN", session);
        return { data: { session, user: session.user }, error: null };
      },
      async signUp({ email }: { email: string; password: string }) {
        const session = makeMockSession(email);
        store.session = session;
        notifyAuth("SIGNED_IN", session);
        return { data: { session, user: session.user }, error: null };
      },
      async signOut() {
        store.session = null;
        notifyAuth("SIGNED_OUT", null);
        return { error: null };
      },
    },
  };
}
