import { Check } from "lucide-react";
import { IMAGES } from "@/lib/images";
import { useI18n, type DictKey } from "@/lib/i18n";

type Item = { id: string; name_ar: string; name_he: string; price: number; image_key: string | null; duration_min?: number; category?: string };

export function ProductCard({ item, selected, onClick }: { item: Item; selected?: boolean; onClick?: () => void }) {
  const { lang, t } = useI18n();
  const img = item.image_key ? IMAGES[item.image_key] : undefined;
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} aria-pressed={onClick ? !!selected : undefined}
      className={`group relative overflow-hidden rounded-2xl border bg-card text-start shadow-sm transition-all ${selected ? "border-success ring-3 ring-success/40" : "border-border hover:-translate-y-0.5 hover:shadow-md"}`}>
      {img && <img src={img} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />}
      <div className="p-3">
        {item.category && <span className="text-xs font-medium text-accent">{t(`cat_${item.category}` as DictKey)}</span>}
        <h3 className="font-bold leading-tight">{lang === "ar" ? item.name_ar : item.name_he}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {Number(item.price)} {t("nis")}{item.duration_min ? ` · ${item.duration_min} ${t("min")}` : ""}
        </p>
      </div>
      {selected && <span className="absolute end-2 top-2 grid size-8 place-items-center rounded-full bg-success text-success-foreground animate-stamp"><Check className="size-5" /></span>}
    </Tag>
  );
}
