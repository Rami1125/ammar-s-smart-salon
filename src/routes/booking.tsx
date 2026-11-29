import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, errorKey } from "@/lib/i18n";
import {
  servicesQuery,
  productsQuery,
  openDaysQuery,
  availabilityQuery,
  formatDay,
} from "@/lib/data";
import { ProductCard } from "@/components/ServiceCard";
import { normalizeIsraeliPhone, whatsappLink } from "@/lib/config";
import { useCustomerSession } from "@/lib/customerSession";

export const Route = createFileRoute("/booking")({
  head: () => ({
    meta: [
      { title: "احجز دور | הזמנת תור – صالون عمار الجوهر" },
      {
        name: "description",
        content: "اختر الخدمة واليوم والساعة المتاحة. בחר שירות, יום ושעה פנויה.",
      },
      { property: "og:title", content: "احجز دور عند عمار" },
      { property: "og:description", content: "حجز دور مباشر – 20 دقيقة" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Booking,
});

type Result = { code: string; member_no: number; service_price: number; products_total: number };

function Booking() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { customer, saveFromBooking } = useCustomerSession();
  const services = useQuery(servicesQuery);
  const products = useQuery(productsQuery);
  const days = useQuery(openDaysQuery);
  const [serviceId, setServiceId] = useState<string>();
  const [productIds, setProductIds] = useState<string[]>([]);
  const [day, setDay] = useState<string>();
  const [time, setTime] = useState<string>();
  const [name, setName] = useState(customer?.full_name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (customer) {
      setName((prev) => prev || customer.full_name);
      setPhone((prev) => prev || customer.phone);
    }
  }, [customer]);

  const slots = useQuery({
    ...availabilityQuery(day ?? "", serviceId ?? ""),
    enabled: !!day && !!serviceId,
  });
  const service = services.data?.find((s) => s.id === serviceId);
  const chosenProducts = useMemo(
    () => products.data?.filter((p) => productIds.includes(p.id)) ?? [],
    [products.data, productIds],
  );
  const total =
    Number(service?.price ?? 0) + chosenProducts.reduce((a, p) => a + Number(p.price), 0);

  const book = useMutation({
    mutationFn: async () => {
      const cleanPhone = normalizeIsraeliPhone(phone);
      const { data, error } = await supabase.rpc("book_appointment", {
        _service_id: serviceId!,
        _day: day!,
        _time: time!,
        _full_name: name.trim(),
        _phone: cleanPhone,
        _language: lang,
        _notes: notes,
        _product_ids: productIds,
      });
      if (error) throw new Error(error.message);
      return data as unknown as Result;
    },
    onSuccess: (r) => {
      setResult(r);
      saveFromBooking({ fullName: name, phone, memberNo: r.member_no });
      qc.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (e: Error) => {
      toast.error(t(errorKey(e.message)));
      if (e.message.includes("SLOT")) {
        setTime(undefined);
        qc.invalidateQueries({ queryKey: ["availability"] });
      }
    },
  });

  if (result && service && day && time) {
    const sName = lang === "ar" ? service.name_ar : service.name_he;
    const summary = `${t("summary")}: ${sName} · ${formatDay(day, lang)} ${time} · ${t("code")} ${result.code} · ${name}`;
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center animate-rise">
        <CheckCircle2 className="mx-auto size-20 text-success animate-stamp" />
        <h1 className="mt-4 font-display text-3xl font-bold">{t("success")}</h1>
        <div className="mt-6 space-y-2 rounded-3xl border border-border bg-card p-6 text-start">
          <p>
            <b>{sName}</b> · {service.duration_min} {t("min")}
          </p>
          <p>
            {formatDay(day, lang)} · <span dir="ltr">{time}</span>
          </p>
          <p>
            {t("code")}: <b dir="ltr">{result.code}</b>
          </p>
          <p>
            {t("memberNo")}: <b>{result.member_no}</b>
          </p>
          <p>
            {t("total")}:{" "}
            <b>
              {Number(result.service_price) + Number(result.products_total)} {t("nis")}
            </b>
          </p>
          <p className="text-sm text-muted-foreground">{t("keepMember")}</p>
        </div>
        <a
          href={whatsappLink(summary)}
          target="_blank"
          rel="noreferrer"
          className="mt-4 block rounded-full bg-success py-3 font-bold text-success-foreground"
        >
          {t("sendSummary")}
        </a>
        <button
          onClick={() => {
            setResult(null);
            setTime(undefined);
          }}
          className="mt-3 text-sm font-bold text-accent"
        >
          {t("bookAnother")}
        </button>
      </div>
    );
  }

  const Step = ({ n, title }: { n: number; title: string }) => (
    <h2 className="mt-10 flex items-center gap-3 font-display text-2xl font-bold">
      <span className="grid size-8 place-items-center rounded-full bg-primary text-sm text-primary-foreground">
        {n}
      </span>
      {title}
    </h2>
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="font-display text-4xl font-bold">{t("book")}</h1>
      <p className="text-sm text-muted-foreground">{t("menOnly")}</p>

      <Step n={1} title={t("step1")} />
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {services.data?.map((s) => (
          <ProductCard
            key={s.id}
            item={s}
            selected={s.id === serviceId}
            onClick={() => {
              setServiceId(s.id);
              setTime(undefined);
            }}
          />
        ))}
      </div>
      <h3 className="mt-6 font-bold">{t("addProducts")}</h3>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {products.data?.map((p) => (
          <ProductCard
            key={p.id}
            item={p}
            selected={productIds.includes(p.id)}
            onClick={() =>
              setProductIds((ids) =>
                ids.includes(p.id) ? ids.filter((i) => i !== p.id) : [...ids, p.id],
              )
            }
          />
        ))}
      </div>

      {serviceId && (
        <>
          <Step n={2} title={t("step2")} />
          {days.data?.length === 0 && (
            <p className="mt-3 text-muted-foreground">{t("noOpenDays")}</p>
          )}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {days.data?.map((d) => (
              <button
                key={d.day}
                onClick={() => {
                  setDay(d.day);
                  setTime(undefined);
                }}
                className={`shrink-0 rounded-2xl border px-4 py-3 text-sm ${d.day === day ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
              >
                <span className="block font-bold">{formatDay(d.day, lang)}</span>
                <span dir="ltr" className="text-xs opacity-75">
                  {d.open_time.slice(0, 5)}–{d.close_time.slice(0, 5)}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {serviceId && day && (
        <>
          <Step n={3} title={t("step3")} />
          <div className="mt-2 flex flex-wrap gap-3 text-xs">
            <span className="flex items-center gap-1">
              <i className="size-3 rounded bg-success" />
              {t("free")}
            </span>
            <span className="flex items-center gap-1">
              <i className="size-3 rounded bg-muted-foreground/40" />
              {t("booked")}
            </span>
            <span className="flex items-center gap-1">
              <i className="size-3 rounded bg-foreground/70" />
              {t("blocked")}
            </span>
          </div>
          {slots.data?.length === 0 && <p className="mt-3 text-muted-foreground">{t("noSlots")}</p>}
          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {slots.data?.map((s) => {
              const free = s.state === "free";
              const cls =
                s.slot_time === time
                  ? "bg-primary text-primary-foreground ring-3 ring-accent"
                  : free
                    ? "bg-success/15 text-success border-success/40 hover:bg-success/25"
                    : s.state === "blocked"
                      ? "bg-foreground/70 text-background line-through"
                      : "bg-muted text-muted-foreground line-through";
              return (
                <button
                  key={s.slot_time}
                  disabled={!free}
                  onClick={() => setTime(s.slot_time)}
                  dir="ltr"
                  aria-label={`${s.slot_time} ${t(s.state as "free")}`}
                  className={`rounded-xl border border-transparent py-2 font-bold disabled:cursor-not-allowed ${cls}`}
                >
                  {s.slot_time}
                </button>
              );
            })}
          </div>
        </>
      )}

      {time && (
        <>
          <Step n={4} title={t("step4")} />
          <form
            className="mt-4 grid gap-3 md:max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              book.mutate();
            }}
          >
            <label className="grid gap-1 text-sm font-medium">
              {t("fullName")}
              <input
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border border-input bg-card px-3 py-2"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t("phone")}
              <input
                required
                dir="ltr"
                inputMode="tel"
                placeholder="05XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-xl border border-input bg-card px-3 py-2 text-end"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t("notes")}
              <textarea
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-xl border border-input bg-card px-3 py-2"
              />
            </label>
            <div className="rounded-2xl bg-secondary p-4 text-sm">
              <p className="font-bold">{t("summary")}</p>
              <p>
                {lang === "ar" ? service?.name_ar : service?.name_he} · {service?.duration_min}{" "}
                {t("min")} · {formatDay(day!, lang)} <span dir="ltr">{time}</span>
              </p>
              {chosenProducts.map((p) => (
                <p key={p.id}>+ {lang === "ar" ? p.name_ar : p.name_he}</p>
              ))}
              <p className="mt-1 font-bold">
                {t("total")}: {total} {t("nis")}
              </p>
            </div>
            <button
              disabled={book.isPending}
              className="rounded-full bg-accent py-3 font-bold text-accent-foreground disabled:opacity-60"
            >
              {t("confirm")}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
