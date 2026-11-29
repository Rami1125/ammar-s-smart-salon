import { useRouterState } from "@tanstack/react-router";
import {
  BellRing,
  CheckCircle2,
  Lock,
  LogOut,
  Phone,
  Scissors,
  Smartphone,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PWAInstallButton } from "@/components/PWAInstallButton";
import { useCustomerSession } from "@/lib/customerSession";
import { useI18n } from "@/lib/i18n";
import { enableNotificationsAndRingtone } from "@/lib/notifications";
import { playBookingChime } from "@/lib/sound";

export function OnboardingModal() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { lang, setLang } = useI18n();
  const { customer, hydrated, onboardingOpen, closeOnboarding, loginByPhone, logoutCustomer } =
    useCustomerSession();

  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [fullName, setFullName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [onesignalId, setOnesignalId] = useState("");
  const [notifReady, setNotifReady] = useState(false);
  const [busy, setBusy] = useState(false);

  // Never block /admin with customer onboarding
  if (!hydrated || !onboardingOpen || pathname.startsWith("/admin")) {
    return null;
  }

  const isEnforced = !customer;

  const handleEnableAlerts = async () => {
    const resolvedPhone = phone.trim() || customer?.phone;
    const resolvedName = fullName.trim() || customer?.full_name;
    const res = await enableNotificationsAndRingtone({
      role: "customer",
      lang,
      ...(resolvedPhone ? { phone: resolvedPhone } : {}),
      ...(resolvedName ? { name: resolvedName } : {}),
    });
    if (res.onesignalId) {
      setOnesignalId(res.onesignalId);
    }
    setNotifReady(true);
    toast.success(
      lang === "ar"
        ? "تم تفعيل الرنين والإشعارات على جهازك!"
        : "ההתראות והצלצול הופעלו במכשיר שלך!",
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phone.replace(/[^0-9+]/g, "").replace(/^\+972/, "0");
    if (!/^05\d{8}$/.test(cleaned)) {
      toast.error(
        lang === "ar"
          ? "أدخل رقم هاتف صالح (مثال 0521234567)"
          : "הזן מספר טלפון תקין (למשל 0521234567)",
      );
      return;
    }

    if (needsName && fullName.trim().length < 2) {
      toast.error(
        lang === "ar" ? "اكتب اسمك الكامل للمرة الأولى" : "נא לכתוב שם מלא להצטרפות ראשונה",
      );
      return;
    }

    setBusy(true);
    try {
      const linked = await loginByPhone({
        phone: cleaned,
        language: lang,
        ...(needsName ? { fullName: fullName.trim() } : {}),
        ...(onesignalId ? { onesignalId } : {}),
      });
      await playBookingChime(true);
      toast.success(
        lang === "ar"
          ? `أهلاً ${linked.full_name}! تم ربط الجهاز بنجاح.`
          : `ברוך הבא ${linked.full_name}! המכשיר חובר בהצלחה.`,
      );
      setNeedsName(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("CUSTOMER_NEEDS_NAME")) {
        setNeedsName(true);
        toast.info(
          lang === "ar"
            ? "رقم جديد! اكتب اسمك الكامل لإنشاء بطاقة VIP وربط الجهاز."
            : "מספר חדש! הזן שם מלא פעם אחת לפתיחת כרטיס VIP ושיוך המכשיר.",
        );
      } else if (msg.includes("INVALID_PHONE")) {
        toast.error(
          lang === "ar"
            ? "رقم الهاتف غير صالح (مثال 0521234567)"
            : "מספר טלפון לא תקין (למשל 0521234567)",
        );
      } else {
        toast.error(lang === "ar" ? "حدث خطأ بالاتصال، حاول مرة ثانية" : "שגיאת חיבור, נסה שוב");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative my-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 text-start shadow-2xl animate-rise">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Scissors className="size-5 text-accent" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-tight">
                {lang === "ar" ? "صالون عمار الجوهر" : "מספרת עמאר אלג'והר"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {lang === "ar" ? "إعداد التطبيق وربط الهاتف" : "התקנת אפליקציה ושיוך המכשיר"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex rounded-full border border-border bg-secondary p-0.5 text-xs">
              {(["ar", "he"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`rounded-full px-2.5 py-1 font-bold ${
                    lang === l ? "bg-primary text-primary-foreground" : ""
                  }`}
                >
                  {l === "ar" ? "عربي" : "עברית"}
                </button>
              ))}
            </div>
            {!isEnforced && (
              <button
                type="button"
                onClick={closeOnboarding}
                aria-label={lang === "ar" ? "إغلاق" : "סגור"}
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          {lang === "ar"
            ? "ثبّت التطبيق، فعّل الرنين والإشعارات، وسجّل دخولك برقم الهاتف فقط لمتابعة دورك وتعديله وبطاقة VIP."
            : "התקן את האפליקציה, הפעל צלצול והתראות, והתחבר עם מספר הטלפון בלבד לניהול התור וכרטיס ה-VIP."}
        </p>

        {/* Step 1: PWA Install */}
        <div className="mt-4 space-y-2 rounded-2xl border border-border bg-secondary/50 p-3.5">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Smartphone className="size-4 text-accent" />
              {lang === "ar" ? "1. تثبيت على الجهاز" : "1. התקנה במכשיר"}
            </span>
          </div>
          <PWAInstallButton variant="prominent" />
        </div>

        {/* Step 2: Notifications + Ringtone */}
        <div className="mt-3 space-y-2 rounded-2xl border border-border bg-secondary/50 p-3.5">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <BellRing className="size-4 text-accent" />
              {lang === "ar"
                ? "2. تفعيل الإشعارات والرنين (OneSignal)"
                : "2. הפעלת התראות וצלצול (OneSignal)"}
            </span>
            {notifReady && <CheckCircle2 className="size-4 text-success" />}
          </div>
          <button
            type="button"
            onClick={handleEnableAlerts}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold transition ${
              notifReady
                ? "border-success bg-success/15 text-success"
                : "border-accent bg-accent/15 text-foreground hover:bg-accent/25"
            }`}
          >
            <BellRing className="size-4" />
            <span>
              {notifReady
                ? lang === "ar"
                  ? "الرنين والتنبيهات مفعّلة ✓"
                  : "התראות וצלצול מופעלים ✓"
                : lang === "ar"
                  ? "تفعيل التنبيهات واختبار الرنين"
                  : "הפעל התראות ובדוק צלצול"}
            </span>
          </button>
        </div>

        {/* Step 3: Phone-only Device Login */}
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-2xl border border-primary/20 bg-background/60 p-4"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Phone className="size-4 text-accent" />
              {lang === "ar" ? "3. دخول برقم الهاتف وربط الجهاز" : "3. כניסה לפי טלפון ושיוך מכשיר"}
            </span>
            {customer && (
              <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
                #{customer.member_no} · {customer.full_name}
              </span>
            )}
          </div>

          <label className="grid gap-1 text-sm font-medium">
            <span>{lang === "ar" ? "رقم الهاتف" : "מספר טלפון"}</span>
            <input
              type="tel"
              required
              dir="ltr"
              inputMode="tel"
              placeholder="05XXXXXXXX"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (needsName) setNeedsName(false);
              }}
              className="rounded-xl border border-input bg-card px-3 py-2.5 text-end font-bold tracking-wide"
            />
          </label>

          {needsName && (
            <label className="grid gap-1 text-sm font-medium animate-rise">
              <span className="flex items-center gap-1">
                <User className="size-4 text-accent" />
                {lang === "ar" ? "الاسم الكامل (عميل جديد)" : "שם מלא (לקוח חדש)"}
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                placeholder={lang === "ar" ? "مثال: رامي مصاروة" : "לדוגמה: ראמי מסארווה"}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="rounded-xl border border-input bg-card px-3 py-2.5"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground shadow-md transition hover:opacity-95 disabled:opacity-60"
          >
            {busy
              ? lang === "ar"
                ? "جاري الربط..."
                : "מחבר מכשיר..."
              : needsName
                ? lang === "ar"
                  ? "إنشاء البطاقة وربط الجهاز"
                  : "פתיחת כרטיס ושיוך מכשיר"
                : lang === "ar"
                  ? "دخول وربط هذا الجهاز"
                  : "כניסה ושיוך המכשיר"}
          </button>

          {customer && (
            <button
              type="button"
              onClick={logoutCustomer}
              className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-destructive hover:underline"
            >
              <LogOut className="size-3.5" />
              {lang === "ar" ? "تسجيل خروج / تغيير الرقم" : "התנתק / החלף מספר"}
            </button>
          )}
        </form>

        <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            {lang === "ar" ? "بياناتك محفوظة بأمان على جهازك" : "החיבור נשמר אוטומטית במכשיר שלך"}
          </span>
          <a href="/admin" className="inline-flex items-center gap-1 opacity-60 hover:opacity-100">
            <Lock className="size-3" />
            {lang === "ar" ? "دخول الإدارة" : "כניסת מנהל"}
          </a>
        </div>
      </div>
    </div>
  );
}
