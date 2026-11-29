import { Link } from "@tanstack/react-router";
import { CalendarCheck, Crown, Home, Images, MessageCircle, Lock } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { whatsappLink } from "@/lib/config";
import { useCustomerSession } from "@/lib/customerSession";

export function Header() {
  const { lang, setLang, t } = useI18n();
  const { customer, openModal } = useCustomerSession();
  return (
    <header className="glass sticky top-0 z-30 border-b border-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="min-w-0 truncate font-display text-xl font-bold">
          {t("brand")}
        </Link>
        <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
          <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: "text-accent" }}>
            {t("home")}
          </Link>
          <Link to="/booking" activeProps={{ className: "text-accent" }}>
            {t("book")}
          </Link>
          <Link to="/vip" activeProps={{ className: "text-accent" }}>
            {t("vip")}
          </Link>
          <Link to="/gallery" activeProps={{ className: "text-accent" }}>
            {t("gallery")}
          </Link>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={openModal}
            className="inline-flex max-w-36 items-center gap-1.5 truncate rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold hover:border-accent"
          >
            <Crown className="size-3.5 shrink-0 text-accent" />
            <span className="truncate">
              {customer
                ? `${customer.full_name.split(" ")[0]} #${customer.member_no}`
                : t("regHeaderBtn")}
            </span>
          </button>
          <div className="flex shrink-0 rounded-full border border-border bg-card p-1 text-sm">
            {(["ar", "he"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-full px-3 py-1 ${lang === l ? "bg-primary text-primary-foreground" : ""}`}
              >
                {l === "ar" ? "عربي" : "עברית"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { t } = useI18n();
  const items = [
    { to: "/", icon: Home, label: t("home") },
    { to: "/booking", icon: CalendarCheck, label: t("book") },
    { to: "/vip", icon: Crown, label: t("vip") },
    { to: "/gallery", icon: Images, label: t("gallery") },
  ] as const;
  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-30 border-t border-border md:hidden">
      <div className="grid grid-cols-4">
        {items.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/" }}
            activeProps={{ className: "text-accent" }}
            className="flex flex-col items-center gap-1 py-2 text-xs"
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function WhatsAppFab() {
  const { t } = useI18n();
  return (
    <a
      href={whatsappLink(t("waMsg"))}
      target="_blank"
      rel="noreferrer"
      aria-label={t("whatsapp")}
      className="fixed bottom-20 left-4 z-30 grid size-14 place-items-center rounded-full bg-success text-success-foreground shadow-lg transition-transform hover:scale-105 md:bottom-6"
    >
      <MessageCircle className="size-7" />
    </a>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mx-auto max-w-5xl px-4 pb-28 pt-10 text-center text-sm text-muted-foreground md:pb-10">
      <p>
        {t("brand")} · {t("location")} · <span dir="ltr">+972 52-588-7877</span>
      </p>
      <Link
        to="/admin"
        className="mt-3 inline-flex items-center gap-1 opacity-40 hover:opacity-80"
        aria-label={t("admin")}
      >
        <Lock className="size-3" /> {t("admin")}
      </Link>
    </footer>
  );
}
