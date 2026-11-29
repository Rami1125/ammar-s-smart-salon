import { Check, Crown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { vipStatus } from "@/lib/config";

export function VipCard({ name, memberNo, completed, redeemed, threshold }: { name: string; memberNo: number; completed: number; redeemed: number; threshold: number }) {
  const { t } = useI18n();
  const st = vipStatus(completed, redeemed, threshold);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-xl">
      <div className="absolute -end-10 -top-10 size-40 rounded-full bg-accent/30 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-accent">{t("vipTitle")}</p>
          <h2 className="mt-1 truncate font-display text-2xl font-bold">{name}</h2>
          <p className="text-sm opacity-75">{t("memberNo")} #{memberNo}</p>
        </div>
        <Crown className="size-10 shrink-0 text-accent" />
      </div>
      <div className="relative mt-6 grid grid-cols-5 gap-3" data-testid="stamps">
        {Array.from({ length: threshold }, (_, i) => {
          const on = i < st.stamps;
          return (
            <div key={i} data-stamped={on} style={{ animationDelay: `${i * 60}ms` }}
              className={`grid aspect-square place-items-center rounded-full border-2 ${on ? "border-success bg-success text-success-foreground shadow-[0_0_14px] shadow-success/60 animate-stamp" : "border-primary-foreground/25 text-primary-foreground/30"}`}>
              <Check className="size-5" />
            </div>
          );
        })}
      </div>
      <p className="relative mt-5 text-sm">{t("visits")}: <b>{completed}</b></p>
      <p className={`relative mt-1 font-bold ${st.rewardAvailable ? "text-success" : "text-accent"}`}>
        {st.rewardAvailable ? t("rewardOpen") : t("remaining", { n: st.remaining })}
      </p>
    </div>
  );
}
