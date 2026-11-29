import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { BellRing, LogOut, Menu, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { vipStatus } from "@/lib/config";
import { todayInIsrael } from "@/lib/data";
import { useI18n, type Lang } from "@/lib/i18n";
import {
  enableNotificationsAndRingtone,
  showLocalNotification,
  syncOneSignalIdentity,
} from "@/lib/notifications";
import { playRingtoneAlert } from "@/lib/sound";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "إدارة | ניהול – صالون عمار الجوهر" },
      { name: "description", content: "لوحة إدارة الصالون" },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin" },
      { property: "og:description", content: "Admin" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

const L = {
  ar: {
    login: "دخول الإدارة",
    email: "البريد الإلكتروني",
    password: "كلمة السر",
    signIn: "دخول",
    signUp: "إنشاء حساب المدير (أول حساب فقط)",
    notAdmin: "هذا الحساب ليس مدير.",
    checkEmail: "تم إنشاء الحساب. أكّد بريدك ثم ادخل.",
    badLogin: "البريد أو كلمة السر غير صحيحة، أو أن الحساب لم يُنشأ/يُؤكَّد بعد.",
    weakPw: "كلمة السر ضعيفة. اختر 8 أحرف على الأقل، أحرف وأرقام.",
    dashboard: "لوحة التحكم",
    days: "أيام وساعات العمل",
    appts: "الدور",
    customers: "الزبائن و VIP",
    blocks: "حجب ساعات",
    catalog: "خدمات ومنتجات",
    logout: "خروج",
    today: "دور اليوم",
    pending: "بانتظار التأكيد",
    completed: "حلاقات مكتملة",
    vipReady: "هدايا VIP مفتوحة",
    openDay: "فتح يوم",
    from: "من",
    to: "إلى",
    save: "حفظ",
    remove: "حذف",
    date: "التاريخ",
    reason: "السبب",
    block: "حجب",
    redeem: "تسليم الهدية",
    search: "بحث بالاسم أو الهاتف",
    price: "السعر",
    active: "فعّال",
    add: "إضافة",
    nameAr: "الاسم بالعربي",
    nameHe: "الاسم بالعبري",
    duration: "المدة (مضاعفات 20)",
    category: "الفئة",
    products: "منتجات",
    none: "لا يوجد",
    PENDING: "بانتظار",
    CONFIRMED: "مؤكد",
    ARRIVED: "وصل",
    COMPLETED: "تمت الحلاقة",
    CANCELLED: "ملغي",
    NO_SHOW: "لم يحضر",
    rules: "قواعد ثابتة: ساعات مخصصة · بدون يوم عطلة · 20 دقيقة · VIP بعد 10 زيارات",
    alertsBtn: "تفعيل الرنين",
    alertsReady: "الرنين مفعّل",
    testRing: "تجربة الرنين",
  },
  he: {
    login: "כניסת ניהול",
    email: "אימייל",
    password: "סיסמה",
    signIn: "כניסה",
    signUp: "יצירת חשבון מנהל (החשבון הראשון בלבד)",
    notAdmin: "החשבון הזה אינו מנהל.",
    checkEmail: "החשבון נוצר. אשר את האימייל ואז היכנס.",
    badLogin: "אימייל או סיסמה שגויים, או שהחשבון עוד לא נוצר/אושר.",
    weakPw: "הסיסמה חלשה. בחר לפחות 8 תווים, אותיות ומספרים.",
    dashboard: "לוח בקרה",
    days: "ימים ושעות פעילות",
    appts: "תורים",
    customers: "לקוחות ו-VIP",
    blocks: "חסימת שעות",
    catalog: "שירותים ומוצרים",
    logout: "התנתקות",
    today: "תורים היום",
    pending: "ממתינים לאישור",
    completed: "תספורות שהושלמו",
    vipReady: "הטבות VIP פתוחות",
    openDay: "פתיחת יום",
    from: "מ-",
    to: "עד",
    save: "שמירה",
    remove: "מחיקה",
    date: "תאריך",
    reason: "סיבה",
    block: "חסום",
    redeem: "מימוש הטבה",
    search: "חיפוש לפי שם או טלפון",
    price: "מחיר",
    active: "פעיל",
    add: "הוספה",
    nameAr: "שם בערבית",
    nameHe: "שם בעברית",
    duration: "משך (כפולות של 20)",
    category: "קטגוריה",
    products: "מוצרים",
    none: "אין",
    PENDING: "ממתין",
    CONFIRMED: "אושר",
    ARRIVED: "הגיע",
    COMPLETED: "התספורת בוצעה",
    CANCELLED: "בוטל",
    NO_SHOW: "לא הגיע",
    rules: "חוקים קבועים: שעות מותאמות · אין יום מנוחה · 20 דקות · VIP אחרי 10 ביקורים",
    alertsBtn: "הפעל צלצול והתראות",
    alertsReady: "צלצול מופעל",
    testRing: "בדיקת צלצול",
  },
} as const;
type Key = keyof (typeof L)["ar"];
const useL = () => {
  const { lang } = useI18n();
  return (k: Key) => L[lang as Lang][k];
};
const input = "rounded-xl border border-input bg-card px-3 py-2";
const btn =
  "rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50";
const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(iso));
const dayRange = (day: string) => {
  const s = new Date(`${day}T00:00:00+02:00`);
  s.setHours(s.getHours() - 2);
  const e = new Date(s);
  e.setDate(e.getDate() + 2);
  return [s.toISOString(), e.toISOString()] as const;
};

