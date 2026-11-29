import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { VipCard } from "@/components/VipCard";
import { supabase } from "@/integrations/supabase/client";
import { useCustomerSession } from "@/lib/customerSession";
import { useI18n } from "@/lib/i18n";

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

type Card = {
  full_name: string;
  member_no: number;
  completed_visits: number;
  rewards_redeemed: number;
  threshold: number;
};

function Vip() {
  const { t, lang } = useI18n();
  const { customer, refreshCustomerData } = useCustomerSession();
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [member, setMember] = useState(customer ? String(customer.member_no) : "");

  useEffect(() => {
    if (customer) {
      setPhone((prev) => prev || customer.phone);
      setMember((prev) => prev || String(customer.member_no));
    }
  }, [customer]);

  const lookup = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("get_vip_card", {
        _phone: phone,
        _member_no: Number(member),
      });
      if (error) throw error;
      return data as unknown as Card | null;
    },
  });

  const activeCard: Card | null | undefined =
    lookup.data !== undefined
      ? lookup.data
      : customer
        ? {
            full_name: customer.full_name,
            member_no: customer.member_no,
            completed_visits: customer.completed_visits,
            rewards_redeemed: customer.rewards_redeemed,
            threshold: customer.threshold,
          }
        : undefined;

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="font-display text-4xl font-bold">{t("vipTitle")}</h1>
          <p className="mt-2 text-muted-foreground">{t("vipIntro")}</p>
        </div>
        {customer && (
          <button
            type="button"
            onClick={() => void refreshCustomerData()}
            className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold hover:border-accent"
          >
            <RefreshCw className="size-3.5" />
            {lang === "ar" ? "تحديث" : "רענן"}
          </button>
        )}
      </div>

      {activeCard && (
        <div className="mt-6">
          <VipCard
            name={activeCard.full_name}
            memberNo={activeCard.member_no}
            completed={activeCard.completed_visits}
            redeemed={activeCard.rewards_redeemed}
            threshold={activeCard.threshold}
          />
        </div>
      )}

      {lookup.isSuccess && !lookup.data && (
        <p className="mt-4 text-destructive">{t("notFoundCard")}</p>
      )}

      <form
        className="mt-8 grid gap-3 rounded-3xl border border-border bg-secondary/40 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          lookup.mutate();
        }}
      >
        <p className="text-xs font-bold text-muted-foreground">
          {lang === "ar" ? "البحث عن بطاقة أخرى:" : "חיפוש כרטיס אחר:"}
        </p>
        <label className="grid gap-1 text-sm font-medium">
          {t("phone")}
          <input
            required
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-xl border border-input bg-card px-3 py-2 text-end"
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t("memberNo")}
          <input
            required
            inputMode="numeric"
            value={member}
            onChange={(e) => setMember(e.target.value)}
            className="rounded-xl border border-input bg-card px-3 py-2"
          />
        </label>
        <button className="rounded-full bg-primary py-3 font-bold text-primary-foreground">
          {t("vipLookup")}
        </button>
      </form>
    </div>
  );
}
