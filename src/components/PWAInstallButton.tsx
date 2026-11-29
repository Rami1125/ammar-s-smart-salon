import { Download, Share, PlusSquare, CheckCircle2, X, Smartphone } from "lucide-react";
import { useState } from "react";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { useI18n } from "@/lib/i18n";

export function PWAInstallButton({
  variant = "compact",
  onInstalled,
}: {
  variant?: "compact" | "prominent";
  onInstalled?: () => void;
}) {
  const { lang } = useI18n();
  const { canNativeInstall, isInstalled, isIOS, isInstalling, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && variant === "compact") {
    return null;
  }

  if (isInstalled && variant === "prominent") {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-success/40 bg-success/10 px-4 py-2.5 text-sm font-bold text-success">
        <CheckCircle2 className="size-5 shrink-0" />
        <span>
          {lang === "ar" ? "التطبيق مثبّت وجاهز على جهازك" : "האפליקציה מותקנת ומוכנה במכשיר שלך"}
        </span>
      </div>
    );
  }

  const label =
    lang === "ar"
      ? variant === "prominent"
        ? "تثبيت التطبيق على جهازك (PWA)"
        : "تثبيت التطبيق"
      : variant === "prominent"
        ? "התקן אפליקציה למכשיר (PWA)"
        : "התקן אפליקציה";

  const handleClick = async () => {
    if (canNativeInstall) {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        onInstalled?.();
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        disabled={isInstalling}
        onClick={handleClick}
        className={
          variant === "prominent"
            ? "flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:opacity-95 disabled:opacity-60"
            : "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground shadow-sm transition hover:opacity-90 disabled:opacity-60"
        }
      >
        <Download className="size-4 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md rounded-3xl border border-border bg-card p-6 text-start shadow-2xl animate-rise">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label={lang === "ar" ? "إغلاق" : "סגור"}
              className="absolute top-4 left-4 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
            >
              <X className="size-5" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <Smartphone className="size-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold">
                  {lang === "ar" ? "تثبيت تطبيق صالون عمار" : "התקנת אפליקציית מספרת עמאר"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "ar"
                    ? "يعمل كتطبيق كامل على الموبايل والكمبيوتر"
                    : "עובד כאפליקציה מלאה בנייד ובמחשב"}
                </p>
              </div>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 rounded-2xl bg-secondary p-4 text-sm">
                <li className="flex items-start gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    1
                  </span>
                  <span>
                    {lang === "ar"
                      ? "اضغط على زر المشاركة في Safari بالأسفل"
                      : "לחץ על כפתור השיתוף ב-Safari בתחתית המסך"}{" "}
                    <Share className="inline size-4 text-accent" />
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    2
                  </span>
                  <span>
                    {lang === "ar" ? 'اختر "إضافة إلى الشاشة الرئيسية"' : 'בחר "הוסף למסך הבית"'}{" "}
                    <PlusSquare className="inline size-4 text-accent" />
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    3
                  </span>
                  <span>
                    {lang === "ar" ? 'اضغط "إضافة" في الأعلى.' : 'לחץ "הוסף" בפינה העליונה.'}
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 rounded-2xl bg-secondary p-4 text-sm">
                <li className="flex items-start gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    1
                  </span>
                  <span>
                    {lang === "ar"
                      ? "افتح قائمة المتصفح (⋮) أو أيقونة التثبيت في شريط العنوان."
                      : "פתח את תפריט הדפדפן (⋮) או אייקון ההתקנה בשורת הכתובת."}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    2
                  </span>
                  <span>
                    {lang === "ar"
                      ? 'اختر "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".'
                      : 'בחר "התקן אפליקציה" או "הוסף למסך הבית".'}
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground"
            >
              {lang === "ar" ? "فهمت، لنكمل" : "הבנתי, נמשיך"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