function Admin() {
  const l = useL();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  const isAdmin = useQuery({
    queryKey: ["is-admin", session?.user.id],
    enabled: !!session,
    queryFn: async () => (await supabase.rpc("is_admin")).data === true,
  });
  if (!ready) return null;
  if (!session) return <Login />;
  if (isAdmin.isLoading) return null;
  if (!isAdmin.data)
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <p>{l("notAdmin")}</p>
        <button className={`${btn} mt-4`} onClick={() => supabase.auth.signOut()}>
          {l("logout")}
        </button>
      </div>
    );
  return <Dashboard />;
}

function Login() {
  const l = useL();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async (mode: "in" | "up", form?: HTMLFormElement | null) => {
    if (form && !form.reportValidity()) return;
    setBusy(true);
    const r =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${window.location.origin}/admin` },
          });
    setBusy(false);
    if (r.error)
      toast.error(
        r.error.message.includes("Invalid login")
          ? l("badLogin")
          : r.error.message.includes("weak") || r.error.message.includes("Password")
            ? l("weakPw")
            : r.error.message,
      );
    else if (mode === "up" && !r.data.session) toast.success(l("checkEmail"));
  };
  return (
    <form
      className="mx-auto grid max-w-sm gap-3 px-4 py-16"
      onSubmit={(e) => {
        e.preventDefault();
        go("in");
      }}
    >
      <h1 className="font-display text-3xl font-bold">{l("login")}</h1>
      <label className="grid gap-1 text-sm">
        {l("email")}
        <input
          type="email"
          required
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm">
        {l("password")}
        <input
          type="password"
          required
          minLength={8}
          dir="ltr"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
        />
      </label>
      <button disabled={busy} className={btn}>
        {l("signIn")}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={(e) => go("up", e.currentTarget.form)}
        className="text-sm text-muted-foreground underline"
      >
        {l("signUp")}
      </button>
    </form>
  );
}

const SECTIONS = ["dashboard", "days", "appts", "customers", "blocks", "catalog"] as const;
type Section = (typeof SECTIONS)[number];

function Dashboard() {
  const l = useL();
  const { lang } = useI18n();
  const qc = useQueryClient();
  const [section, setSection] = useState<Section>("dashboard");
  const [menu, setMenu] = useState(false);
  const [alertsArmed, setAlertsArmed] = useState(false);

  // Sync admin role into OneSignal when dashboard loads
  useEffect(() => {
    void syncOneSignalIdentity({ role: "admin", lang });
  }, [lang]);

  // Background watcher on today's appointments so Ammar hears mobile + desktop ringtone
  // whenever a new booking or customer reschedule arrives regardless of active tab.
  const today = todayInIsrael();
  const [s, e] = dayRange(today);
  const seenRef = useRef<Map<string, string> | null>(null);

  const liveToday = useQuery({
    queryKey: ["admin", "live-watch", today],
    refetchInterval: 20_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("appointments")
        .select("id, code, starts_at, status, customers(full_name)")
        .gte("starts_at", s)
        .lt("starts_at", e)
        .order("starts_at");
      return data ?? [];
    },
  });

  useEffect(() => {
    const rows = liveToday.data;
    if (!rows) return;

    const nextMap = new Map<string, string>();
    for (const r of rows) {
      nextMap.set(String(r.id), String(r.starts_at));
    }

    if (!seenRef.current) {
      seenRef.current = nextMap;
      return;
    }

    for (const r of rows) {
      const prevStart = seenRef.current.get(String(r.id));
      const custName =
        (r as { customers?: { full_name?: string } | null }).customers?.full_name ?? "";
      const timeLabel = fmtTime(String(r.starts_at));

      if (prevStart === undefined && r.status !== "CANCELLED") {
        void playRingtoneAlert();
        const title = lang === "ar" ? "حجز دور جديد ✂️" : "תור חדש נקבע ✂️";
        const body = `${custName} · ${timeLabel} (#${String(r.code ?? "")})`;
        toast.success(`${title}: ${body}`);
        void showLocalNotification(title, body, "/admin");
        void qc.invalidateQueries({ queryKey: ["admin", "appts"] });
        void qc.invalidateQueries({ queryKey: ["admin", "overview"] });
        break;
      }

      if (prevStart !== undefined && prevStart !== String(r.starts_at)) {
        void playRingtoneAlert();
        const title = lang === "ar" ? "تغيير موعد دور 🔄" : "לקוח שינה מועד תור 🔄";
        const body = `${custName} -> ${timeLabel} (#${String(r.code ?? "")})`;
        toast.info(`${title}: ${body}`);
        void showLocalNotification(title, body, "/admin");
        void qc.invalidateQueries({ queryKey: ["admin", "appts"] });
        break;
      }
    }

    seenRef.current = nextMap;
  }, [liveToday.data, lang, qc]);

  const armAlerts = async () => {
    await enableNotificationsAndRingtone({ role: "admin", lang });
    setAlertsArmed(true);
    toast.success(
      lang === "ar"
        ? "تم تفعيل رنين الموبايل والكمبيوتر وإشعارات OneSignal!"
        : "צלצול נייד + מחשב והתראות OneSignal הופעלו!",
    );
  };

  const logout = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-4">
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-primary px-4 py-3 text-primary-foreground">
        <button
          onClick={() => setMenu(true)}
          aria-label="menu"
          className="flex items-center gap-2 font-bold"
        >
          <Menu /> {l(section)}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={armAlerts}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              alertsArmed
                ? "bg-success text-success-foreground"
                : "bg-accent text-accent-foreground"
            }`}
          >
            <BellRing className="size-3.5" />
            <span>{alertsArmed ? l("alertsReady") : l("alertsBtn")}</span>
          </button>

          <button
            type="button"
            onClick={() => void playRingtoneAlert(true)}
            title={l("testRing")}
            className="inline-flex items-center gap-1 rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs font-bold hover:bg-primary-foreground/25"
          >
            <Volume2 className="size-3.5" />
            <span className="hidden sm:inline">{l("testRing")}</span>
          </button>
        </div>
      </div>

      {menu && (
        <div className="fixed inset-0 z-50 bg-primary p-6 text-primary-foreground animate-rise">
          <button onClick={() => setMenu(false)} aria-label="close" className="mb-6">
            <X className="size-8" />
          </button>
          <nav className="grid gap-2">
            {SECTIONS.map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  setSection(sec);
                  setMenu(false);
                }}
                className={`rounded-2xl px-4 py-4 text-start text-xl font-bold ${
                  sec === section ? "bg-accent text-accent-foreground" : "bg-primary-foreground/5"
                }`}
              >
                {l(sec)}
              </button>
            ))}
            <button
              onClick={logout}
              className="mt-4 flex items-center gap-2 px-4 py-3 text-start opacity-80"
            >
              <LogOut /> {l("logout")}
            </button>
          </nav>
        </div>
      )}
      <div className="mt-6">
        {section === "dashboard" && <Overview />}
        {section === "days" && <Days />}
        {section === "appts" && <Appointments />}
        {section === "customers" && <Customers />}
        {section === "blocks" && <Blocks />}
        {section === "catalog" && <Catalog />}
      </div>
    </div>
  );
}

function Overview() {
  const l = useL();
  const today = todayInIsrael();
  const [s, e] = dayRange(today);
  const q = useQuery({
    queryKey: ["admin", "overview", today],
    queryFn: async () => {
      const appts = await supabase
        .from("appointments")
        .select("status, starts_at")
        .gte("starts_at", s)
        .lt("starts_at", e);
      const pending = await supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("status", "PENDING");
      const done = await supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("status", "COMPLETED");
      const cust = await supabase.from("customers").select("completed_visits, rewards_redeemed");
      return {
        today: (appts.data ?? []).filter(
          (a) => fmtDate(a.starts_at) === today && a.status !== "CANCELLED",
        ).length,
        pending: pending.count ?? 0,
        completed: done.count ?? 0,
        vip: (cust.data ?? []).filter(
          (c) => vipStatus(c.completed_visits, c.rewards_redeemed).rewardAvailable,
        ).length,
      };
    },
  });
  const cards: [Key, number | undefined, string][] = [
    ["today", q.data?.today, "bg-primary text-primary-foreground"],
    ["pending", q.data?.pending, "bg-accent text-accent-foreground"],
    ["completed", q.data?.completed, "bg-success text-success-foreground"],
    ["vipReady", q.data?.vip, "bg-card"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map(([k, v, c]) => (
        <div key={k} className={`rounded-3xl border border-border p-5 ${c}`}>
          <p className="text-sm opacity-80">{l(k)}</p>
          <p className="mt-2 text-4xl font-bold">{v ?? "–"}</p>
        </div>
      ))}
    </div>
  );
}

function Days() {
  const l = useL();
  const qc = useQueryClient();
  const [day, setDay] = useState(todayInIsrael());
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("19:00");
  const days = useQuery({
    queryKey: ["admin", "days"],
    queryFn: async () =>
      (await supabase.from("working_days").select("*").gte("day", todayInIsrael()).order("day"))
        .data ?? [],
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin", "days"] });
    qc.invalidateQueries({ queryKey: ["open-days"] });
    qc.invalidateQueries({ queryKey: ["availability"] });
  };
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("working_days")
        .upsert({ day, open_time: from, close_time: to, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("✓");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (d: string) => {
      await supabase.from("working_days").delete().eq("day", d);
    },
    onSuccess: refresh,
  });
  return (
    <div>
      <form
        className="flex flex-wrap items-end gap-3 rounded-3xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <label className="grid gap-1 text-sm">
          {l("date")}
          <input
            type="date"
            required
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className={input}
          />
        </label>
        <label className="grid gap-1 text-sm">
          {l("from")}
          <input
            type="time"
            step={1200}
            required
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={input}
          />
        </label>
        <label className="grid gap-1 text-sm">
          {l("to")}
          <input
            type="time"
            step={1200}
            required
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={input}
          />
        </label>
        <button className={btn} disabled={save.isPending}>
          {l("openDay")}
        </button>
      </form>
      <ul className="mt-4 grid gap-2">
        {days.data?.map((d) => (
          <li
            key={d.day}
            className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3"
          >
            <span dir="ltr">
              {d.day} · {d.open_time.slice(0, 5)}–{d.close_time.slice(0, 5)}
            </span>
            <button onClick={() => del.mutate(d.day)} className="text-sm text-destructive">
              {l("remove")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-accent/15 text-accent",
  CONFIRMED: "bg-primary/10",
  ARRIVED: "bg-chart-2/20",
  COMPLETED: "bg-success/20 text-success",
  CANCELLED: "bg-destructive/15 text-destructive line-through",
  NO_SHOW: "bg-muted text-muted-foreground",
};

function Appointments() {
  const l = useL();
  const { lang } = useI18n();
  const qc = useQueryClient();
  const [day, setDay] = useState(todayInIsrael());
  const [s, e] = dayRange(day);
  const q = useQuery({
    queryKey: ["admin", "appts", day],
    refetchInterval: 20_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("appointments")
        .select(
          "*, customers(full_name, phone, completed_visits), services(name_ar, name_he), appointment_products(products(name_ar, name_he))",
        )
        .gte("starts_at", s)
        .lt("starts_at", e)
        .order("starts_at");
      return (data ?? []).filter((a) => fmtDate(a.starts_at) === day);
    },
  });
  const setStatus = useMutation({
    mutationFn: async (v: {
      id: string;
      status: "CONFIRMED" | "ARRIVED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
    }) => {
      const { data, error } = await supabase.rpc("admin_set_status", {
        _appointment_id: v.id,
        _status: v.status,
      });
      if (error) throw error;
      return data as { completed_visits?: number; reward_available?: boolean };
    },
    onSuccess: (r) => {
      if (r?.completed_visits)
        toast.success(`✓ ${r.completed_visits}${r.reward_available ? " 🎉 VIP" : ""}`);
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
  return (
    <div>
      <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className={input} />
      {q.data?.length === 0 && <p className="mt-4 text-muted-foreground">{l("none")}</p>}
      <ul className="mt-4 grid gap-3">
        {q.data?.map((a) => (
          <li key={a.id} className="rounded-3xl border border-border bg-card p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <div className="min-w-0">
                <p className="font-bold">
                  <span dir="ltr">
                    {fmtTime(a.starts_at)}–{fmtTime(a.ends_at)}
                  </span>{" "}
                  · {a.customers?.full_name}
                </p>
                <p className="text-sm text-muted-foreground">
                  <span dir="ltr">{a.customers?.phone}</span> ·{" "}
                  {lang === "ar" ? a.services?.name_ar : a.services?.name_he} · #{a.code}
                </p>
                {a.appointment_products.length > 0 && (
                  <p className="text-sm">
                    +{" "}
                    {a.appointment_products
                      .map((p) => (lang === "ar" ? p.products?.name_ar : p.products?.name_he))
                      .join(", ")}
                  </p>
                )}
                {a.notes && <p className="text-sm italic">{a.notes}</p>}
              </div>
              <span
                className={`h-fit shrink-0 rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[a.status]}`}
              >
                {l(a.status as Key)}
              </span>
            </div>
            {!a.stamped && a.status !== "CANCELLED" && (
              <div className="mt-3 flex flex-wrap gap-2">
                {(["CONFIRMED", "ARRIVED", "COMPLETED", "NO_SHOW", "CANCELLED"] as const)
                  .filter((st) => st !== a.status)
                  .map((st) => (
                    <button
                      key={st}
                      disabled={setStatus.isPending}
                      onClick={() => setStatus.mutate({ id: a.id, status: st })}
                      className={`rounded-full border px-3 py-1 text-xs font-bold ${
                        st === "COMPLETED"
                          ? "border-success bg-success text-success-foreground"
                          : "border-border"
                      }`}
                    >
                      {l(st)}
                    </button>
                  ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Customers() {
  const l = useL();
  const qc = useQueryClient();
  const [term, setTerm] = useState("");
  const q = useQuery({
    queryKey: ["admin", "customers"],
    queryFn: async () =>
      (await supabase.from("customers").select("*").order("completed_visits", { ascending: false }))
        .data ?? [],
  });
  const redeem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("admin_redeem_reward", { _customer_id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
    onError: (e: Error) => toast.error(e.message),
  });
  const list = q.data?.filter((c) => !term || c.full_name.includes(term) || c.phone.includes(term));
  return (
    <div>
      <input
        placeholder={l("search")}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className={`${input} w-full`}
      />
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {list?.map((c) => {
          const st = vipStatus(c.completed_visits, c.rewards_redeemed);
          return (
            <li key={c.id} className="rounded-3xl border border-border bg-card p-4">
              <p className="font-bold">
                {c.full_name} <span className="text-xs text-muted-foreground">#{c.member_no}</span>
              </p>
              <p dir="ltr" className="text-end text-sm text-muted-foreground">
                {c.phone}
              </p>
              <div className="mt-2 flex gap-1">
                {Array.from({ length: 10 }, (_, i) => (
                  <span
                    key={i}
                    className={`size-4 rounded-full ${i < st.stamps ? "bg-success" : "bg-muted"}`}
                  />
                ))}
              </div>
              <p className="mt-1 text-sm">{c.completed_visits} ✓</p>
              {st.rewardAvailable && (
                <button
                  onClick={() => redeem.mutate(c.id)}
                  className="mt-2 rounded-full bg-success px-3 py-1 text-sm font-bold text-success-foreground"
                >
                  {l("redeem")} 🎉
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Blocks() {
  const l = useL();
  const qc = useQueryClient();
  const [day, setDay] = useState(todayInIsrael());
  const [from, setFrom] = useState("13:00");
  const [to, setTo] = useState("14:00");
  const [reason, setReason] = useState("");
  const q = useQuery({
    queryKey: ["admin", "blocks"],
    queryFn: async () =>
      (
        await supabase
          .from("blocked_times")
          .select("*")
          .gte("ends_at", new Date().toISOString())
          .order("starts_at")
      ).data ?? [],
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin", "blocks"] });
    qc.invalidateQueries({ queryKey: ["availability"] });
  };
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("admin_block_time", {
        _day: day,
        _from: from,
        _to: to,
        _reason: reason,
      });
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("blocked_times").delete().eq("id", id);
    },
    onSuccess: refresh,
  });
  return (
    <div>
      <form
        className="flex flex-wrap items-end gap-3 rounded-3xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <label className="grid gap-1 text-sm">
          {l("date")}
          <input
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className={input}
          />
        </label>
        <label className="grid gap-1 text-sm">
          {l("from")}
          <input
            type="time"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={input}
          />
        </label>
        <label className="grid gap-1 text-sm">
          {l("to")}
          <input type="time" value={to} onChange={(e) => setTo(e.target.value)} className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          {l("reason")}
          <input value={reason} onChange={(e) => setReason(e.target.value)} className={input} />
        </label>
        <button className={btn}>{l("block")}</button>
      </form>
      <ul className="mt-4 grid gap-2">
        {q.data?.map((b) => (
          <li
            key={b.id}
            className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3"
          >
            <span>
              <span dir="ltr">
                {fmtDate(b.starts_at)} {fmtTime(b.starts_at)}–{fmtTime(b.ends_at)}
              </span>{" "}
              {b.reason}
            </span>
            <button onClick={() => del.mutate(b.id)} className="text-sm text-destructive">
              {l("remove")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Catalog() {
  const l = useL();
  const qc = useQueryClient();
  const services = useQuery({
    queryKey: ["admin", "services"],
    queryFn: async () => (await supabase.from("services").select("*").order("sort")).data ?? [],
  });
  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => (await supabase.from("products").select("*").order("sort")).data ?? [],
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["services"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };
  const upd = useMutation({
    mutationFn: async (v: {
      table: "services" | "products";
      id: string;
      patch: { price?: number; active?: boolean };
    }) => {
      const { error } = await supabase.from(v.table).update(v.patch).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const [ns, setNs] = useState({
    name_ar: "",
    name_he: "",
    price: "",
    duration_min: "20",
    category: "haircut_adult" as "haircut_adult" | "haircut_child" | "beard" | "facial",
  });
  const addSvc = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("services").insert({
        ...ns,
        price: Number(ns.price),
        duration_min: Number(ns.duration_min),
        sort: 99,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      setNs({ ...ns, name_ar: "", name_he: "", price: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const [np, setNp] = useState({ name_ar: "", name_he: "", price: "" });
  const addProd = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("products")
        .insert({ ...np, price: Number(np.price), sort: 99 });
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      setNp({ name_ar: "", name_he: "", price: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const Row = ({
    table,
    item,
  }: {
    table: "services" | "products";
    item: {
      id: string;
      name_ar: string;
      name_he: string;
      price: number;
      active: boolean;
      duration_min?: number;
    };
  }) => (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3">
      <span className="min-w-0 truncate">
        {item.name_ar} / {item.name_he}
        {item.duration_min ? ` · ${item.duration_min}′` : ""}
      </span>
      <span className="flex items-center gap-2">
        <input
          type="number"
          defaultValue={Number(item.price)}
          className={`${input} w-20`}
          aria-label={l("price")}
          onBlur={(e) =>
            Number(e.target.value) !== Number(item.price) &&
            upd.mutate({ table, id: item.id, patch: { price: Number(e.target.value) } })
          }
        />
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            checked={item.active}
            onChange={(e) =>
              upd.mutate({ table, id: item.id, patch: { active: e.target.checked } })
            }
          />
          {l("active")}
        </label>
      </span>
    </li>
  );
  return (
    <div className="grid gap-8">
      <section>
        <ul className="grid gap-2">
          {services.data?.map((s) => (
            <Row key={s.id} table="services" item={s} />
          ))}
        </ul>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addSvc.mutate();
          }}
        >
          <input
            required
            placeholder={l("nameAr")}
            value={ns.name_ar}
            onChange={(e) => setNs({ ...ns, name_ar: e.target.value })}
            className={input}
          />
          <input
            required
            placeholder={l("nameHe")}
            value={ns.name_he}
            onChange={(e) => setNs({ ...ns, name_he: e.target.value })}
            className={input}
          />
          <input
            required
            type="number"
            placeholder={l("price")}
            value={ns.price}
            onChange={(e) => setNs({ ...ns, price: e.target.value })}
            className={`${input} w-24`}
          />
          <select
            value={ns.duration_min}
            onChange={(e) => setNs({ ...ns, duration_min: e.target.value })}
            className={input}
            aria-label={l("duration")}
          >
            {[20, 40, 60].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select
            value={ns.category}
            onChange={(e) => setNs({ ...ns, category: e.target.value as typeof ns.category })}
            className={input}
            aria-label={l("category")}
          >
            <option value="haircut_adult">👨</option>
            <option value="haircut_child">👦</option>
            <option value="beard">🧔</option>
            <option value="facial">🧖‍♂️</option>
          </select>
          <button className={btn}>{l("add")}</button>
        </form>
      </section>
      <section>
        <h3 className="mb-2 font-bold">{l("products")}</h3>
        <ul className="grid gap-2">
          {products.data?.map((p) => (
            <Row key={p.id} table="products" item={p} />
          ))}
        </ul>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addProd.mutate();
          }}
        >
          <input
            required
            placeholder={l("nameAr")}
            value={np.name_ar}
            onChange={(e) => setNp({ ...np, name_ar: e.target.value })}
            className={input}
          />
          <input
            required
            placeholder={l("nameHe")}
            value={np.name_he}
            onChange={(e) => setNp({ ...np, name_he: e.target.value })}
            className={input}
          />
          <input
            required
            type="number"
            placeholder={l("price")}
            value={np.price}
            onChange={(e) => setNp({ ...np, price: e.target.value })}
            className={`${input} w-24`}
          />
          <button className={btn}>{l("add")}</button>
        </form>
      </section>
    </div>
  );
}
