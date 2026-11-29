import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Crown, LogOut, Phone, RefreshCw, User } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { VipCard } from "@/components/VipCard";
import { useCustomerSession, type VipCustomerCard } from "@/lib/customerSession";
import { errorKey, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/vip")({
  head: () => ({
    meta: [
      { title: "نادي VIP | מועדון VIP – صالون عمار الجوهر" },
      {
        name: "description",
        content: "بطاقة الأختام: 10 زيارات = هدية. כרטיס חותמות: 10 ביקורים = הטבה.",
      },
      { property: "og:title", content: "صالون عمار — VIP CLUB" },
      { property: "og:description", content: "10 زيارات مكتملة = هدية" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Vip,
});

function Vip() {
  const { t, lang } = useI18n();
  const { customer, registerCustomer, lookupCustomer, refreshCard, logoutCustomer } =
    useCustomerSession();

  const [tab, setTab] = useState<"register" | "lookup">("register");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [member, setMember] = useState("");
  const [lookedUpCard, setLookedUpCard] = useState<VipCustomerCard | null | undefined>(undefined);

  useEffect(() => {
    if (customer) {
      setPhone((prev) => prev || customer.phone);
      setMember((prev) => prev || String(customer.member_no));
    }
  }, [customer]);

  const joinVip = useMutation({
    mutationFn: async () => await registerCustomer({ fullName, phone, language: lang }),
    onSuccess: (res) => {
      setLookedUpCard(res.customer);
      toast.success(
        res.isNew
          ? t("regSuccessNew", { n: res.customer.member_no })
          : t("regSuccessExisting", { name: res.customer.full_name, n: res.customer.member_no }),
      );
    },
    onError: (e: Error) => toast.error(t(errorKey(e.message))),
  });

  const lookup = useMutation({
    mutationFn: async () => {
      const m = Number(member);
      return await lookupCustomer({
        phone,
        ...(Number.isFinite(m) && m > 0 ? { memberNo: m } : {}),
      });
    },
    onSuccess: (card) => {
      setLookedUpCard(card);
    },
    onError: (e: Error) => toast.error(t(errorKey(e.message))),
  });

  const activeCard = lookedUpCard !== undefined ? lookedUpCard : customer;

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <h1 className="font-display text-4xl font-bold">{t("vipTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("vipIntro")}</p>

      {activeCard && (
        <div className="mt-6 space-y-2 animate-rise">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-bold">{t("regMyCard")}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void refreshCard()}
                className="inline-flex items-center gap-1 font-bold text-foreground hover:text-accent"
              >
                <RefreshCw className="size-3.5" />
                {t("regRefresh")}
              </button>
              <button
                type="button"
                onClick={() => {
                  logoutCustomer();
                  setLookedUpCard(undefined);
                  setPhone("");
                  setMember("");
                }}
                className="inline-flex items-center gap-1 text-destructive hover:underline"
              >
                <LogOut className="size-3.5" />
                {t("regSwitch")}
              </button>
            </div>
          </div>
          <VipCard
            name={activeCard.full_name}
            memberNo={activeCard.member_no}
            completed={activeCard.completed_visits}
            redeemed={activeCard.rewards_redeemed}
            threshold={activeCard.threshold}
          />
        </div>
      )}

      {lookup.isSuccess && lookedUpCard === null && (
        <p className="mt-4 text-sm font-medium text-destructive">{t("notFoundCard")}</p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab("register")}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 transition ${
            tab === "register"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground"
          }`}
        >
          <Crown className="size-4" />
          {t("regNewTab")}
        </button>
        <button
          type="button"
          onClick={() => setTab("lookup")}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 transition ${
            tab === "lookup"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground"
          }`}
        >
          <Phone className="size-4" />
          {t("regExistingTab")}
        </button>
      </div>

      {tab === "register" ? (
        <form
          className="mt-4 grid gap-3 rounded-3xl border border-border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            joinVip.mutate();
          }}
        >
          <label className="grid gap-1 text-sm font-medium">
            <span className="flex items-center gap-1.5">
              <User className="size-4 text-accent" />
              {t("fullName")}
            </span>
            <input
              required
              minLength={2}
              maxLength={80}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={lang === "ar" ? "الاسم الكامل" : "שם מלא"}
              className="rounded-xl border border-input bg-background px-3 py-2.5"
            />
          </label>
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
              className="rounded-xl border border-input bg-background px-3 py-2.5 text-end font-bold"
            />
          </label>
          <button
            disabled={joinVip.isPending}
            className="mt-1 rounded-full bg-accent py-3 font-bold text-accent-foreground disabled:opacity-60"
          >
            {t("regSubmit")}
          </button>
        </form>
      ) : (
        <form
          className="mt-4 grid gap-3 rounded-3xl border border-border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            lookup.mutate();
          }}
        >
          <label className="grid gap-1 text-sm font-medium">
            {t("regMobilePhone")}
            <input
              type="tel"
              required
              dir="ltr"
              inputMode="tel"
              placeholder="05XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-xl border border-input bg-background px-3 py-2.5 text-end font-bold"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t("regMemberOptional")}
            <input
              inputMode="numeric"
              value={member}
              onChange={(e) => setMember(e.target.value)}
              className="rounded-xl border border-input bg-background px-3 py-2.5"
            />
          </label>
          <button
            disabled={lookup.isPending}
            className="mt-1 rounded-full bg-primary py-3 font-bold text-primary-foreground disabled:opacity-60"
          >
            {t("vipLookup")}
          </button>
        </form>
      )}
    </div>
  );
}
