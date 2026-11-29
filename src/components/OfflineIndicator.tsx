import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useI18n } from "@/lib/i18n";

export function OfflineIndicator() {
  const online = useOnlineStatus();
  const { lang } = useI18n();

  if (online) return null;

  return (
    <div
      role="status"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-destructive px-4 py-2 text-xs font-bold text-destructive-foreground"
    >
      <WifiOff className="size-4 shrink-0" />
      <span>
        {lang === "ar"
          ? "أنت غير متصل بالإنترنت — يتم عرض البيانات المحفوظة"
          : "אין חיבור לאינטרנט — מוצגים נתונים שמורים במכשיר"}
      </span>
    </div>
  );
}
