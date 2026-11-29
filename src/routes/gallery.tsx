import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { IMAGES, GALLERY } from "@/lib/images";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "معرض الأعمال | גלריה – صالون عمار الجوهر" },
      { name: "description", content: "صور من شغل عمار: فيد، تصاميم، أولاد. תמונות מהעבודות של עמאר." },
      { property: "og:title", content: "معرض صالون عمار الجوهر" },
      { property: "og:description", content: "صور من شغل عمار" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Gallery,
});

function Gallery() {
  const { t } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-4xl font-bold">{t("galleryTitle")}</h1>
      <div className="mt-6 columns-2 gap-3 md:columns-3">
        {GALLERY.map((k) => (
          <button key={k} onClick={() => setOpen(k)} className="mb-3 block w-full overflow-hidden rounded-2xl">
            <img src={IMAGES[k]} alt="" loading="lazy" className="w-full transition-transform hover:scale-105" />
          </button>
        ))}
      </div>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-primary/90 p-4" onClick={() => setOpen(null)}>
          <button aria-label={t("close")} className="absolute end-4 top-4 text-primary-foreground"><X className="size-8" /></button>
          <img src={IMAGES[open]} alt="" className="max-h-[85vh] rounded-2xl animate-rise" />
        </div>
      )}
    </div>
  );
}
