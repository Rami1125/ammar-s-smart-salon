import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Crown, MapPin, Clock } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { IMAGES, GALLERY } from "@/lib/images";
import { servicesQuery, productsQuery } from "@/lib/data";
import { ProductCard } from "@/components/ServiceCard";
import { whatsappLink } from "@/lib/config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "صالون عمار الجوهر – حجز دور | מספרת עמאר טייבה" },
      { name: "description", content: "احجز دور حلاقة رجالي أو أولاد في الطيبة. הזמנת תור לתספורת גברים וילדים בטייבה." },
      { property: "og:title", content: "صالون عمار الجوهر" },
      { property: "og:description", content: "حجز دور ونادي VIP في الطيبة" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useI18n();
  const services = useQuery(servicesQuery);
  const products = useQuery(productsQuery);
  return (
    <div className="mx-auto max-w-5xl px-4">
      <section className="relative mt-4 overflow-hidden rounded-3xl bg-primary text-primary-foreground">
        <img src={IMAGES["fade"]} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-linear-to-t from-primary via-primary/60 to-transparent" />
        <div className="relative flex min-h-[460px] flex-col justify-end gap-4 p-6 md:p-10 animate-rise">
          <span className="w-fit rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{t("tagline")}</span>
          <h1 className="font-display text-4xl font-bold leading-tight md:text-6xl">{t("heroTitle")}</h1>
          <p className="max-w-lg text-primary-foreground/85">{t("heroText")}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/booking" className="rounded-full bg-accent px-6 py-3 font-bold text-accent-foreground shadow-lg transition-transform hover:scale-105">{t("bookNow")}</Link>
            <a href={whatsappLink(t("waMsg"))} target="_blank" rel="noreferrer" className="rounded-full border border-primary-foreground/40 px-6 py-3 font-bold">{t("whatsapp")}</a>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-end justify-between gap-2">
          <h2 className="font-display text-3xl font-bold">{t("services")}</h2>
          <span className="text-sm text-muted-foreground">{t("menOnly")}</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {services.data?.map((s) => <ProductCard key={s.id} item={s} />)}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-3xl font-bold">{t("products")}</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {products.data?.map((p) => <ProductCard key={p.id} item={p} />)}
        </div>
      </section>

      <section className="mt-12 grid gap-4 md:grid-cols-2">
        <Link to="/vip" className="flex items-center gap-4 rounded-3xl bg-primary p-6 text-primary-foreground">
          <Crown className="size-12 shrink-0 text-accent" />
          <div className="min-w-0"><h3 className="font-display text-2xl font-bold">{t("vipTitle")}</h3><p className="text-sm opacity-80">{t("vipIntro")}</p></div>
        </Link>
        <div className="rounded-3xl border border-border bg-card p-6">
          <p className="flex items-center gap-2 font-bold"><MapPin className="size-5 text-accent" /> {t("location")}</p>
          <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground"><Clock className="mt-0.5 size-5 shrink-0 text-accent" /> {t("hoursCustom")}</p>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-end justify-between"><h2 className="font-display text-3xl font-bold">{t("galleryTitle")}</h2><Link to="/gallery" className="text-sm font-bold text-accent">{t("gallery")} ←</Link></div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {GALLERY.slice(0, 3).map((k) => <img key={k} src={IMAGES[k]} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />)}
        </div>
      </section>
    </div>
  );
}
