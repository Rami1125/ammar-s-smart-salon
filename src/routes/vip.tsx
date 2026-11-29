import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { VipCard } from "@/components/VipCard";

export const Route = createFileRoute("/vip")({
  head: () => ({
    meta: [
      { title: "نادي VIP | מועדון VIP – صالون عمار الجوهر" },
      { name: "description", content: "بطاقة الأختام: 10 زيارات = هدية. כרטיס חותמות: 10 ביקורים = הטבה." },
      { property: "og:title", content: "صالون عمار — VIP CLUB" },
      { property: "og:description", content: "10 زيارات مكتملة = هدية" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Vip,
});

type Card = { full_name: string; member_no: number; completed_visits: number; rewards_redeemed: number; threshold: number };

function Vip() {
  const { t } = useI18n();
  const [phone, setPhone] = useState("");
  const [member, setMember] = useState("");
  const lookup = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("get_vip_card", { _phone: phone, _member_no: Number(member) });
      if (error) throw error;
      return data as unknown as Card | null;
    },
  });
  const card = lookup.data;
  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <h1 className="font-display text-4xl font-bold">{t("vipTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("vipIntro")}</p>
      <form className="mt-6 grid gap-3" onSubmit={(e) => { e.preventDefault(); lookup.mutate(); }}>
        <label className="grid gap-1 text-sm font-medium">{t("phone")}
          <input required dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-input bg-card px-3 py-2 text-end" /></label>
        <label className="grid gap-1 text-sm font-medium">{t("memberNo")}
          <input required inputMode="numeric" value={member} onChange={(e) => setMember(e.target.value)} className="rounded-xl border border-input bg-card px-3 py-2" /></label>
        <button className="rounded-full bg-primary py-3 font-bold text-primary-foreground">{t("vipLookup")}</button>
      </form>
      <div className="mt-8">
        {lookup.isSuccess && !card && <p className="text-destructive">{t("notFoundCard")}</p>}
        {card && <VipCard name={card.full_name} memberNo={card.member_no} completed={card.completed_visits} redeemed={card.rewards_redeemed} threshold={card.threshold} />}
      </div>
    </div>
  );
}
