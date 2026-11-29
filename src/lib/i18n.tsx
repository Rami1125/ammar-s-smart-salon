import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ar" | "he";

const dict = {
  ar: {
    brand: "صالون عمار الجوهر",
    tagline: "حلاقة رجالي وأولاد في الطيبة",
    home: "الرئيسية",
    book: "احجز دور",
    vip: "نادي VIP",
    gallery: "معرض",
    admin: "إدارة",
    heroTitle: "أناقتك تبدأ من الكرسي",
    heroText: "فيد، تصميم شعر، لحية وعناية بالوجه للرجال والأولاد. احجز دورك بثوانٍ.",
    bookNow: "احجز دورك الآن",
    whatsapp: "واتساب",
    waMsg: "مرحبا عمار، بدي أستفسر عن موعد للحلاقة.",
    services: "الخدمات",
    products: "منتجات للشراء مع الدور",
    min: "دقيقة",
    nis: "₪",
    cat_haircut_adult: "رجال",
    cat_haircut_child: "أولاد",
    cat_beard: "لحية",
    cat_facial: "عناية بالوجه",
    menOnly: "نخدم الرجال والأولاد فقط",
    location: "الطيبة، المثلث",
    hoursCustom: "ساعات العمل يحددها عمار يومياً – بدون يوم عطلة ثابت",
    step1: "اختر الخدمة",
    step2: "اختر اليوم",
    step3: "اختر الساعة",
    step4: "تفاصيلك",
    addProducts: "بدك تشتري منتج؟ (اختياري)",
    noOpenDays: "لا توجد أيام مفتوحة حالياً. تواصل مع عمار عبر واتساب.",
    free: "متاح",
    booked: "محجوز",
    blocked: "مغلق",
    past: "انتهى",
    noSlots: "لا توجد ساعات متاحة بهذا اليوم",
    fullName: "الاسم الكامل",
    phone: "رقم الهاتف",
    notes: "ملاحظة (اختياري)",
    confirm: "تأكيد الحجز",
    total: "المجموع",
    summary: "ملخص الحجز",
    success: "تم حجز دورك!",
    code: "رقم الدور",
    memberNo: "رقم العضوية",
    keepMember: "احفظ رقم العضوية ورقم هاتفك لعرض بطاقة VIP.",
    sendSummary: "إرسال الملخص لعمار بواتساب",
    bookAnother: "حجز آخر",
    err_SLOT_TAKEN: "هاي الساعة انحجزت للتو. اختر ساعة ثانية.",
    err_SLOT_BLOCKED: "هاي الساعة مغلقة.",
    err_DAY_CLOSED: "هذا اليوم غير مفتوح.",
    err_OUTSIDE_HOURS: "الساعة خارج ساعات العمل.",
    err_PAST_TIME: "هذا الوقت مضى.",
    err_INVALID_PHONE: "رقم هاتف غير صحيح (مثال 0521234567).",
    err_INVALID_NAME: "اكتب اسمك الكامل.",
    err_generic: "صار خطأ، حاول مرة ثانية.",
    vipTitle: "صالون عمار — VIP CLUB",
    vipLookup: "اعرض بطاقتي",
    vipIntro: "كل حلاقة يكملها عمار تضيف ختم أخضر. بعد 10 زيارات بتنفتح لك هدية.",
    notFoundCard: "ما لقينا بطاقة بهالتفاصيل.",
    visits: "زيارات مكتملة",
    rewardOpen: "🎉 الهدية مفتوحة!",
    remaining: "باقي {n} زيارات للهدية",
    galleryTitle: "من شغل عمار",
    close: "إغلاق",
    regModalTitle: "أهلاً بك في صالون عمار",
    regModalSub: "سجّل اسمك ورقم جوالك مرة واحدة لحجز أسرع والحصول على بطاقة VIP فوراً.",
    regSubmit: "تسجيل وإنشاء بطاقة VIP",
    regExistingTab: "مسجّل من قبل؟",
    regNewTab: "تسجيل عميل جديد / VIP",
    regLookupBtn: "عرض بطاقتي الآن",
    regSuccessNew: "تم تسجيلك بنجاح! رقم عضويتك في VIP هو #{n}",
    regSuccessExisting: "أهلاً بعودتك {name}! تم ربط بطاقة VIP #{n}",
    regHeaderBtn: "تسجيل VIP",
    regSkip: "تصفح أولاً بدون تسجيل",
    regSwitch: "تغيير الحساب / تسجيل خروج",
    regMemberOptional: "رقم العضوية (اختياري)",
    regMobilePhone: "رقم الجوال",
    regRefresh: "تحديث البطاقة",
    regMyCard: "بطاقتي المسجّلة",
  },
  he: {
    brand: "מספרת עמאר אלג'והר",
    tagline: "תספורות לגברים וילדים בטייבה",
    home: "בית",
    book: "הזמנת תור",
    vip: "מועדון VIP",
    gallery: "גלריה",
    admin: "ניהול",
    heroTitle: "הסטייל שלך מתחיל בכיסא",
    heroText: "פייד, עיצובים, זקן וטיפוח פנים לגברים וילדים. מזמינים תור בשניות.",
    bookNow: "הזמן תור עכשיו",
    whatsapp: "וואטסאפ",
    waMsg: "שלום עמאר, אשמח לתאם תור לתספורת.",
    services: "שירותים",
    products: "מוצרים לרכישה עם התור",
    min: "דק׳",
    nis: "₪",
    cat_haircut_adult: "גברים",
    cat_haircut_child: "ילדים",
    cat_beard: "זקן",
    cat_facial: "טיפוח פנים",
    menOnly: "שירות לגברים וילדים בלבד",
    location: "טייבה, המשולש",
    hoursCustom: "שעות הפעילות נקבעות על ידי עמאר מדי יום – אין יום מנוחה קבוע",
    step1: "בחר שירות",
    step2: "בחר יום",
    step3: "בחר שעה",
    step4: "הפרטים שלך",
    addProducts: "רוצה לקנות מוצר? (אופציונלי)",
    noOpenDays: "אין כרגע ימים פתוחים. אפשר לפנות לעמאר בוואטסאפ.",
    free: "פנוי",
    booked: "תפוס",
    blocked: "חסום",
    past: "עבר",
    noSlots: "אין שעות פנויות ביום הזה",
    fullName: "שם מלא",
    phone: "טלפון",
    notes: "הערה (אופציונלי)",
    confirm: "אישור התור",
    total: "סה״כ",
    summary: "סיכום התור",
    success: "התור נקבע!",
    code: "מספר תור",
    memberNo: "מספר חבר",
    keepMember: "שמור את מספר החבר והטלפון כדי לראות את כרטיס ה-VIP.",
    sendSummary: "שליחת הסיכום לעמאר בוואטסאפ",
    bookAnother: "תור נוסף",
    err_SLOT_TAKEN: "השעה הזאת נתפסה הרגע. בחר שעה אחרת.",
    err_SLOT_BLOCKED: "השעה הזאת חסומה.",
    err_DAY_CLOSED: "היום הזה לא פתוח.",
    err_OUTSIDE_HOURS: "השעה מחוץ לשעות הפעילות.",
    err_PAST_TIME: "הזמן הזה כבר עבר.",
    err_INVALID_PHONE: "מספר טלפון לא תקין (למשל 0521234567).",
    err_INVALID_NAME: "נא לכתוב שם מלא.",
    err_generic: "משהו השתבש, נסה שוב.",
    vipTitle: "מספרת עמאר — VIP CLUB",
    vipLookup: "הצג את הכרטיס שלי",
    vipIntro: "כל תספורת שעמאר משלים מוסיפה חותמת ירוקה. אחרי 10 ביקורים נפתחת הטבה.",
    notFoundCard: "לא נמצא כרטיס עם הפרטים האלה.",
    visits: "ביקורים שהושלמו",
    rewardOpen: "🎉 ההטבה נפתחה!",
    remaining: "עוד {n} ביקורים להטבה",
    galleryTitle: "מהעבודות של עמאר",
    close: "סגור",
    regModalTitle: "ברוך הבא למספרת עמאר",
    regModalSub: "הירשם פעם אחת עם שם ומספר נייד להזמנת תור מהירה וכרטיס VIP מיידי.",
    regSubmit: "הרשמה ופתיחת כרטיס VIP",
    regExistingTab: "כבר רשום במערכת?",
    regNewTab: "רישום לקוח / VIP חדש",
    regLookupBtn: "הצג כרטיס לפי נייד",
    regSuccessNew: "נרשמת בהצלחה! מספר החבר שלך ב-VIP הוא #{n}",
    regSuccessExisting: "ברוך שובך {name}! כרטיס VIP #{n} חובר",
    regHeaderBtn: "הרשמת VIP",
    regSkip: "המשך בינתיים בלי הרשמה",
    regSwitch: "החלף משתמש / התנתק",
    regMemberOptional: "מספר חבר (אופציונלי)",
    regMobilePhone: "מספר נייד",
    regRefresh: "רענן כרטיס",
    regMyCard: "הכרטיס שלי",
  },
} as const;

export type DictKey = keyof (typeof dict)["ar"];

const Ctx = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: DictKey, vars?: Record<string, string | number>) => string;
}>({
  lang: "ar",
  setLang: () => {},
  t: (k) => k,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  useEffect(() => {
    const saved = localStorage.getItem("lang");
    if (saved === "he" || saved === "ar") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = "rtl";
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("lang", l);
  };
  const t = (k: DictKey, vars?: Record<string, string | number>) => {
    let s: string = dict[lang][k] ?? k;
    if (vars) for (const [key, v] of Object.entries(vars)) s = s.replace(`{${key}}`, String(v));
    return s;
  };
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);

export function errorKey(message: string | undefined): DictKey {
  const codes = [
    "SLOT_TAKEN",
    "SLOT_BLOCKED",
    "DAY_CLOSED",
    "OUTSIDE_HOURS",
    "PAST_TIME",
    "INVALID_PHONE",
    "INVALID_NAME",
  ] as const;
  const hit = codes.find((c) => message?.includes(c));
  return hit ? (`err_${hit}` as DictKey) : "err_generic";
}
