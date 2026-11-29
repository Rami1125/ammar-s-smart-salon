import { useRouterState } from "@tanstack/react-router";
import { Crown, Phone, Scissors, User, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useCustomerSession } from "@/lib/customerSession";
import { errorKey, useI18n } from "@/lib/i18n";

export function CustomerRegistrationModal() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { lang, setLang, t } = useI18n();
  const { customer, hydrated, modalOpen, dismissInitialModal, registerCustomer, lookupCustomer } =
    useCustomerSession();

  const [mode, setMode] = useState<"register" | "lookup">("register");
  const [fullName, setFullName] = useState(customer?.full_name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [busy, setBusy] = useState(false);

  if (!hydrated || !modalOpen || pathname.startsWith("/admin")) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "register") {
        const res = await registerCustomer({ fullName, phone, language: lang });
        toast.success(
          res.isNew
            ? t("regSuccessNew", { n: res.customer.member_no })
            : t("regSuccessExisting", {
                name: res.customer.full_name,
                n: res.customer.member_no,
              }),
        );
      } else {
        const card = await lookupCustomer({ phone });
        if (!card) {
          toast.error(t("notFoundCard"));
          return;
        }
        toast.success(
          t("regSuccessExisting", {
            name: card.full_name,
            n: card.member_no,
          }),
        );
        dismissInitialModal();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(t(errorKey(msg)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="relative my-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 text-start shadow-2xl animate-rise">
        <button
          type="button"
          onClick={dismissInitialModal}
          aria-label={t("close")}
          className="absolute top-4 left-4 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
        >
          <X className="size-5" />
        </button>

        <div className="flex items-center justify-between gap-2 pl-8">
          <div className="flex items-center gap-2.5">
            <div className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Scissors className="size-5 text-accent" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-tight">{t("regModalTitle")}</h2>
              <p className="text-xs text-muted-foreground">{t("tagline")}</p>
            </div>
          </div>

          <div className="flex shrink-0 rounded-full border border-border bg-secondary p-0.5 text-xs">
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
        </div>

        <p className="mt-3 text-sm text-muted-foreground">{t("regModalSub")}</p>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 transition ${
              mode === "register"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            <Crown className="size-3.5" />
            {t("regNewTab")}
          </button>
          <button
            type="button"
            onClick={() => setMode("lookup")}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 transition ${
              mode === "lookup"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            <Phone className="size-3.5" />
            {t("regExistingTab")}
          </button>
        </div>

        <form className="mt-4 grid gap-3" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label className="grid gap-1 text-sm font-medium">
              <span className="flex items-center gap-1.5">
                <User className="size-4 text-accent" />
                {t("fullName")}
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={lang === "ar" ? "الاسم الكامل" : "שם מלא"}
                className="rounded-xl border border-input bg-background px-3 py-2.5"
              />
            </label>
          )}

          <label className="grid gap-1 text-sm font-medium">
            <span className="flex items-center gap-1.5">
              <Phone className="size-4 text-accent" />
              {t("regMobilePhone")}
            </span>
            <input
              type="tel"
              required
              dir="ltr"
              inputMode="tel"
              placeholder="05XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-xl border border-input bg-background px-3 py-2.5 text-end font-bold tracking-wide"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="mt-1 w-full rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground shadow-md transition hover:opacity-95 disabled:opacity-60"
          >
            {mode === "register" ? t("regSubmit") : t("regLookupBtn")}
          </button>
        </form>

        <button
          type="button"
          onClick={dismissInitialModal}
          className="mt-3 w-full text-center text-xs text-muted-foreground underline hover:text-foreground"
        >
          {t("regSkip")}
        </button>
      </div>
    </div>
  );
}
