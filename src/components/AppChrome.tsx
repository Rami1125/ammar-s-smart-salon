import { Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  Crown,
  Home,
  Images,
  Lock,
  MessageCircle,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useState } from "react";
import { PWAInstallButton } from "@/components/PWAInstallButton";
import { whatsappLink } from "@/lib/config";
import { useCustomerSession } from "@/lib/customerSession";
import { useI18n } from "@/lib/i18n";
import { isSoundEnabled, playBookingChime, setSoundEnabled } from "@/lib/sound";

export function Header() {
  const { lang, setLang, t } = useI18n();
  const { customer, openOnboarding } = useCustomerSession();
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  const toggleSound = async () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) {
      await playBookingChime(true);
    }
  };

  return (
    <header className="glass sticky top-0 z-30 border-b border-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
        <Link to="/" className="min-w-0 truncate font-display text-lg font-bold sm:text-xl">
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

        <div className="flex shrink-0 items-center gap-1.5">
          <PWAInstallButton variant="compact" />

          <button
            type="button"
            onClick={openOnboarding}
            title={lang === "ar" ? "حسابي / ربط الجهاز" : "החשבון שלי / שיוך מכשיר"}
            className="inline-flex max-w-32 items-center gap-1 truncate rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold hover:border-accent"
          >
            <Smartphone className="size-3.5 shrink-0 text-accent" />
            <span className="truncate">
              {customer
                ? customer.full_name.split(" ")[0]
                : lang === "ar"
                  ? "ربط الهاتف"
                  : "חיבור מכשיר"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute sound" : "Enable sound"}
            className="grid size-8 place-items-center rounded-full border border-border bg-card text-foreground hover:border-accent"
          >
            {soundOn ? (
              <Volume2 className="size-4 text-success" />
            ) : (
              <VolumeX className="size-4 text-muted-foreground" />
            )}
          </button>

          <div className="flex shrink-0 rounded-full border border-border bg-card p-1 text-xs sm:text-sm">
            {(["ar", "he"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-full px-2.5 py-1 ${lang === l ? "bg-primary text-primary-foreground" : ""}`}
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
