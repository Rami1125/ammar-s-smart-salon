import type { AuthChangeEvent, Session, SupabaseClient, User } from "@supabase/supabase-js";
import { normalizeIsraeliPhone } from "@/lib/config";
import type { Database } from "./types";

type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
type ProductRow = Database["public"]["Tables"]["products"]["Row"];
type WorkingDayRow = Database["public"]["Tables"]["working_days"]["Row"];
type CustomerRow = Database["public"]["Tables"]["customers"]["Row"];
type AppointmentRow = Database["public"]["Tables"]["appointments"]["Row"];
type AppointmentProductRow = Database["public"]["Tables"]["appointment_products"]["Row"];
type BlockedTimeRow = Database["public"]["Tables"]["blocked_times"]["Row"];
type ApptStatus = Database["public"]["Enums"]["appt_status"];

interface MockUserRecord {
  id: string;
  email: string;
  password: string;
  isAdmin: boolean;
}

interface MockState {
  services: ServiceRow[];
  products: ProductRow[];
  working_days: WorkingDayRow[];
  customers: CustomerRow[];
  appointments: AppointmentRow[];
  appointment_products: AppointmentProductRow[];
  blocked_times: BlockedTimeRow[];
  users: MockUserRecord[];
  currentUserId: string | null;
  nextMemberNo: number;
}

const STORAGE_KEY = "ammar_salon_mock_db_v1";

function israelToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

function addDaysToDay(day: string, offset: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + offset));
  return dt.toISOString().slice(0, 10);
}

function israelOffsetMinutes(utcMs: number): number {
  const d = new Date(utcMs);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    timeZoneName: "shortOffset",
  }).formatToParts(d);
  const tz = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT+2";
  const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(tz);
  if (!m) return 120;
  const sign = m[1] === "-" ? -1 : 1;
  return sign * (Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0));
}

function israelLocalToDate(day: string, timeHHMM: string): Date {
  const [y, mo, da] = day.split("-").map(Number);
  const [hh, mm] = timeHHMM.split(":").map(Number);
  const approxUtc = Date.UTC(y ?? 2026, (mo ?? 1) - 1, da ?? 1, hh ?? 0, mm ?? 0, 0);
  const offsetMin = israelOffsetMinutes(approxUtc);
  return new Date(approxUtc - offsetMin * 60_000);
}

function formatIsraelHHMM(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function makeCode(): string {
  return Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, "0");
}

function createSeedState(): MockState {
  const today = israelToday();
  const workingDays: WorkingDayRow[] = Array.from({ length: 7 }, (_, i) => ({
    day: addDaysToDay(today, i),
    open_time: "09:00:00",
    close_time: "19:00:00",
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
      image_key: "team",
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
      image_key: "salon",
    },
  ];

  return {
    services,
    products,
    working_days: workingDays,
    customers: [],
    appointments: [],
    appointment_products: [],
    blocked_times: [],
    users: [],
    currentUserId: null,
    nextMemberNo: 1,
  };
}

let memoryState: MockState | null = null;

function loadState(): MockState {
  if (typeof window === "undefined") {
    if (!memoryState) memoryState = createSeedState();
    return memoryState;
  }
  if (memoryState) return memoryState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      memoryState = JSON.parse(raw) as MockState;
      return memoryState;
    }
  } catch {
    // ignore storage read failures
  }
  memoryState = createSeedState();
  saveState(memoryState);
  return memoryState;
}

function saveState(state: MockState): void {
  memoryState = state;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage write failures
    }
  }
}

function makeSession(userRec: MockUserRecord): Session {
  const user: User = {
    id: userRec.id,
    app_metadata: { provider: "email" },
    user_metadata: {},
    aud: "authenticated",
    created_at: new Date().toISOString(),
    email: userRec.email,
  };
  return {
    access_token: `mock-token-${userRec.id}`,
    refresh_token: `mock-refresh-${userRec.id}`,
    expires_in: 3600,
    token_type: "bearer",
    user,
  };
}

type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;
const authListeners = new Set<AuthListener>();

function emitAuth(event: AuthChangeEvent, session: Session | null) {
  for (const cb of authListeners) {
    try {
      cb(event, session);
    } catch {
      // ignore listener errors
    }
  }
}

function overlaps(aStartMs: number, aEndMs: number, bStartMs: number, bEndMs: number): boolean {
  return aStartMs < bEndMs && bStartMs < aEndMs;
}

function timeToMinutes(t: string): number {
  const [hh, mm] = t.slice(0, 5).split(":").map(Number);
  return (hh ?? 0) * 60 + (mm ?? 0);
}

type QueryResponse<T> = {
  data: T;
  error: { message: string } | null;
  count?: number;
};

class MockQueryBuilder<T extends Record<string, unknown>> implements PromiseLike<
  QueryResponse<T[]>
> {
  private readonly table: keyof Pick<
    MockState,
    "services" | "products" | "working_days" | "customers" | "appointments" | "blocked_times"
  >;
  private filters: Array<(row: Record<string, unknown>) => boolean> = [];
  private orderBy: { column: string; ascending: boolean } | null = null;
  private limitVal: number | null = null;
  private selectOpts: { count?: "exact"; head?: boolean } = {};
  private selectClause = "*";
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private payload: unknown = null;

  constructor(
    table: keyof Pick<
      MockState,
      "services" | "products" | "working_days" | "customers" | "appointments" | "blocked_times"
    >,
  ) {
    this.table = table;
  }

  select(columns = "*", opts?: { count?: "exact"; head?: boolean }) {
    this.op = "select";
    this.selectClause = columns;
    if (opts) this.selectOpts = opts;
    return this;
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]) {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  update(values: Record<string, unknown>) {
    this.op = "update";
    this.payload = values;
    return this;
  }

  upsert(values: Record<string, unknown> | Record<string, unknown>[]) {
    this.op = "upsert";
    this.payload = values;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  gte(column: string, value: string) {
    this.filters.push((row) => String(row[column] ?? "") >= value);
    return this;
  }

  lt(column: string, value: string) {
    this.filters.push((row) => String(row[column] ?? "") < value);
    return this;
  }

  order(column: string, opts?: { ascending?: boolean }) {
    this.orderBy = { column, ascending: opts?.ascending !== false };
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  private run(): QueryResponse<T[]> {
    const state = loadState();
    if (this.op === "insert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const rows = state[this.table] as unknown as Record<string, unknown>[];
      const inserted: Record<string, unknown>[] = [];
      for (const raw of items) {
        const item = { ...(raw as Record<string, unknown>) };
        if (this.table !== "working_days" && !item["id"]) {
          item["id"] = makeUuid();
        }
        if (
          (this.table === "services" || this.table === "products") &&
          item["active"] === undefined
        ) {
          item["active"] = true;
        }
        if (this.table === "services" && item["image_key"] === undefined) {
          item["image_key"] = null;
        }
        if (this.table === "products" && item["image_key"] === undefined) {
          item["image_key"] = null;
        }
        rows.push(item);
        inserted.push(item);
      }
      saveState(state);
      return { data: inserted as T[], error: null };
    }

    if (this.op === "upsert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const rows = state[this.table] as unknown as Record<string, unknown>[];
      const keyCol = this.table === "working_days" ? "day" : "id";
      for (const raw of items) {
        const item = { ...(raw as Record<string, unknown>) };
        const idx = rows.findIndex((r) => r[keyCol] === item[keyCol]);
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], ...item };
        } else {
          rows.push(item);
        }
      }
      saveState(state);
      return { data: items as T[], error: null };
    }

    if (this.op === "update") {
      const patch = this.payload as Record<string, unknown>;
      const rows = state[this.table] as unknown as Record<string, unknown>[];
      const updated: Record<string, unknown>[] = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r && this.filters.every((fn) => fn(r))) {
          const next = { ...r, ...patch };
          rows[i] = next;
          updated.push(next);
        }
      }
      saveState(state);
      return { data: updated as T[], error: null };
    }

    if (this.op === "delete") {
      const rows = state[this.table] as unknown as Record<string, unknown>[];
      const kept = rows.filter((r) => !this.filters.every((fn) => fn(r)));
      (state[this.table] as unknown as Record<string, unknown>[]) = kept;
      saveState(state);
      return { data: [] as T[], error: null };
    }

    let rows = [...(state[this.table] as unknown as Record<string, unknown>[])];
    rows = rows.filter((r) => this.filters.every((fn) => fn(r)));

    if (this.table === "appointments" && this.selectClause.includes("customers(")) {
      rows = rows.map((a) => {
        const cust = state.customers.find((c) => c.id === a["customer_id"]) ?? null;
        const svc = state.services.find((s) => s.id === a["service_id"]) ?? null;
        const apProds = state.appointment_products
          .filter((ap) => ap.appointment_id === a["id"])
          .map((ap) => ({
            products: state.products.find((p) => p.id === ap.product_id) ?? null,
          }));
        return {
          ...a,
          customers: cust
            ? {
                full_name: cust.full_name,
                phone: cust.phone,
                completed_visits: cust.completed_visits,
              }
            : null,
          services: svc ? { name_ar: svc.name_ar, name_he: svc.name_he } : null,
          appointment_products: apProds,
        };
      });
    }

    if (this.orderBy) {
      const { column, ascending } = this.orderBy;
      rows.sort((a, b) => {
        const av = a[column];
        const bv = b[column];
        if (typeof av === "number" && typeof bv === "number") {
          return ascending ? av - bv : bv - av;
        }
        const as = String(av ?? "");
        const bs = String(bv ?? "");
        return ascending ? as.localeCompare(bs) : bs.localeCompare(as);
      });
    }

    const totalCount = rows.length;
    if (this.limitVal !== null) {
      rows = rows.slice(0, this.limitVal);
    }

    if (this.selectOpts.head) {
      return { data: [] as T[], count: totalCount, error: null };
    }
    return { data: rows as T[], count: totalCount, error: null };
  }

  then<TResult1 = QueryResponse<T[]>, TResult2 = never>(
    onfulfilled?: ((value: QueryResponse<T[]>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

export function createMockSupabaseClient(): SupabaseClient<Database> {
  const client = {
    from(table: string) {
      return new MockQueryBuilder(
        table as keyof Pick<
          MockState,
          "services" | "products" | "working_days" | "customers" | "appointments" | "blocked_times"
        >,
      );
    },

    async rpc(fn: string, args: Record<string, unknown> = {}) {
      const state = loadState();
      const nowMs = Date.now();

      if (fn === "get_availability") {
        const day = String(args["_day"] ?? "");
        const serviceId = String(args["_service_id"] ?? "");
        const wd = state.working_days.find((w) => w.day === day);
        if (!wd) return { data: [], error: null };

        const svc = state.services.find((s) => s.id === serviceId && s.active);
        const step = 20;
        const dur = svc?.duration_min ?? step;
        const startMin = timeToMinutes(wd.open_time);
        const closeMin = timeToMinutes(wd.close_time);

        const slots: Array<{ slot_time: string; starts_at: string; state: string }> = [];
        for (let m = startMin; m + dur <= closeMin; m += step) {
          const hh = String(Math.floor(m / 60)).padStart(2, "0");
          const mm = String(m % 60).padStart(2, "0");
          const slotDate = israelLocalToDate(day, `${hh}:${mm}`);
          const tMs = slotDate.getTime();
          const eMs = tMs + dur * 60_000;

          let slotState = "free";
          if (tMs <= nowMs) {
            slotState = "past";
          } else if (
            state.blocked_times.some((b) =>
              overlaps(new Date(b.starts_at).getTime(), new Date(b.ends_at).getTime(), tMs, eMs),
            )
          ) {
            slotState = "blocked";
          } else if (
            state.appointments.some(
              (a) =>
                a.status !== "CANCELLED" &&
                a.status !== "NO_SHOW" &&
                overlaps(new Date(a.starts_at).getTime(), new Date(a.ends_at).getTime(), tMs, eMs),
            )
          ) {
            slotState = "booked";
          }

          slots.push({
            slot_time: formatIsraelHHMM(slotDate),
            starts_at: slotDate.toISOString(),
            state: slotState,
          });
        }
        return { data: slots, error: null };
      }

      if (fn === "book_appointment") {
        const serviceId = String(args["_service_id"] ?? "");
        const day = String(args["_day"] ?? "");
        const time = String(args["_time"] ?? "");
        const fullName = String(args["_full_name"] ?? "").trim();
        const rawPhone = String(args["_phone"] ?? "");
        const langArg = args["_language"] === "he" ? "he" : "ar";
        const notes = args["_notes"] ? String(args["_notes"]).trim() : null;
        const productIds = Array.isArray(args["_product_ids"])
          ? (args["_product_ids"] as string[])
          : [];

        if (fullName.length < 2 || fullName.length > 80) {
          return { data: null, error: { message: "INVALID_NAME" } };
        }
        const cleanPhone = normalizeIsraeliPhone(rawPhone);
        if (!/^05[0-9]{8}$/.test(cleanPhone)) {
          return { data: null, error: { message: "INVALID_PHONE" } };
        }
        if (notes && notes.length > 300) {
          return { data: null, error: { message: "INVALID_NOTES" } };
        }
        if (!/^[0-2][0-9]:[0-5][0-9]$/.test(time)) {
          return { data: null, error: { message: "INVALID_TIME" } };
        }

        const svc = state.services.find((s) => s.id === serviceId && s.active);
        if (!svc) return { data: null, error: { message: "INVALID_SERVICE" } };

        const wd = state.working_days.find((w) => w.day === day);
        if (!wd) return { data: null, error: { message: "DAY_CLOSED" } };

        const reqMin = timeToMinutes(time);
        const openMin = timeToMinutes(wd.open_time);
        const closeMin = timeToMinutes(wd.close_time);
        if (reqMin < openMin || reqMin + svc.duration_min > closeMin) {
          return { data: null, error: { message: "OUTSIDE_HOURS" } };
        }
        if ((reqMin - openMin) % 20 !== 0) {
          return { data: null, error: { message: "INVALID_TIME" } };
        }

        const stDate = israelLocalToDate(day, time);
        const stMs = stDate.getTime();
        const enMs = stMs + svc.duration_min * 60_000;
        if (stMs <= nowMs) {
          return { data: null, error: { message: "PAST_TIME" } };
        }

        if (
          state.blocked_times.some((b) =>
            overlaps(new Date(b.starts_at).getTime(), new Date(b.ends_at).getTime(), stMs, enMs),
          )
        ) {
          return { data: null, error: { message: "SLOT_BLOCKED" } };
        }

        if (
          state.appointments.some(
            (a) =>
              a.status !== "CANCELLED" &&
              a.status !== "NO_SHOW" &&
              overlaps(new Date(a.starts_at).getTime(), new Date(a.ends_at).getTime(), stMs, enMs),
          )
        ) {
          return { data: null, error: { message: "SLOT_TAKEN" } };
        }

        let cust = state.customers.find((c) => c.phone === cleanPhone);
        if (!cust) {
          cust = {
            id: makeUuid(),
            member_no: state.nextMemberNo++,
            full_name: fullName,
            phone: cleanPhone,
            language: langArg,
            completed_visits: 0,
            rewards_redeemed: 0,
            created_at: new Date().toISOString(),
            last_visit: null,
          };
          state.customers.push(cust);
        } else {
          cust.full_name = fullName;
          cust.language = langArg;
        }

        const appt: AppointmentRow = {
          id: makeUuid(),
          code: makeCode(),
          customer_id: cust.id,
          service_id: svc.id,
          starts_at: stDate.toISOString(),
          ends_at: new Date(enMs).toISOString(),
          duration_min: svc.duration_min,
          price: Number(svc.price),
          status: "PENDING",
          language: langArg,
          notes: notes || null,
          stamped: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        state.appointments.push(appt);

        let productsTotal = 0;
        for (const pid of productIds) {
          const prod = state.products.find((p) => p.id === pid && p.active);
          if (prod) {
            state.appointment_products.push({
              appointment_id: appt.id,
              product_id: prod.id,
              price: Number(prod.price),
            });
            productsTotal += Number(prod.price);
          }
        }

        saveState(state);
        return {
          data: {
            code: appt.code,
            member_no: cust.member_no,
            starts_at: appt.starts_at,
            ends_at: appt.ends_at,
            duration_min: appt.duration_min,
            service_price: Number(svc.price),
            products_total: productsTotal,
          },
          error: null,
        };
      }

      if (fn === "register_customer") {
        const fullName = String(args["_full_name"] ?? "").trim();
        const cleanPhone = normalizeIsraeliPhone(String(args["_phone"] ?? ""));
        const langArg = args["_language"] === "he" ? "he" : "ar";

        if (fullName.length < 2 || fullName.length > 80) {
          return { data: null, error: { message: "INVALID_NAME" } };
        }
        if (!/^05[0-9]{8}$/.test(cleanPhone)) {
          return { data: null, error: { message: "INVALID_PHONE" } };
        }

        let cust = state.customers.find((c) => normalizeIsraeliPhone(c.phone) === cleanPhone);
        let isNew = false;
        if (!cust) {
          isNew = true;
          cust = {
            id: makeUuid(),
            member_no: state.nextMemberNo++,
            full_name: fullName,
            phone: cleanPhone,
            language: langArg,
            completed_visits: 0,
            rewards_redeemed: 0,
            created_at: new Date().toISOString(),
            last_visit: null,
          };
          state.customers.push(cust);
        } else {
          cust.full_name = fullName;
          cust.language = langArg;
        }
        saveState(state);
        const threshold = 10;
        const stamps = cust.completed_visits - cust.rewards_redeemed * threshold;
        return {
          data: {
            id: cust.id,
            full_name: cust.full_name,
            member_no: cust.member_no,
            phone: cust.phone,
            completed_visits: cust.completed_visits,
            threshold,
            stamps,
            reward_available: stamps >= threshold,
            rewards_redeemed: cust.rewards_redeemed,
            is_new: isNew,
          },
          error: null,
        };
      }

      if (fn === "get_vip_card") {
        const cleanPhone = normalizeIsraeliPhone(String(args["_phone"] ?? ""));
        const rawMember = args["_member_no"];
        const memberNo =
          rawMember !== undefined && rawMember !== null && String(rawMember).trim() !== ""
            ? Number(rawMember)
            : 0;
        const cust = state.customers.find(
          (c) =>
            normalizeIsraeliPhone(c.phone) === cleanPhone &&
            (memberNo <= 0 || Number.isNaN(memberNo) || c.member_no === memberNo),
        );
        if (!cust) return { data: null, error: null };
        const threshold = 10;
        const stamps = cust.completed_visits - cust.rewards_redeemed * threshold;
        return {
          data: {
            id: cust.id,
            full_name: cust.full_name,
            member_no: cust.member_no,
            phone: cust.phone,
            completed_visits: cust.completed_visits,
            threshold,
            stamps,
            reward_available: stamps >= threshold,
            rewards_redeemed: cust.rewards_redeemed,
          },
          error: null,
        };
      }

      if (fn === "is_admin") {
        const user = state.users.find((u) => u.id === state.currentUserId);
        return { data: Boolean(user?.isAdmin), error: null };
      }

      if (fn === "admin_set_status") {
        const user = state.users.find((u) => u.id === state.currentUserId);
        if (!user?.isAdmin) return { data: null, error: { message: "FORBIDDEN" } };
        const apptId = String(args["_appointment_id"] ?? "");
        const status = String(args["_status"] ?? "") as ApptStatus;
        const appt = state.appointments.find((a) => a.id === apptId);
        if (!appt) return { data: null, error: { message: "NOT_FOUND" } };
        if (appt.stamped && status !== "COMPLETED") {
          return { data: null, error: { message: "ALREADY_COMPLETED" } };
        }
        appt.status = status;
        appt.updated_at = new Date().toISOString();
        if (status === "COMPLETED" && !appt.stamped) {
          appt.stamped = true;
          const cust = state.customers.find((c) => c.id === appt.customer_id);
          if (cust) {
            cust.completed_visits += 1;
            cust.last_visit = new Date().toISOString();
            saveState(state);
            return {
              data: {
                completed_visits: cust.completed_visits,
                reward_available: cust.completed_visits - cust.rewards_redeemed * 10 >= 10,
              },
              error: null,
            };
          }
        }
        saveState(state);
        return { data: { status }, error: null };
      }

      if (fn === "admin_redeem_reward") {
        const user = state.users.find((u) => u.id === state.currentUserId);
        if (!user?.isAdmin) return { data: null, error: { message: "FORBIDDEN" } };
        const custId = String(args["_customer_id"] ?? "");
        const cust = state.customers.find((c) => c.id === custId);
        if (!cust || cust.completed_visits - cust.rewards_redeemed * 10 < 10) {
          return { data: null, error: { message: "NO_REWARD" } };
        }
        cust.rewards_redeemed += 1;
        saveState(state);
        return { data: null, error: null };
      }

      if (fn === "admin_block_time") {
        const user = state.users.find((u) => u.id === state.currentUserId);
        if (!user?.isAdmin) return { data: null, error: { message: "FORBIDDEN" } };
        const day = String(args["_day"] ?? "");
        const from = String(args["_from"] ?? "");
        const to = String(args["_to"] ?? "");
        const reason = args["_reason"] ? String(args["_reason"]) : null;
        const id = makeUuid();
        state.blocked_times.push({
          id,
          starts_at: israelLocalToDate(day, from).toISOString(),
          ends_at: israelLocalToDate(day, to).toISOString(),
          reason,
          created_at: new Date().toISOString(),
        });
        saveState(state);
        return { data: id, error: null };
      }

      return { data: null, error: null };
    },

    auth: {
      async getSession() {
        const state = loadState();
        const user = state.users.find((u) => u.id === state.currentUserId);
        return { data: { session: user ? makeSession(user) : null }, error: null };
      },

      onAuthStateChange(cb: AuthListener) {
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
        const state = loadState();
        const cleanEmail = email.trim().toLowerCase();
        const existing = state.users.find((u) => u.email === cleanEmail);
        if (!existing || existing.password !== password) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid login credentials" },
          };
        }
        state.currentUserId = existing.id;
        saveState(state);
        const session = makeSession(existing);
        emitAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },

      async signUp({ email, password }: { email: string; password: string }) {
        if (password.length < 8) {
          return { data: { user: null, session: null }, error: { message: "Password too weak" } };
        }
        const state = loadState();
        const cleanEmail = email.trim().toLowerCase();
        if (state.users.some((u) => u.email === cleanEmail)) {
          return {
            data: { user: null, session: null },
            error: { message: "User already registered" },
          };
        }
        const isFirst = !state.users.some((u) => u.isAdmin);
        const rec: MockUserRecord = {
          id: makeUuid(),
          email: cleanEmail,
          password,
          isAdmin: isFirst,
        };
        state.users.push(rec);
        state.currentUserId = rec.id;
        saveState(state);
        const session = makeSession(rec);
        emitAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },

      async signOut() {
        const state = loadState();
        state.currentUserId = null;
        saveState(state);
        emitAuth("SIGNED_OUT", null);
        return { error: null };
      },
    },
  };

  return client as unknown as SupabaseClient<Database>;
}
