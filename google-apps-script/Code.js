/**
 * מספרת עמאר אלג'והר (Ammar's Smart Salon)
 * קובץ Google Apps Script מלא — צד שרת מלא ל-Google Sheets ו-Google Calendar (עברית מלאה ו-RTL)
 *
 * מזהה גיליון: 1OjrJdnSH6Y3kMGaEZVFsAL2JW2p3NgpeRyYrPgOe7zU
 *
 * הוראות התקנה ב-Google Apps Script (script.google.com):
 * 1. הדבק קובץ זה בתור Code.gs / Code.js.
 * 2. הרץ פעם אחת את הפונקציה setupSheets() ליצירת כל הטאבים בעברית, עמודות ונתוני ברירת מחדל.
 * 3. הרץ createFirstAdmin("admin@example.com", "StrongPass123", "עמאר") ליצירת חשבון מנהל ראשון.
 * 4. לחץ Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 */

var SPREADSHEET_ID = "1OjrJdnSH6Y3kMGaEZVFsAL2JW2p3NgpeRyYrPgOe7zU";

var BUSINESS_RULES = {
  default_duration_min: 20,
  vip_threshold: 10,
  fixed_rest_day: "NONE",
  hours_mode: "CUSTOM",
  whatsapp: "+972525887877",
  location: "טייבה, ישראל",
  timezone: "Asia/Jerusalem",
  vip_reward_ar: "حلاقة مجانية",
  vip_reward_he: "תספורת חינם",
  calendar_id: "primary",
};

var TABS = {
  SETTINGS: "הגדרות",
  WORKING_DAYS: "ימי פעילות",
  SERVICES: "שירותים",
  PRODUCTS: "מוצרים",
  CUSTOMERS: "לקוחות ו-VIP",
  APPOINTMENTS: "יומן תורים",
  BLOCKED_TIMES: "חסימות שעות",
  ADMIN_USERS: "משתמשי ניהול",
  ACTIVITY_LOG: "יומן פעילות",
};

var COLUMNS = {};
COLUMNS[TABS.SETTINGS] = [
  { key: "key", label: "מזהה הגדרה" },
  { key: "name_he", label: "תיאור הגדרה" },
  { key: "value", label: "ערך" },
  { key: "locked", label: "נעול" },
  { key: "updated_at", label: "עודכן בתאריך" },
];
COLUMNS[TABS.WORKING_DAYS] = [
  { key: "day", label: "תאריך" },
  { key: "open_time", label: "שעת פתיחה" },
  { key: "close_time", label: "שעת סגירה" },
  { key: "updated_at", label: "עודכן בתאריך" },
];
COLUMNS[TABS.SERVICES] = [
  { key: "id", label: "מזהה" },
  { key: "category", label: "קטגוריה" },
  { key: "name_ar", label: "שם בערבית" },
  { key: "name_he", label: "שם בעברית" },
  { key: "price", label: "מחיר (₪)" },
  { key: "duration_min", label: "משך (דקות)" },
  { key: "active", label: "פעיל" },
  { key: "sort", label: "סדר תצוגה" },
  { key: "image_key", label: "מפתח תמונה" },
];
COLUMNS[TABS.PRODUCTS] = [
  { key: "id", label: "מזהה" },
  { key: "name_ar", label: "שם בערבית" },
  { key: "name_he", label: "שם בעברית" },
  { key: "price", label: "מחיר (₪)" },
  { key: "active", label: "פעיל" },
  { key: "sort", label: "סדר תצוגה" },
  { key: "image_key", label: "מפתח תמונה" },
];
COLUMNS[TABS.CUSTOMERS] = [
  { key: "id", label: "מזהה" },
  { key: "member_no", label: "מספר חבר" },
  { key: "full_name", label: "שם מלא" },
  { key: "phone", label: "טלפון" },
  { key: "language", label: "שפה מועדפת" },
  { key: "completed_visits", label: "ביקורים שהושלמו" },
  { key: "rewards_redeemed", label: "הטבות שמומשו" },
  { key: "created_at", label: "תאריך הצטרפות" },
  { key: "last_visit", label: "ביקור אחרון" },
  { key: "device_id", label: "מזהה מכשיר" },
  { key: "onesignal_id", label: "מזהה OneSignal" },
  { key: "device_platform", label: "סוג מכשיר" },
];
COLUMNS[TABS.APPOINTMENTS] = [
  { key: "id", label: "מזהה" },
  { key: "code", label: "קוד תור" },
  { key: "customer_id", label: "מזהה לקוח" },
  { key: "customer_name", label: "שם לקוח" },
  { key: "customer_phone", label: "טלפון לקוח" },
  { key: "service_id", label: "מזהה שירות" },
  { key: "service_name_he", label: "שירות" },
  { key: "starts_at", label: "שעת התחלה" },
  { key: "ends_at", label: "שעת סיום" },
  { key: "duration_min", label: "משך (דקות)" },
  { key: "price", label: "מחיר שירות (₪)" },
  { key: "products_json", label: "מוצרים (נתונים)" },
  { key: "products_total", label: "סה״כ מוצרים (₪)" },
  { key: "status", label: "סטטוס" },
  { key: "language", label: "שפה" },
  { key: "notes", label: "הערות" },
  { key: "stamped", label: "הוחתם ב-VIP" },
  { key: "calendar_event_id", label: "מזהה אירוע ביומן גוגל" },
  { key: "reminded_24h", label: "תזכורת_24ש_נשלחה" },
  { key: "reminded_2h", label: "תזכורת_שעתיים_נשלחה" },
  { key: "webhook_message_id", label: "מזהה_הודעה" },
  { key: "created_at", label: "נוצר בתאריך" },
  { key: "updated_at", label: "עודכן בתאריך" },
];
COLUMNS[TABS.BLOCKED_TIMES] = [
  { key: "id", label: "מזהה" },
  { key: "starts_at", label: "תחילת חסימה" },
  { key: "ends_at", label: "סיום חסימה" },
  { key: "reason", label: "סיבת חסימה" },
  { key: "created_at", label: "נוצר בתאריך" },
];
COLUMNS[TABS.ADMIN_USERS] = [
  { key: "id", label: "מזהה" },
  { key: "email", label: "אימייל" },
  { key: "name", label: "שם מנהל" },
  { key: "salt", label: "מפתח הצפנה" },
  { key: "password_hash", label: "סיסמה מוצפנת" },
  { key: "role", label: "תפקיד" },
  { key: "active", label: "פעיל" },
  { key: "created_at", label: "נוצר בתאריך" },
  { key: "last_login", label: "כניסה אחרונה" },
];
COLUMNS[TABS.ACTIVITY_LOG] = [
  { key: "id", label: "מזהה" },
  { key: "event_type", label: "סוג פעולה" },
  { key: "appointment_id", label: "מזהה תור" },
  { key: "performed_by", label: "בוצע על ידי" },
  { key: "description", label: "תיאור" },
  { key: "created_at", label: "תאריך ושעה" },
];

var VALID_STATUSES = ["PENDING", "CONFIRMED", "ARRIVED", "COMPLETED", "CANCELLED", "NO_SHOW"];
var VALID_CATEGORIES = ["haircut_adult", "haircut_child", "beard", "facial"];

var STATUS_TO_HE = {
  PENDING: "ממתין",
  CONFIRMED: "אושר",
  ARRIVED: "הגיע",
  COMPLETED: "הושלם",
  CANCELLED: "בוטל",
  NO_SHOW: "לא הגיע",
};
var STATUS_FROM_HE = {
  ממתין: "PENDING",
  אושר: "CONFIRMED",
  הגיע: "ARRIVED",
  הושלם: "COMPLETED",
  בוטל: "CANCELLED",
  "לא הגיע": "NO_SHOW",
};

var CATEGORY_TO_HE = {
  haircut_adult: "תספורת גברים",
  haircut_child: "תספורת ילדים",
  beard: "זקן",
  facial: "טיפול פנים",
};
var CATEGORY_FROM_HE = {
  "תספורת גברים": "haircut_adult",
  "תספורת ילדים": "haircut_child",
  זקן: "beard",
  "טיפול פנים": "facial",
};

var LANGUAGE_TO_HE = { ar: "ערבית", he: "עברית" };
var LANGUAGE_FROM_HE = { ערבית: "ar", עברית: "he" };

var SETTINGS_META_HE = {
  default_duration_min: { name: "משך תור ברירת מחדל (דקות)", valueDisplay: "20" },
  vip_threshold: { name: "מספר ביקורים לפתיחת הטבת VIP", valueDisplay: "10" },
  fixed_rest_day: { name: "יום מנוחה קבוע", valueDisplay: "ללא יום מנוחה קבוע" },
  hours_mode: { name: "מצב שעות פעילות", valueDisplay: "מותאם אישית על ידי עמאר" },
  whatsapp: { name: "מספר וואטסאפ רשמי", valueDisplay: "+972525887877" },
  location: { name: "מיקום המספרה", valueDisplay: "טייבה, ישראל" },
  timezone: { name: "אזור זמן", valueDisplay: "Asia/Jerusalem" },
  vip_reward_ar: { name: "תיאור הטבת VIP (ערבית)", valueDisplay: "حلاقة مجانية" },
  vip_reward_he: { name: "תיאור הטבת VIP (עברית)", valueDisplay: "תספורת חינם" },
  calendar_id: { name: "מזהה יומן גוגל (primary ליומן הראשי)", valueDisplay: "primary" },
  make_webhook_url: { name: "כתובת Make.com Webhook להודעות ותזכורות", valueDisplay: "" },
};

/* ==========================================================================
   1. יצירה והכנת כל הטאבים בגיליון בעברית מלאה (RTL)
   ========================================================================== */

/**
 * יוצר את כל הטאבים הנדרשים בגיליון בעברית מלאה, מגדיר כיווניות RTL,
 * כותרות, אימות נתונים, וזורע שירותים, מוצרים, הגדרות וימי עבודה.
 */
function setupSheets() {
  var ss = getSpreadsheet_();
  ss.setSpreadsheetLocale("iw_IL");
  ss.setSpreadsheetTimeZone(BUSINESS_RULES.timezone);
  var nowStr = formatDateTimeIsrael_(new Date());

  // הסרת טאב ברירת מחדל "Sheet1" / "גיליון1" אם קיים וריק לאחר יצירת הטאבים
  Object.keys(COLUMNS).forEach(function (tabName) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }
    sheet.setRightToLeft(true);

    var cols = COLUMNS[tabName];
    var labels = cols.map(function (c) {
      return c.label;
    });

    if (sheet.getLastRow() === 0 || sheet.getLastRow() === 1) {
      sheet.getRange(1, 1, 1, labels.length).setValues([labels]);
      sheet
        .getRange(1, 1, 1, labels.length)
        .setFontWeight("bold")
        .setBackground("#1f2937")
        .setFontColor("#ffffff")
        .setHorizontalAlignment("right");
      sheet.setFrozenRows(1);
    } else {
      // שדרוג גיליון קיים: הוספת עמודות חסרות בסוף שורת הכותרת בלי למחוק נתונים
      var currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
      var missingLabels = labels.filter(function (lbl) {
        return currentHeaders.indexOf(lbl) === -1;
      });
      if (missingLabels.length > 0) {
        var startCol = currentHeaders.length + 1;
        var headerRange = sheet.getRange(1, startCol, 1, missingLabels.length);
        headerRange.setValues([missingLabels]);
        headerRange
          .setFontWeight("bold")
          .setBackground("#1f2937")
          .setFontColor("#ffffff")
          .setHorizontalAlignment("right");
      }
    }
  });

  // ניקוי גיליון ברירת מחדל ריק אם נשאר
  ["Sheet1", "גיליון1"].forEach(function (defName) {
    var defSheet = ss.getSheetByName(defName);
    if (defSheet && defSheet.getLastRow() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(defSheet);
    }
  });

  // הגדרות מערכת נעולות (Version 2.0) + מפתחות אינטגרציה
  var settingsSheet = ss.getSheetByName(TABS.SETTINGS);
  var allSettingKeys = Object.keys(SETTINGS_META_HE);
  if (settingsSheet.getLastRow() <= 1) {
    var settingsRows = allSettingKeys.map(function (k) {
      var meta = SETTINGS_META_HE[k] || { name: k, valueDisplay: "" };
      var isLocked = k !== "calendar_id" && k !== "make_webhook_url" ? "כן" : "לא";
      return [k, meta.name, meta.valueDisplay, isLocked, nowStr];
    });
    settingsSheet.getRange(2, 1, settingsRows.length, COLUMNS[TABS.SETTINGS].length).setValues(settingsRows);
  } else {
    var existingSettings = readTable_(TABS.SETTINGS);
    var hasWebhookRow = findOne_(existingSettings, function (r) {
      return String(r.key) === "make_webhook_url";
    });
    if (!hasWebhookRow) {
      var whMeta = SETTINGS_META_HE.make_webhook_url;
      appendRow_(TABS.SETTINGS, {
        key: "make_webhook_url",
        name_he: whMeta.name,
        value: "",
        locked: false,
        updated_at: nowStr,
      });
    }
  }

  // שירותים (לגברים וילדים בלבד)
  var servicesSheet = ss.getSheetByName(TABS.SERVICES);
  if (servicesSheet.getLastRow() <= 1) {
    var seedServices = [
      ["11111111-1111-4111-8111-111111111101", "תספורת גברים", "حلاقة رجالي", "תספורת גבר", 60, 20, "כן", 1, "fade"],
      ["11111111-1111-4111-8111-111111111102", "תספורת ילדים", "حلاقة ولد", "תספורת ילד", 40, 20, "כן", 2, "kid"],
      ["11111111-1111-4111-8111-111111111103", "זקן", "ترتيب لحية", "סידור זקן", 30, 20, "כן", 3, "designs"],
      ["11111111-1111-4111-8111-111111111104", "תספורת גברים", "حلاقة + لحية", "תספורת + זקן", 80, 40, "כן", 4, "salon"],
      ["11111111-1111-4111-8111-111111111105", "טיפול פנים", "تنظيف بشرة للوجه", "טיפול פנים", 90, 40, "כן", 5, "black-mask"],
    ];
    servicesSheet.getRange(2, 1, seedServices.length, COLUMNS[TABS.SERVICES].length).setValues(seedServices);
  }

  // מוצרים לרכישה עם התור
  var productsSheet = ss.getSheetByName(TABS.PRODUCTS);
  if (productsSheet.getLastRow() <= 1) {
    var seedProducts = [
      ["22222222-2222-4222-8222-222222222201", "واكس للشعر", "ווקס לשיער", 45, "כן", 1, "gel"],
      ["22222222-2222-4222-8222-222222222202", "زيت لحية", "שמן זקן", 55, "כן", 2, "gel"],
      ["22222222-2222-4222-8222-222222222203", "شامبو رجالي", "שמפו לגבר", 40, "כן", 3, "gel"],
    ];
    productsSheet.getRange(2, 1, seedProducts.length, COLUMNS[TABS.PRODUCTS].length).setValues(seedProducts);
  }

  // ימי פעילות — 7 ימים קדימה מיום פתיחת המספרה
  var daysSheet = ss.getSheetByName(TABS.WORKING_DAYS);
  if (daysSheet.getLastRow() <= 1) {
    var today = todayInIsrael_();
    var dayRows = [];
    for (var d = 0; d < 7; d++) {
      dayRows.push([addDays_(today, d), "09:00", "20:00", nowStr]);
    }
    daysSheet.getRange(2, 1, dayRows.length, COLUMNS[TABS.WORKING_DAYS].length).setValues(dayRows);
  }

  // שמירה על טלפונים ותאריכים/שעות כטקסט כדי לא לאבד אפס מוביל
  ss.getSheetByName(TABS.CUSTOMERS).getRange("D:D").setNumberFormat("@");
  ss.getSheetByName(TABS.APPOINTMENTS).getRange("E:E").setNumberFormat("@");
  ss.getSheetByName(TABS.WORKING_DAYS).getRange("A:C").setNumberFormat("@");

  // רשימות נפתחות נוחות לעבודה ישירה בגיליון (סטטוס תור וקטגוריית שירות)
  var apptSheet = ss.getSheetByName(TABS.APPOINTMENTS);
  var statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["ממתין", "אושר", "הגיע", "הושלם", "בוטל", "לא הגיע"], true)
    .build();
  apptSheet.getRange("N2:N1000").setDataValidation(statusRule);

  var catRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["תספורת גברים", "תספורת ילדים", "זקן", "טיפול פנים"], true)
    .build();
  servicesSheet.getRange("B2:B200").setDataValidation(catRule);

  // התאמת רוחב עמודות בכל הטאבים
  Object.keys(COLUMNS).forEach(function (tabName) {
    var s = ss.getSheetByName(tabName);
    if (s) {
      s.autoResizeColumns(1, COLUMNS[tabName].length);
    }
  });

  logActivity_("אתחול גיליון", "", "מערכת", "נוצרו כל הטאבים בעברית מלאה לפי חוקי גרסה 2.0");
  return { ok: true, spreadsheetId: SPREADSHEET_ID };
}

/**
 * פונקציית עזר להרצה ידנית מתוך עורך Apps Script ליצירת המנהל הראשון.
 */
function createFirstAdmin(email, password, name) {
  return registerAdmin_({ email: email, password: password, name: name || "עמאר - מנהל" }, true);
}

/**
 * פונקציה להרצה ישירה מתוך עורך Apps Script (ללא פרמטרים):
 * 1. יוצרת או מעדכנת מנהל עבור amarappvip@gmail.com עם סיסמה תואמת דרישות (8+ תווים, אותיות ומספרים).
 *    אפשר להגדיר מראש מאפיין סקריפט ADMIN_INIT_PASSWORD, ואם לא הוגדר תיווצר סיסמה חזקה אקראית שתיכתב ליומן ההרצה.
 * 2. יוצרת את הלקוח ראמי (0508860896) בטאב "לקוחות ו-VIP".
 */
function setupAdminAndInitialCustomer() {
  var ss = getSpreadsheet_();
  if (!ss.getSheetByName(TABS.ADMIN_USERS) || !ss.getSheetByName(TABS.CUSTOMERS)) {
    setupSheets();
  }
  var email = "amarappvip@gmail.com";
  var name = "עמאר - מנהל";
  var scriptProps = PropertiesService.getScriptProperties();
  var configuredPass = scriptProps.getProperty("ADMIN_INIT_PASSWORD");
  var password =
    configuredPass && String(configuredPass).length >= 8
      ? String(configuredPass)
      : "Amar" + Utilities.getUuid().replace(/-/g, "").slice(0, 8) + "1!";

  var admins = readTable_(TABS.ADMIN_USERS);
  var existingAdmin = findOne_(admins, function (a) {
    return String(a.email).toLowerCase() === email;
  });

  if (existingAdmin) {
    var salt = Utilities.getUuid();
    var hash = hashPassword_(password, salt);
    updateRowByField_(TABS.ADMIN_USERS, "id", existingAdmin.id, {
      name: name,
      salt: salt,
      password_hash: hash,
      active: true,
    });
    logActivity_("עדכון מנהל", "", email, "עודכנה סיסמת מנהל בהרצה ידנית");
  } else {
    registerAdmin_({ email: email, password: password, name: name }, true);
  }

  var customer = upsertCustomer_("ראמי", cleanPhone_("0508860896"), "he");
  logActivity_(
    "יצירת לקוח",
    "",
    email,
    customer.full_name + " (" + customer.phone + ") · כרטיס VIP #" + customer.member_no
  );

  Logger.log("=== הושלם בהצלחה ===");
  Logger.log("אימייל מנהל: " + email);
  Logger.log("סיסמת התחברות: " + password);
  Logger.log("לקוח נוצר: " + customer.full_name + " | טלפון: " + customer.phone + " | מספר חבר VIP: " + customer.member_no);

  return {
    ok: true,
    admin_email: email,
    password: password,
    customer: {
      id: customer.id,
      member_no: Number(customer.member_no),
      full_name: customer.full_name,
      phone: customer.phone,
    },
  };
}

/* ==========================================================================
   2. נקודות כניסה ל-WEB APP (קריאה וכתיבה HTTP API)
   ========================================================================== */

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || "health");
    var result = dispatchAction_(action, params, null);
    return jsonResponse_({ ok: true, data: result });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  try {
    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    var body = JSON.parse(rawBody);
    var params = (e && e.parameter) || {};
    var action = String(body.action || params.action || "");
    var token = body.token || params.token || null;
    var result = dispatchAction_(action, body, token);
    return jsonResponse_({ ok: true, data: result });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function dispatchAction_(action, payload, token) {
  switch (action) {
    case "health":
      return { status: "ok", timezone: BUSINESS_RULES.timezone, spreadsheetId: SPREADSHEET_ID };

    // קריאה ציבורית: קטלוג, ימים פתוחים, שעות פנויות וכרטיס VIP
    case "getCatalog":
      return getCatalog_();
    case "getOpenDays":
      return getOpenDays_();
    case "getAvailability":
      return getAvailability_(payload.day || payload._day, payload.service_id || payload._service_id);
    case "getVipCard":
      return getVipCard_(payload.phone || payload._phone, payload.member_no || payload._member_no);

    // הזמנת תור, התחברות לקוח לפי טלפון ושינוי מועד תור
    case "bookAppointment":
      return bookAppointment_(payload);
    case "customerLoginByPhone":
      return customerLoginByPhone_(payload);
    case "getCustomerAppointments":
      return getCustomerAppointments_(payload.phone || payload._phone);
    case "rescheduleAppointment":
      return rescheduleAppointment_(payload);

    // התחברות והרשמת מנהל
    case "adminRegisterFirst":
      return registerAdmin_(payload, false);
    case "adminLogin":
      return loginAdmin_(payload);
    case "adminLogout":
      return logoutAdmin_(token);
    case "adminSession":
      return { admin: verifyAdminToken_(token) };

    // פעולות ניהול (דורשות טוקן מנהל תקף)
    case "adminDashboard":
      requireAdmin_(token);
      return getAdminDashboard_();
    case "adminGetDays":
      requireAdmin_(token);
      return readTable_(TABS.WORKING_DAYS)
        .filter(function (d) {
          return String(d.day) >= todayInIsrael_();
        })
        .sort(byFieldAsc_("day"));
    case "adminUpsertDay":
      return adminUpsertDay_(requireAdmin_(token), payload);
    case "adminDeleteDay":
      return adminDeleteDay_(requireAdmin_(token), payload.day);
    case "adminGetAppointments":
      requireAdmin_(token);
      return adminGetAppointments_(payload.day);
    case "adminSetStatus":
      return adminSetStatus_(
        requireAdmin_(token),
        payload.appointment_id || payload._appointment_id,
        payload.status || payload._status
      );
    case "adminGetCustomers":
      requireAdmin_(token);
      return readTable_(TABS.CUSTOMERS).sort(function (a, b) {
        return Number(b.completed_visits) - Number(a.completed_visits);
      });
    case "adminRedeemReward":
      return adminRedeemReward_(requireAdmin_(token), payload.customer_id || payload._customer_id);
    case "adminGetBlocks":
      requireAdmin_(token);
      return adminGetBlocks_();
    case "adminBlockTime":
      return adminBlockTime_(requireAdmin_(token), payload);
    case "adminDeleteBlock":
      return adminDeleteBlock_(requireAdmin_(token), payload.id);
    case "adminSaveService":
      return adminSaveService_(requireAdmin_(token), payload);
    case "adminSaveProduct":
      return adminSaveProduct_(requireAdmin_(token), payload);
    case "setupSheets":
      requireAdmin_(token);
      return setupSheets();
    case "processScheduledReminders":
      requireAdmin_(token);
      return processScheduledReminders();
    case "testMakeWebhook":
      requireAdmin_(token);
      return testMakeWebhook();

    default:
      throw new Error("UNKNOWN_ACTION: " + action);
  }
}

/* ==========================================================================
   3. מנוע הזמנות, זמינות יומן וכרטיס VIP
   ========================================================================== */

function getCatalog_() {
  var services = readTable_(TABS.SERVICES)
    .filter(function (s) {
      return toBool_(s.active);
    })
    .sort(byNumberAsc_("sort"));

  var products = readTable_(TABS.PRODUCTS)
    .filter(function (p) {
      return toBool_(p.active);
    })
    .sort(byNumberAsc_("sort"));

  return { services: services, products: products, settings: getSettingsMap_() };
}

function getOpenDays_() {
  var today = todayInIsrael_();
  return readTable_(TABS.WORKING_DAYS)
    .filter(function (d) {
      return String(d.day) >= today;
    })
    .sort(byFieldAsc_("day"))
    .slice(0, 30);
}

function getAvailability_(day, serviceId) {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(String(day))) {
    throw new Error("INVALID_DAY");
  }
  var days = readTable_(TABS.WORKING_DAYS);
  var wd = findOne_(days, function (d) {
    return String(d.day) === String(day);
  });
  if (!wd) return [];

  var step = BUSINESS_RULES.default_duration_min;
  var services = readTable_(TABS.SERVICES);
  var svc = findOne_(services, function (s) {
    return String(s.id) === String(serviceId) && toBool_(s.active);
  });
  var dur = svc ? Number(svc.duration_min) : step;

  var appointments = readTable_(TABS.APPOINTMENTS).filter(function (a) {
    return a.status !== "CANCELLED" && a.status !== "NO_SHOW";
  });
  var blocks = readTable_(TABS.BLOCKED_TIMES);

  var openDate = israelLocalToDate_(day, String(wd.open_time));
  var closeDate = israelLocalToDate_(day, String(wd.close_time));
  var nowMs = Date.now();
  var slots = [];
  var cursorMs = openDate.getTime();

  while (cursorMs + dur * 60000 <= closeDate.getTime()) {
    var endMs = cursorMs + dur * 60000;
    var state = "free";
    if (cursorMs <= nowMs) {
      state = "past";
    } else if (hasRangeOverlap_(blocks, cursorMs, endMs)) {
      state = "blocked";
    } else if (hasRangeOverlap_(appointments, cursorMs, endMs)) {
      state = "booked";
    }
    slots.push({
      slot_time: formatTimeIsrael_(new Date(cursorMs)),
      starts_at: new Date(cursorMs).toISOString(),
      state: state,
    });
    cursorMs += step * 60000;
  }
  return slots;
}

function bookAppointment_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var serviceId = String(payload.service_id || payload._service_id || "");
    var day = String(payload.day || payload._day || "");
    var time = String(payload.time || payload._time || "");
    var fullName = String(payload.full_name || payload._full_name || "").trim();
    var rawPhone = String(payload.phone || payload._phone || "");
    var language = payload.language === "he" || payload._language === "he" ? "he" : "ar";
    var notes = String(payload.notes || payload._notes || "").trim();
    var productIds = payload.product_ids || payload._product_ids || [];

    if (fullName.length < 2 || fullName.length > 80) throw new Error("INVALID_NAME");
    var cleanedPhone = cleanPhone_(rawPhone);
    if (!/^05\d{8}$/.test(cleanedPhone)) throw new Error("INVALID_PHONE");
    if (notes.length > 300) throw new Error("INVALID_NOTES");
    if (!/^[0-2]\d:[0-5]\d$/.test(time)) throw new Error("INVALID_TIME");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("DAY_CLOSED");

    var svc = findOne_(readTable_(TABS.SERVICES), function (s) {
      return String(s.id) === serviceId && toBool_(s.active);
    });
    if (!svc) throw new Error("INVALID_SERVICE");

    var wd = findOne_(readTable_(TABS.WORKING_DAYS), function (d) {
      return String(d.day) === day;
    });
    if (!wd) throw new Error("DAY_CLOSED");

    var dur = Number(svc.duration_min);
    var openDate = israelLocalToDate_(day, String(wd.open_time));
    var closeDate = israelLocalToDate_(day, String(wd.close_time));
    var startDate = israelLocalToDate_(day, time);
    var endDate = new Date(startDate.getTime() + dur * 60000);

    if (startDate.getTime() < openDate.getTime() || endDate.getTime() > closeDate.getTime()) {
      throw new Error("OUTSIDE_HOURS");
    }
    var diffMins = Math.round((startDate.getTime() - openDate.getTime()) / 60000);
    if (diffMins % BUSINESS_RULES.default_duration_min !== 0) {
      throw new Error("INVALID_TIME");
    }
    if (startDate.getTime() <= Date.now()) {
      throw new Error("PAST_TIME");
    }

    var blocks = readTable_(TABS.BLOCKED_TIMES);
    if (hasRangeOverlap_(blocks, startDate.getTime(), endDate.getTime())) {
      throw new Error("SLOT_BLOCKED");
    }

    var activeAppts = readTable_(TABS.APPOINTMENTS).filter(function (a) {
      return a.status !== "CANCELLED" && a.status !== "NO_SHOW";
    });
    if (hasRangeOverlap_(activeAppts, startDate.getTime(), endDate.getTime())) {
      throw new Error("SLOT_TAKEN");
    }

    // שמירה / עדכון לקוח
    var customer = upsertCustomer_(fullName, cleanedPhone, language);

    // מוצרים נלווים
    var allProducts = readTable_(TABS.PRODUCTS);
    var selectedProducts = [];
    var productsTotal = 0;
    if (Array.isArray(productIds)) {
      productIds.forEach(function (pid) {
        var prod = findOne_(allProducts, function (p) {
          return String(p.id) === String(pid) && toBool_(p.active);
        });
        if (prod) {
          selectedProducts.push({
            id: prod.id,
            name_ar: prod.name_ar,
            name_he: prod.name_he,
            price: Number(prod.price),
          });
          productsTotal += Number(prod.price);
        }
      });
    }

    var nowIso = new Date().toISOString();
    var apptId = Utilities.getUuid();
    var code = Utilities.getUuid().replace(/-/g, "").slice(0, 6).toUpperCase();

    var apptObj = {
      id: apptId,
      code: code,
      customer_id: customer.id,
      customer_name: customer.full_name,
      customer_phone: customer.phone,
      service_id: svc.id,
      service_name_he: svc.name_he,
      starts_at: startDate.toISOString(),
      ends_at: endDate.toISOString(),
      duration_min: dur,
      price: Number(svc.price),
      products_json: JSON.stringify(selectedProducts),
      products_total: productsTotal,
      status: "PENDING",
      language: language,
      notes: notes,
      stamped: false,
      calendar_event_id: "",
      reminded_24h: false,
      reminded_2h: false,
      webhook_message_id: "",
      created_at: nowIso,
      updated_at: nowIso,
    };

    // יצירת אירוע ביומן גוגל של עמאר
    apptObj.calendar_event_id = createCalendarEvent_(apptObj, customer, svc, selectedProducts);

    // שליחת התראה מיידית ל-Make.com (לעמאר וללקוח) ללא חסימת ההזמנה במקרה של תקלת רשת
    var whMsgId = notifyMakeBooking_(apptObj, customer, svc, selectedProducts);
    if (whMsgId) {
      apptObj.webhook_message_id = whMsgId;
    }

    appendRow_(TABS.APPOINTMENTS, apptObj);
    logActivity_(
      "קביעת תור",
      apptId,
      "לקוח",
      customer.full_name + " (" + customer.phone + ") · " + day + " " + time + " · " + svc.name_he
    );

    return {
      id: apptObj.id,
      code: apptObj.code,
      member_no: Number(customer.member_no),
      starts_at: apptObj.starts_at,
      ends_at: apptObj.ends_at,
      duration_min: apptObj.duration_min,
      service_price: Number(svc.price),
      products_total: productsTotal,
      calendar_event_id: apptObj.calendar_event_id,
    };
  } finally {
    lock.releaseLock();
  }
}

function getVipCard_(phone, memberNo) {
  var cleaned = cleanPhone_(String(phone || ""));
  var num = Number(memberNo);
  var customer = findOne_(readTable_(TABS.CUSTOMERS), function (c) {
    return cleanPhone_(String(c.phone)) === cleaned && Number(c.member_no) === num;
  });
  if (!customer) return null;

  var th = BUSINESS_RULES.vip_threshold;
  var completed = Number(customer.completed_visits || 0);
  var redeemed = Number(customer.rewards_redeemed || 0);
  var stamps = Math.max(0, completed - redeemed * th);
  return {
    full_name: customer.full_name,
    member_no: Number(customer.member_no),
    completed_visits: completed,
    threshold: th,
    stamps: Math.min(stamps, th),
    reward_available: stamps >= th,
    rewards_redeemed: redeemed,
  };
}

function customerLoginByPhone_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var cleaned = cleanPhone_(String(payload.phone || payload._phone || ""));
    if (!/^05\d{8}$/.test(cleaned)) throw new Error("INVALID_PHONE");

    var fullName = String(payload.full_name || payload._full_name || "").trim();
    var language = payload.language === "he" || payload._language === "he" ? "he" : "ar";
    var deviceId = String(payload.device_id || "").trim();
    var onesignalId = String(payload.onesignal_id || "").trim();
    var devicePlatform = String(payload.device_platform || "").trim();

    var customers = readTable_(TABS.CUSTOMERS);
    var existing = findOne_(customers, function (c) {
      return cleanPhone_(String(c.phone)) === cleaned;
    });

    var customer;
    if (existing) {
      var patch = { language: language };
      if (fullName.length >= 2 && fullName.length <= 80) patch.full_name = fullName;
      if (deviceId) patch.device_id = deviceId;
      if (onesignalId) patch.onesignal_id = onesignalId;
      if (devicePlatform) patch.device_platform = devicePlatform;
      updateRowByField_(TABS.CUSTOMERS, "id", existing.id, patch);
      customer = Object.assign({}, existing, patch);
      logActivity_(
        "התחברות לקוח ושיוך מכשיר",
        "",
        cleaned,
        customer.full_name + (devicePlatform ? " · " + devicePlatform : "")
      );
    } else {
      if (fullName.length < 2 || fullName.length > 80) {
        throw new Error("CUSTOMER_NEEDS_NAME");
      }
      customer = upsertCustomer_(fullName, cleaned, language, {
        device_id: deviceId,
        onesignal_id: onesignalId,
        device_platform: devicePlatform,
      });
      logActivity_(
        "הצטרפות לקוח והתקנת אפליקציה",
        "",
        cleaned,
        customer.full_name + " · כרטיס VIP #" + customer.member_no
      );
    }

    var th = BUSINESS_RULES.vip_threshold;
    var completed = Number(customer.completed_visits || 0);
    var redeemed = Number(customer.rewards_redeemed || 0);
    var stamps = Math.max(0, completed - redeemed * th);

    return {
      customer: {
        id: customer.id,
        member_no: Number(customer.member_no),
        full_name: customer.full_name,
        phone: customer.phone,
        language: customer.language || language,
        completed_visits: completed,
        rewards_redeemed: redeemed,
        threshold: th,
        stamps: Math.min(stamps, th),
        reward_available: stamps >= th,
        device_id: customer.device_id || deviceId,
        onesignal_id: customer.onesignal_id || onesignalId,
      },
      appointments: getCustomerAppointments_(cleaned),
    };
  } finally {
    lock.releaseLock();
  }
}

function getCustomerAppointments_(phone) {
  var cleaned = cleanPhone_(String(phone || ""));
  if (!/^05\d{8}$/.test(cleaned)) return [];

  var services = indexBy_(readTable_(TABS.SERVICES), "id");
  var customers = indexBy_(readTable_(TABS.CUSTOMERS), "id");
  var nowMs = Date.now() - 30 * 60000;

  return readTable_(TABS.APPOINTMENTS)
    .filter(function (a) {
      var cust = customers[a.customer_id];
      var apptPhone = cleanPhone_(String(a.customer_phone || (cust ? cust.phone : "")));
      var endMs = new Date(a.ends_at).getTime();
      var activeStatus = a.status === "PENDING" || a.status === "CONFIRMED" || a.status === "ARRIVED";
      return apptPhone === cleaned && activeStatus && endMs >= nowMs;
    })
    .sort(byFieldAsc_("starts_at"))
    .map(function (a) {
      var svc = services[a.service_id] || null;
      var prods = [];
      try {
        prods = JSON.parse(a.products_json || "[]");
      } catch (e) {}
      var dt = new Date(a.starts_at);
      return {
        id: a.id,
        code: a.code,
        service_id: a.service_id,
        service_name_he: (svc && svc.name_he) || a.service_name_he || "תספורת",
        service_name_ar: (svc && svc.name_ar) || a.service_name_he || "حلاقة",
        day: formatDateIsrael_(dt),
        time: formatTimeIsrael_(dt),
        starts_at: a.starts_at,
        ends_at: a.ends_at,
        duration_min: Number(a.duration_min || BUSINESS_RULES.default_duration_min),
        price: Number(a.price || 0),
        products: prods,
        products_total: Number(a.products_total || 0),
        status: a.status,
        notes: a.notes || "",
        stamped: toBool_(a.stamped),
      };
    });
}

function rescheduleAppointment_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var apptId = String(payload.appointment_id || payload._appointment_id || "");
    var rawPhone = String(payload.phone || payload._phone || "");
    var cleanedPhone = cleanPhone_(rawPhone);
    var day = String(payload.day || payload._day || "");
    var time = String(payload.time || payload._time || "");
    var hasNotes = payload.notes !== undefined;
    var notes = hasNotes ? String(payload.notes || "").trim() : undefined;

    if (!apptId) throw new Error("NOT_FOUND");
    if (!/^05\d{8}$/.test(cleanedPhone)) throw new Error("INVALID_PHONE");
    if (!/^[0-2]\d:[0-5]\d$/.test(time)) throw new Error("INVALID_TIME");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("DAY_CLOSED");
    if (notes !== undefined && notes.length > 300) throw new Error("INVALID_NOTES");

    var appt = findOne_(readTable_(TABS.APPOINTMENTS), function (a) {
      return String(a.id) === apptId;
    });
    if (!appt) throw new Error("NOT_FOUND");
    if (toBool_(appt.stamped) || appt.status === "COMPLETED" || appt.status === "CANCELLED" || appt.status === "NO_SHOW") {
      throw new Error("CANNOT_RESCHEDULE");
    }

    var customer = findOne_(readTable_(TABS.CUSTOMERS), function (c) {
      return String(c.id) === String(appt.customer_id);
    });
    var ownerPhone = cleanPhone_(String(appt.customer_phone || (customer ? customer.phone : "")));
    if (ownerPhone !== cleanedPhone) {
      throw new Error("FORBIDDEN");
    }

    var svc = findOne_(readTable_(TABS.SERVICES), function (s) {
      return String(s.id) === String(appt.service_id);
    });
    var dur = Number(appt.duration_min || (svc ? svc.duration_min : BUSINESS_RULES.default_duration_min));

    var wd = findOne_(readTable_(TABS.WORKING_DAYS), function (d) {
      return String(d.day) === day;
    });
    if (!wd) throw new Error("DAY_CLOSED");

    var openDate = israelLocalToDate_(day, String(wd.open_time));
    var closeDate = israelLocalToDate_(day, String(wd.close_time));
    var startDate = israelLocalToDate_(day, time);
    var endDate = new Date(startDate.getTime() + dur * 60000);

    if (startDate.getTime() < openDate.getTime() || endDate.getTime() > closeDate.getTime()) {
      throw new Error("OUTSIDE_HOURS");
    }
    var diffMins = Math.round((startDate.getTime() - openDate.getTime()) / 60000);
    if (diffMins % BUSINESS_RULES.default_duration_min !== 0) {
      throw new Error("INVALID_TIME");
    }
    if (startDate.getTime() <= Date.now()) {
      throw new Error("PAST_TIME");
    }

    var blocks = readTable_(TABS.BLOCKED_TIMES);
    if (hasRangeOverlap_(blocks, startDate.getTime(), endDate.getTime())) {
      throw new Error("SLOT_BLOCKED");
    }

    var otherAppts = readTable_(TABS.APPOINTMENTS).filter(function (a) {
      return String(a.id) !== apptId && a.status !== "CANCELLED" && a.status !== "NO_SHOW";
    });
    if (hasRangeOverlap_(otherAppts, startDate.getTime(), endDate.getTime())) {
      throw new Error("SLOT_TAKEN");
    }

    var oldStartDt = new Date(appt.starts_at);
    var oldDay = formatDateIsrael_(oldStartDt);
    var oldTime = formatTimeIsrael_(oldStartDt);

    var patch = {
      starts_at: startDate.toISOString(),
      ends_at: endDate.toISOString(),
      reminded_24h: false,
      reminded_2h: false,
      updated_at: new Date().toISOString(),
    };
    if (notes !== undefined) patch.notes = notes;

    var updatedCalId = syncCalendarReschedule_(appt, startDate, endDate, customer, svc, notes);
    if (updatedCalId && updatedCalId !== appt.calendar_event_id) {
      patch.calendar_event_id = updatedCalId;
    }

    updateRowByField_(TABS.APPOINTMENTS, "id", apptId, patch);

    var updatedAppt = Object.assign({}, appt, patch);
    notifyMakeReschedule_(updatedAppt, customer, svc, oldDay, oldTime, day, time);

    logActivity_(
      "שינוי מועד תור",
      apptId,
      cleanedPhone,
      (customer ? customer.full_name : appt.customer_name) +
        " · מ-" + oldDay + " " + oldTime + " ל-" + day + " " + time
    );

    return {
      id: apptId,
      code: appt.code,
      starts_at: patch.starts_at,
      ends_at: patch.ends_at,
      day: day,
      time: time,
      old_day: oldDay,
      old_time: oldTime,
    };
  } finally {
    lock.releaseLock();
  }
}

/* ==========================================================================
   4. התחברות והרשמת מנהל (משתמשי ניהול)
   ========================================================================== */

function registerAdmin_(payload, allowAdditional) {
  var email = String(payload.email || "").trim().toLowerCase();
  var password = String(payload.password || "");
  var name = String(payload.name || "מנהל").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("INVALID_EMAIL");
  if (password.length < 8) throw new Error("WEAK_PASSWORD");

  var admins = readTable_(TABS.ADMIN_USERS);
  if (!allowAdditional && admins.length > 0) {
    throw new Error("ADMIN_ALREADY_EXISTS");
  }
  var dup = findOne_(admins, function (a) {
    return String(a.email).toLowerCase() === email;
  });
  if (dup) throw new Error("EMAIL_EXISTS");

  var salt = Utilities.getUuid();
  var hash = hashPassword_(password, salt);
  var nowIso = new Date().toISOString();
  var adminRow = {
    id: Utilities.getUuid(),
    email: email,
    name: name,
    salt: salt,
    password_hash: hash,
    role: "מנהל",
    active: true,
    created_at: nowIso,
    last_login: nowIso,
  };
  appendRow_(TABS.ADMIN_USERS, adminRow);
  logActivity_("יצירת מנהל", "", email, "נוצר חשבון מנהל: " + name);

  var token = issueAdminToken_(adminRow);
  return {
    token: token,
    admin: { id: adminRow.id, email: adminRow.email, name: adminRow.name, role: "admin" },
  };
}

function loginAdmin_(payload) {
  var email = String(payload.email || "").trim().toLowerCase();
  var password = String(payload.password || "");
  if (!email || !password) throw new Error("INVALID_CREDENTIALS");

  var admin = findOne_(readTable_(TABS.ADMIN_USERS), function (a) {
    return String(a.email).toLowerCase() === email && toBool_(a.active);
  });
  if (!admin) throw new Error("INVALID_CREDENTIALS");

  var candidateHash = hashPassword_(password, String(admin.salt));
  if (candidateHash !== String(admin.password_hash)) {
    throw new Error("INVALID_CREDENTIALS");
  }

  updateRowByField_(TABS.ADMIN_USERS, "id", admin.id, { last_login: new Date().toISOString() });
  var token = issueAdminToken_(admin);
  return {
    token: token,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: "admin" },
  };
}

function logoutAdmin_(token) {
  if (token) {
    CacheService.getScriptCache().remove("admin_tok_" + token);
  }
  return { loggedOut: true };
}

function issueAdminToken_(admin) {
  var token = Utilities.getUuid() + "-" + Utilities.getUuid();
  var payload = JSON.stringify({
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: "admin",
  });
  CacheService.getScriptCache().put("admin_tok_" + token, payload, 21600);
  return token;
}

function verifyAdminToken_(token) {
  if (!token) return null;
  var cached = CacheService.getScriptCache().get("admin_tok_" + token);
  if (!cached) return null;
  try {
    return JSON.parse(cached);
  } catch (e) {
    return null;
  }
}

function requireAdmin_(token) {
  var admin = verifyAdminToken_(token);
  if (!admin || admin.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return admin;
}

/* ==========================================================================
   5. ניהול יומן, תורים, לקוחות VIP, חסימות וקטלוג
   ========================================================================== */

function getAdminDashboard_() {
  var today = todayInIsrael_();
  var appts = readTable_(TABS.APPOINTMENTS);
  var customers = readTable_(TABS.CUSTOMERS);

  var todayCount = appts.filter(function (a) {
    return formatDateIsrael_(new Date(a.starts_at)) === today && a.status !== "CANCELLED";
  }).length;
  var pendingCount = appts.filter(function (a) {
    return a.status === "PENDING";
  }).length;
  var completedCount = appts.filter(function (a) {
    return a.status === "COMPLETED";
  }).length;
  var vipReadyCount = customers.filter(function (c) {
    var stamps =
      Number(c.completed_visits || 0) - Number(c.rewards_redeemed || 0) * BUSINESS_RULES.vip_threshold;
    return stamps >= BUSINESS_RULES.vip_threshold;
  }).length;

  return {
    today: todayCount,
    pending: pendingCount,
    completed: completedCount,
    vipReady: vipReadyCount,
  };
}

function adminUpsertDay_(admin, payload) {
  var day = String(payload.day || "");
  var openTime = String(payload.open_time || "");
  var closeTime = String(payload.close_time || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("INVALID_DAY");
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(openTime) || !/^\d{2}:\d{2}(:\d{2})?$/.test(closeTime)) {
    throw new Error("INVALID_TIME");
  }
  if (closeTime <= openTime) throw new Error("CLOSE_BEFORE_OPEN");

  var row = {
    day: day,
    open_time: openTime.slice(0, 5),
    close_time: closeTime.slice(0, 5),
    updated_at: new Date().toISOString(),
  };
  var updated = updateRowByField_(TABS.WORKING_DAYS, "day", day, row);
  if (!updated) {
    appendRow_(TABS.WORKING_DAYS, row);
  }
  logActivity_("עדכון יום פעילות", "", admin.email, day + " " + row.open_time + "-" + row.close_time);
  return row;
}

function adminDeleteDay_(admin, day) {
  deleteRowByField_(TABS.WORKING_DAYS, "day", String(day || ""));
  logActivity_("מחיקת יום פעילות", "", admin.email, String(day || ""));
  return { deleted: true };
}

function adminGetAppointments_(day) {
  var targetDay = day || todayInIsrael_();
  var customers = indexBy_(readTable_(TABS.CUSTOMERS), "id");
  var services = indexBy_(readTable_(TABS.SERVICES), "id");

  return readTable_(TABS.APPOINTMENTS)
    .filter(function (a) {
      return formatDateIsrael_(new Date(a.starts_at)) === targetDay;
    })
    .sort(byFieldAsc_("starts_at"))
    .map(function (a) {
      var cust = customers[a.customer_id] || null;
      var svc = services[a.service_id] || null;
      var prods = [];
      try {
        prods = JSON.parse(a.products_json || "[]");
      } catch (e) {}
      return {
        id: a.id,
        code: a.code,
        customer_id: a.customer_id,
        service_id: a.service_id,
        starts_at: a.starts_at,
        ends_at: a.ends_at,
        duration_min: Number(a.duration_min),
        price: Number(a.price),
        products: prods,
        products_total: Number(a.products_total || 0),
        status: a.status,
        language: a.language,
        notes: a.notes,
        stamped: toBool_(a.stamped),
        calendar_event_id: a.calendar_event_id,
        customer: cust,
        service: svc,
      };
    });
}

function adminSetStatus_(admin, appointmentId, newStatus) {
  var normalizedStatus = STATUS_FROM_HE[newStatus] || newStatus;
  if (VALID_STATUSES.indexOf(normalizedStatus) === -1) throw new Error("INVALID_STATUS");

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var appt = findOne_(readTable_(TABS.APPOINTMENTS), function (a) {
      return String(a.id) === String(appointmentId);
    });
    if (!appt) throw new Error("NOT_FOUND");
    if (toBool_(appt.stamped) && normalizedStatus !== "COMPLETED") {
      throw new Error("ALREADY_COMPLETED");
    }

    var patch = { status: normalizedStatus, updated_at: new Date().toISOString() };
    var customer = findOne_(readTable_(TABS.CUSTOMERS), function (c) {
      return String(c.id) === String(appt.customer_id);
    });
    var service = findOne_(readTable_(TABS.SERVICES), function (s) {
      return String(s.id) === String(appt.service_id);
    });

    // עדכון האירוע ביומן גוגל
    syncCalendarStatus_(appt, normalizedStatus, customer, service);

    if (normalizedStatus === "COMPLETED" && !toBool_(appt.stamped)) {
      patch.stamped = true;
      updateRowByField_(TABS.APPOINTMENTS, "id", appt.id, patch);

      if (customer) {
        var nextVisits = Number(customer.completed_visits || 0) + 1;
        updateRowByField_(TABS.CUSTOMERS, "id", customer.id, {
          completed_visits: nextVisits,
          last_visit: new Date().toISOString(),
        });
        logActivity_("השלמת תספורת", appt.id, admin.email, customer.full_name + " · ביקור #" + nextVisits);
        var stamps = nextVisits - Number(customer.rewards_redeemed || 0) * BUSINESS_RULES.vip_threshold;
        if (stamps === BUSINESS_RULES.vip_threshold) {
          logActivity_("פתיחת הטבת VIP", appt.id, "מערכת", customer.full_name);
        }
        notifyMakeStatus_(appt, normalizedStatus, customer, service, {
          completed_visits: nextVisits,
          stamps: Math.min(stamps, BUSINESS_RULES.vip_threshold),
          reward_available: stamps >= BUSINESS_RULES.vip_threshold,
        });
        return {
          completed_visits: nextVisits,
          reward_available: stamps >= BUSINESS_RULES.vip_threshold,
        };
      }
    }

    updateRowByField_(TABS.APPOINTMENTS, "id", appt.id, patch);
    logActivity_("עדכון סטטוס: " + (STATUS_TO_HE[normalizedStatus] || normalizedStatus), appt.id, admin.email, "");
    notifyMakeStatus_(appt, normalizedStatus, customer, service, null);
    return { status: normalizedStatus };
  } finally {
    lock.releaseLock();
  }
}

function adminRedeemReward_(admin, customerId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var customer = findOne_(readTable_(TABS.CUSTOMERS), function (c) {
      return String(c.id) === String(customerId);
    });
    if (!customer) throw new Error("NOT_FOUND");
    var th = BUSINESS_RULES.vip_threshold;
    var completed = Number(customer.completed_visits || 0);
    var redeemed = Number(customer.rewards_redeemed || 0);
    if (completed - redeemed * th < th) throw new Error("NO_REWARD");

    updateRowByField_(TABS.CUSTOMERS, "id", customer.id, { rewards_redeemed: redeemed + 1 });
    logActivity_("מימוש הטבת VIP", "", admin.email, customer.full_name);
    return { rewards_redeemed: redeemed + 1 };
  } finally {
    lock.releaseLock();
  }
}

function adminGetBlocks_() {
  var nowIso = new Date().toISOString();
  return readTable_(TABS.BLOCKED_TIMES)
    .filter(function (b) {
      return String(b.ends_at) >= nowIso;
    })
    .sort(byFieldAsc_("starts_at"));
}

function adminBlockTime_(admin, payload) {
  var day = String(payload.day || payload._day || "");
  var from = String(payload.from || payload._from || "");
  var to = String(payload.to || payload._to || "");
  var reason = String(payload.reason || payload._reason || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("INVALID_DAY");

  var startsAt = israelLocalToDate_(day, from);
  var endsAt = israelLocalToDate_(day, to);
  if (endsAt.getTime() <= startsAt.getTime()) throw new Error("INVALID_RANGE");

  var blockRow = {
    id: Utilities.getUuid(),
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    reason: reason,
    created_at: new Date().toISOString(),
  };
  appendRow_(TABS.BLOCKED_TIMES, blockRow);

  try {
    var cal = getSalonCalendar_();
    cal.createEvent("⛔ חסימת שעות: " + (reason || "המספרה סגורה"), startsAt, endsAt, {
      description: "נחסם דרך מערכת הניהול של מספרת עמאר",
    });
  } catch (e) {}

  logActivity_("חסימת שעות", "", admin.email, day + " " + from + "-" + to + (reason ? " (" + reason + ")" : ""));
  return blockRow;
}

function adminDeleteBlock_(admin, id) {
  deleteRowByField_(TABS.BLOCKED_TIMES, "id", String(id || ""));
  logActivity_("ביטול חסימת שעות", "", admin.email, String(id || ""));
  return { deleted: true };
}

function adminSaveService_(admin, payload) {
  var id = payload.id ? String(payload.id) : null;
  if (id) {
    var patch = {};
    if (payload.price !== undefined) patch.price = Number(payload.price);
    if (payload.active !== undefined) patch.active = Boolean(payload.active);
    if (payload.name_ar !== undefined) patch.name_ar = String(payload.name_ar);
    if (payload.name_he !== undefined) patch.name_he = String(payload.name_he);
    if (payload.duration_min !== undefined) patch.duration_min = Number(payload.duration_min);
    updateRowByField_(TABS.SERVICES, "id", id, patch);
    logActivity_("עדכון שירות", "", admin.email, id);
    return { updated: true };
  }

  var category = CATEGORY_FROM_HE[payload.category] || String(payload.category || "haircut_adult");
  if (VALID_CATEGORIES.indexOf(category) === -1) throw new Error("INVALID_CATEGORY");
  var dur = Number(payload.duration_min || 20);
  if (dur <= 0 || dur % 20 !== 0) throw new Error("INVALID_DURATION");

  var row = {
    id: Utilities.getUuid(),
    category: category,
    name_ar: String(payload.name_ar || ""),
    name_he: String(payload.name_he || ""),
    price: Number(payload.price || 0),
    duration_min: dur,
    active: true,
    sort: Number(payload.sort || 99),
    image_key: payload.image_key ? String(payload.image_key) : "",
  };
  appendRow_(TABS.SERVICES, row);
  logActivity_("הוספת שירות", "", admin.email, row.name_he || row.name_ar);
  return row;
}

function adminSaveProduct_(admin, payload) {
  var id = payload.id ? String(payload.id) : null;
  if (id) {
    var patch = {};
    if (payload.price !== undefined) patch.price = Number(payload.price);
    if (payload.active !== undefined) patch.active = Boolean(payload.active);
    if (payload.name_ar !== undefined) patch.name_ar = String(payload.name_ar);
    if (payload.name_he !== undefined) patch.name_he = String(payload.name_he);
    updateRowByField_(TABS.PRODUCTS, "id", id, patch);
    logActivity_("עדכון מוצר", "", admin.email, id);
    return { updated: true };
  }

  var row = {
    id: Utilities.getUuid(),
    name_ar: String(payload.name_ar || ""),
    name_he: String(payload.name_he || ""),
    price: Number(payload.price || 0),
    active: true,
    sort: Number(payload.sort || 99),
    image_key: payload.image_key ? String(payload.image_key) : "",
  };
  appendRow_(TABS.PRODUCTS, row);
  logActivity_("הוספת מוצר", "", admin.email, row.name_he || row.name_ar);
  return row;
}

/* ==========================================================================
   6. חיבור ליומן גוגל (Google Calendar) — כתיבה, עדכון וביטול פגישות
   ========================================================================== */

function getSalonCalendar_() {
  var settings = getSettingsMap_();
  var calId = settings.calendar_id || "primary";
  if (calId && calId !== "primary") {
    var customCal = CalendarApp.getCalendarById(calId);
    if (customCal) return customCal;
  }
  return CalendarApp.getDefaultCalendar();
}

function createCalendarEvent_(appt, customer, service, selectedProducts) {
  try {
    var cal = getSalonCalendar_();
    var svcName = service ? service.name_he : "תספורת";
    var title = "✂️ " + customer.full_name + " — " + svcName + " (#" + appt.code + ")";
    var prodLines = (selectedProducts || []).map(function (p) {
      return "- " + (p.name_he || p.name_ar) + " (" + p.price + " ₪)";
    });
    var description = [
      "קוד תור: " + appt.code,
      "שם לקוח: " + customer.full_name + " (חבר VIP #" + customer.member_no + ")",
      "טלפון: " + customer.phone,
      "שירות: " + svcName + " (" + appt.duration_min + " דק׳ · " + appt.price + " ₪)",
      prodLines.length ? "מוצרים שצורפו לתור:\n" + prodLines.join("\n") : "",
      appt.notes ? "הערות הלקוח: " + appt.notes : "",
    ]
      .filter(Boolean)
      .join("\n");

    var event = cal.createEvent(title, new Date(appt.starts_at), new Date(appt.ends_at), {
      description: description,
      location: BUSINESS_RULES.location,
    });
    return event.getId();
  } catch (err) {
    logActivity_("שגיאת יומן גוגל", appt.id, "מערכת", String(err));
    return "";
  }
}

function syncCalendarStatus_(appt, status, customer, service) {
  var eventId = String(appt.calendar_event_id || "");
  if (!eventId) return;
  try {
    var cal = getSalonCalendar_();
    var event = cal.getEventById(eventId);
    if (!event) return;

    if (status === "CANCELLED" || status === "NO_SHOW") {
      event.deleteEvent();
      return;
    }

    var prefix =
      status === "COMPLETED"
        ? "✅ "
        : status === "ARRIVED"
          ? "💈 "
          : status === "CONFIRMED"
            ? "✔️ "
            : "✂️ ";
    var svcName = service ? service.name_he : "תספורת";
    var custName = customer ? customer.full_name : "";
    var statusHe = STATUS_TO_HE[status] || status;
    event.setTitle(prefix + custName + " — " + svcName + " (#" + appt.code + ") [" + statusHe + "]");
  } catch (err) {
    logActivity_("שגיאת סנכרון יומן", appt.id, "מערכת", String(err));
  }
}

function syncCalendarReschedule_(appt, newStart, newEnd, customer, service, newNotes) {
  try {
    var cal = getSalonCalendar_();
    var eventId = String(appt.calendar_event_id || "");
    var svcName = service ? service.name_he : appt.service_name_he || "תספורת";
    var custName = customer ? customer.full_name : appt.customer_name || "";
    var title = "🔄 " + custName + " — " + svcName + " (#" + appt.code + ") [הוזז]";
    if (eventId) {
      var ev = cal.getEventById(eventId);
      if (ev) {
        ev.setTime(newStart, newEnd);
        ev.setTitle(title);
        if (newNotes !== undefined) {
          ev.setDescription((ev.getDescription() || "") + "\nשינוי מועד הלקוח — הערה: " + newNotes);
        }
        return eventId;
      }
    }
    var prods = [];
    try {
      prods = JSON.parse(appt.products_json || "[]");
    } catch (e) {}
    return createCalendarEvent_(
      Object.assign({}, appt, { starts_at: newStart.toISOString(), ends_at: newEnd.toISOString() }),
      customer || { full_name: custName, phone: appt.customer_phone || "", member_no: 0 },
      service || { name_he: svcName },
      prods
    );
  } catch (err) {
    logActivity_("שגיאת עדכון יומן גוגל", appt.id, "מערכת", String(err));
    return String(appt.calendar_event_id || "");
  }
}

/* ==========================================================================
   7. עזרי גיליון, תרגום עמודות/סטטוסים ואבטחה
   ========================================================================== */

function getSpreadsheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getColumnMap_(tabName) {
  var cols = COLUMNS[tabName] || [];
  var labelToKey = {};
  var keyToLabel = {};
  for (var i = 0; i < cols.length; i++) {
    labelToKey[cols[i].label] = cols[i].key;
    keyToLabel[cols[i].key] = cols[i].label;
  }
  return { labelToKey: labelToKey, keyToLabel: keyToLabel, cols: cols };
}

function serializeCell_(tabName, key, val) {
  if (val === undefined || val === null) return "";
  if (
    key === "active" ||
    key === "stamped" ||
    key === "locked" ||
    key === "reminded_24h" ||
    key === "reminded_2h"
  ) {
    return toBool_(val) ? "כן" : "לא";
  }
  if (tabName === TABS.APPOINTMENTS && key === "status") {
    return STATUS_TO_HE[val] || String(val);
  }
  if (tabName === TABS.SERVICES && key === "category") {
    return CATEGORY_TO_HE[val] || String(val);
  }
  if (key === "language") {
    return LANGUAGE_TO_HE[val] || String(val);
  }
  return val;
}

function deserializeCell_(tabName, key, val) {
  if (
    key === "active" ||
    key === "stamped" ||
    key === "locked" ||
    key === "reminded_24h" ||
    key === "reminded_2h"
  ) {
    return toBool_(val);
  }
  if (tabName === TABS.APPOINTMENTS && key === "status") {
    return STATUS_FROM_HE[String(val)] || String(val);
  }
  if (tabName === TABS.SERVICES && key === "category") {
    return CATEGORY_FROM_HE[String(val)] || String(val);
  }
  if (key === "language") {
    return LANGUAGE_FROM_HE[String(val)] || String(val);
  }
  return val;
}

function readTable_(tabName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var colMap = getColumnMap_(tabName);
  var rows = [];

  for (var r = 1; r < values.length; r++) {
    var obj = {};
    var empty = true;
    for (var c = 0; c < headers.length; c++) {
      var headerLabel = String(headers[c]);
      var key = colMap.labelToKey[headerLabel] || headerLabel;
      var rawVal = values[r][c];
      if (rawVal !== "" && rawVal !== null && rawVal !== undefined) empty = false;
      obj[key] = deserializeCell_(tabName, key, rawVal);
    }
    if (!empty) rows.push(obj);
  }
  return rows;
}

function appendRow_(tabName, rowObj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(tabName);
  var cols = COLUMNS[tabName];
  var row = cols.map(function (col) {
    return serializeCell_(tabName, col.key, rowObj[col.key]);
  });
  sheet.appendRow(row);
}

function updateRowByField_(tabName, matchKey, matchVal, patchObj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() <= 1) return false;
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var colMap = getColumnMap_(tabName);
  var matchLabel = colMap.keyToLabel[matchKey] || matchKey;
  var matchIdx = headers.indexOf(matchLabel);
  if (matchIdx === -1) return false;

  for (var r = 1; r < values.length; r++) {
    if (String(values[r][matchIdx]) === String(matchVal)) {
      Object.keys(patchObj).forEach(function (k) {
        var targetLabel = colMap.keyToLabel[k] || k;
        var colIdx = headers.indexOf(targetLabel);
        if (colIdx !== -1) {
          sheet.getRange(r + 1, colIdx + 1).setValue(serializeCell_(tabName, k, patchObj[k]));
        }
      });
      return true;
    }
  }
  return false;
}

function deleteRowByField_(tabName, matchKey, matchVal) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() <= 1) return false;
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var colMap = getColumnMap_(tabName);
  var matchLabel = colMap.keyToLabel[matchKey] || matchKey;
  var matchIdx = headers.indexOf(matchLabel);
  if (matchIdx === -1) return false;

  for (var r = values.length - 1; r >= 1; r--) {
    if (String(values[r][matchIdx]) === String(matchVal)) {
      sheet.deleteRow(r + 1);
      return true;
    }
  }
  return false;
}

function upsertCustomer_(fullName, cleanedPhone, language, extra) {
  var customers = readTable_(TABS.CUSTOMERS);
  var existing = findOne_(customers, function (c) {
    return cleanPhone_(String(c.phone)) === cleanedPhone;
  });
  var ex = extra || {};
  if (existing) {
    var patch = {
      full_name: fullName,
      language: language,
    };
    if (ex.device_id) patch.device_id = ex.device_id;
    if (ex.onesignal_id) patch.onesignal_id = ex.onesignal_id;
    if (ex.device_platform) patch.device_platform = ex.device_platform;
    updateRowByField_(TABS.CUSTOMERS, "id", existing.id, patch);
    existing.full_name = fullName;
    existing.language = language;
    if (ex.device_id) existing.device_id = ex.device_id;
    if (ex.onesignal_id) existing.onesignal_id = ex.onesignal_id;
    return existing;
  }

  var maxMember = 0;
  customers.forEach(function (c) {
    var m = Number(c.member_no || 0);
    if (m > maxMember) maxMember = m;
  });

  var newCust = {
    id: Utilities.getUuid(),
    member_no: maxMember + 1,
    full_name: fullName,
    phone: cleanedPhone,
    language: language,
    completed_visits: 0,
    rewards_redeemed: 0,
    created_at: new Date().toISOString(),
    last_visit: "",
    device_id: ex.device_id || "",
    onesignal_id: ex.onesignal_id || "",
    device_platform: ex.device_platform || "",
  };
  appendRow_(TABS.CUSTOMERS, newCust);
  return newCust;
}

function getSettingsMap_() {
  var rows = readTable_(TABS.SETTINGS);
  var map = {};
  Object.keys(BUSINESS_RULES).forEach(function (k) {
    map[k] = BUSINESS_RULES[k];
  });
  rows.forEach(function (r) {
    if (r.key === "calendar_id" && r.value) {
      map.calendar_id = String(r.value);
    }
  });
  return map;
}

function logActivity_(eventType, appointmentId, performedBy, description) {
  try {
    appendRow_(TABS.ACTIVITY_LOG, {
      id: Utilities.getUuid(),
      event_type: eventType,
      appointment_id: appointmentId || "",
      performed_by: performedBy || "מערכת",
      description: description || "",
      created_at: formatDateTimeIsrael_(new Date()),
    });
  } catch (e) {}
}

function hashPassword_(password, salt) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ":" + password,
    Utilities.Charset.UTF_8
  );
  return bytes
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? "0" + v : v;
    })
    .join("");
}

function cleanPhone_(raw) {
  return String(raw || "")
    .replace(/[^0-9+]/g, "")
    .replace(/^\+972/, "0");
}

function todayInIsrael_() {
  return Utilities.formatDate(new Date(), BUSINESS_RULES.timezone, "yyyy-MM-dd");
}

function formatDateIsrael_(dt) {
  return Utilities.formatDate(dt, BUSINESS_RULES.timezone, "yyyy-MM-dd");
}

function formatTimeIsrael_(dt) {
  return Utilities.formatDate(dt, BUSINESS_RULES.timezone, "HH:mm");
}

function formatDateTimeIsrael_(dt) {
  return Utilities.formatDate(dt, BUSINESS_RULES.timezone, "yyyy-MM-dd HH:mm:ss");
}

function addDays_(day, offset) {
  var parts = day.split("-").map(Number);
  var dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + offset));
  return dt.toISOString().slice(0, 10);
}

function israelLocalToDate_(day, timeStr) {
  var dParts = String(day).split("-").map(Number);
  var tParts = String(timeStr).split(":").map(Number);
  var utcGuess = new Date(
    Date.UTC(dParts[0], dParts[1] - 1, dParts[2], tParts[0] || 0, tParts[1] || 0, 0)
  );
  var formatted = Utilities.formatDate(utcGuess, BUSINESS_RULES.timezone, "yyyy-MM-dd HH:mm");
  var fParts = formatted.split(" ");
  var fd = fParts[0].split("-").map(Number);
  var ft = fParts[1].split(":").map(Number);
  var shownMs = Date.UTC(fd[0], fd[1] - 1, fd[2], ft[0], ft[1], 0);
  var diff = shownMs - utcGuess.getTime();
  return new Date(utcGuess.getTime() - diff);
}

function hasRangeOverlap_(rows, startMs, endMs) {
  for (var i = 0; i < rows.length; i++) {
    var bStart = new Date(rows[i].starts_at).getTime();
    var bEnd = new Date(rows[i].ends_at).getTime();
    if (bStart < endMs && startMs < bEnd) {
      return true;
    }
  }
  return false;
}

function findOne_(arr, predicate) {
  for (var i = 0; i < arr.length; i++) {
    if (predicate(arr[i])) return arr[i];
  }
  return null;
}

function indexBy_(arr, key) {
  var map = {};
  for (var i = 0; i < arr.length; i++) {
    map[String(arr[i][key])] = arr[i];
  }
  return map;
}

function byFieldAsc_(field) {
  return function (a, b) {
    return String(a[field]).localeCompare(String(b[field]));
  };
}

function byNumberAsc_(field) {
  return function (a, b) {
    return Number(a[field]) - Number(b[field]);
  };
}

function toBool_(v) {
  return v === true || String(v).toLowerCase() === "true" || String(v).trim() === "כן";
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ==========================================================================
   8. חיבור Make.com Webhook, התראות לעמאר (+972525887877) ותזכורות (24ש + 2ש)
   ========================================================================== */

/**
 * מתקין טריגר אוטומטי להרצת processScheduledReminders כל 15 דקות (ללא כפילויות).
 * יש להריץ פונקציה זו פעם אחת מתוך עורך Apps Script.
 */
function installReminderTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (tr) {
    if (tr.getHandlerFunction() === "processScheduledReminders") {
      ScriptApp.deleteTrigger(tr);
    }
  });
  ScriptApp.newTrigger("processScheduledReminders").timeBased().everyMinutes(15).create();
  logActivity_("התקנת טריגר תזכורות", "", "מערכת", "הוגדר טריגר בדיקת תזכורות אוטומטי כל 15 דקות");
  return { ok: true, intervalMinutes: 15 };
}

/**
 * פונקציית בדיקה מהירה לוודא שחיבור ה-Webhook של Make.com תקין.
 */
function testMakeWebhook() {
  var url = getMakeWebhookUrl_();
  if (!url) {
    throw new Error("MAKE_WEBHOOK_URL_NOT_CONFIGURED");
  }
  var res = sendMakeWebhook_("webhook_test", {
    barber_whatsapp: BUSINESS_RULES.whatsapp,
    message_he: "בדיקת חיבור מערכת התורים של מספרת עמאר אלג'והר מול Make.com עברה בהצלחה.",
    message_ar: "اختبار ربط نظام الحجوزات لصالون عمار الجوهر مع Make.com تم بنجاح.",
  });
  Logger.log("Make Webhook Test Result: " + JSON.stringify(res));
  return res;
}

/**
 * רץ כל 15 דקות (דרך הטריגר): סורק את "יומן תורים", מאתר תורים פעילים (ממתין/אושר)
 * בטווח 24 שעות לפני התור ובטווח שעתיים לפני התור, שולח ל-Make ומסמן דגלים למניעת כפילויות.
 */
function processScheduledReminders() {
  var webhookUrl = getMakeWebhookUrl_();
  if (!webhookUrl) {
    return { skipped: true, reason: "MAKE_WEBHOOK_URL_NOT_CONFIGURED" };
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return { skipped: true, reason: "LOCK_BUSY" };
  }

  try {
    var appts = readTable_(TABS.APPOINTMENTS);
    var customers = indexBy_(readTable_(TABS.CUSTOMERS), "id");
    var services = indexBy_(readTable_(TABS.SERVICES), "id");
    var nowMs = Date.now();
    var sent24 = 0;
    var sent2 = 0;

    appts.forEach(function (a) {
      if (a.status !== "PENDING" && a.status !== "CONFIRMED") return;
      var startMs = new Date(a.starts_at).getTime();
      if (!startMs || startMs <= nowMs) return;

      var hoursUntil = (startMs - nowMs) / 3600000;
      var customer = customers[a.customer_id] || {
        full_name: a.customer_name,
        phone: a.customer_phone,
        member_no: "",
        language: a.language || "ar",
        completed_visits: 0,
        rewards_redeemed: 0,
      };
      var service = services[a.service_id] || {
        name_he: a.service_name_he || "תספורת",
        name_ar: a.service_name_he || "حلاقة",
      };

      // חלון תזכורת 24 שעות לפני התור (22–25 שעות לפני)
      if (!toBool_(a.reminded_24h) && hoursUntil <= 25 && hoursUntil >= 22) {
        var res24 = sendMakeWebhook_(
          "reminder_24h",
          buildWebhookPayload_(a, customer, service, [], "reminder_24h", null)
        );
        if (res24.sent) {
          var patch24 = { reminded_24h: true, updated_at: new Date().toISOString() };
          if (res24.messageId) patch24.webhook_message_id = res24.messageId;
          updateRowByField_(TABS.APPOINTMENTS, "id", a.id, patch24);
          logActivity_("שליחת תזכורת 24 שעות", a.id, "Make.com", customer.full_name + " · #" + a.code);
          sent24++;
        }
      }

      // חלון תזכורת שעתיים לפני התור (1.5–2.5 שעות לפני)
      if (!toBool_(a.reminded_2h) && hoursUntil <= 2.5 && hoursUntil >= 1.4) {
        var res2 = sendMakeWebhook_(
          "reminder_2h",
          buildWebhookPayload_(a, customer, service, [], "reminder_2h", null)
        );
        if (res2.sent) {
          var patch2 = { reminded_2h: true, updated_at: new Date().toISOString() };
          if (res2.messageId) patch2.webhook_message_id = res2.messageId;
          updateRowByField_(TABS.APPOINTMENTS, "id", a.id, patch2);
          logActivity_("שליחת תזכורת שעתיים", a.id, "Make.com", customer.full_name + " · #" + a.code);
          sent2++;
        }
      }
    });

    return { ok: true, sent24h: sent24, sent2h: sent2 };
  } finally {
    lock.releaseLock();
  }
}

function getMakeWebhookUrl_() {
  var propUrl = PropertiesService.getScriptProperties().getProperty("MAKE_WEBHOOK_URL");
  if (propUrl && String(propUrl).trim()) {
    return String(propUrl).trim();
  }
  var rows = readTable_(TABS.SETTINGS);
  var whRow = findOne_(rows, function (r) {
    return String(r.key) === "make_webhook_url";
  });
  return whRow && whRow.value ? String(whRow.value).trim() : "";
}

function notifyMakeBooking_(appt, customer, service, selectedProducts) {
  try {
    var payload = buildWebhookPayload_(appt, customer, service, selectedProducts, "appointment_created", null);
    var res = sendMakeWebhook_("appointment_created", payload);
    sendOneSignalPush_("תור חדש אצל עמאר ✂️", payload.message_barber, { role: "admin" });
    return res.messageId || "";
  } catch (err) {
    logActivity_("שגיאת Webhook (תור חדש)", appt.id, "מערכת", String(err));
    return "";
  }
}

function notifyMakeReschedule_(appt, customer, service, oldDay, oldTime, newDay, newTime) {
  try {
    var payload = buildWebhookPayload_(appt, customer, service, [], "appointment_rescheduled", null);
    var custName = (customer && customer.full_name) || appt.customer_name || "";
    var custPhone = cleanPhone_((customer && customer.phone) || appt.customer_phone || "");
    var svcHe = (service && service.name_he) || appt.service_name_he || "תספורת";
    var svcAr = (service && service.name_ar) || svcHe;

    payload.old_day = oldDay;
    payload.old_time = oldTime;
    payload.message_barber =
      "🔄 שינוי מועד תור! לקוח: " +
      custName +
      " (" +
      custPhone +
      ") הזיז את התור מ-" +
      oldDay +
      " " +
      oldTime +
      " ← ל-" +
      newDay +
      " " +
      newTime +
      " · " +
      svcHe +
      " (#" +
      appt.code +
      ")";
    payload.message_he =
      "🔄 התור שלך במספרת עמאר עודכן בהצלחה ל-" +
      newDay +
      " בשעה " +
      newTime +
      " (במקום " +
      oldDay +
      " " +
      oldTime +
      ") · קוד #" +
      appt.code;
    payload.message_ar =
      "🔄 تم تعديل موعدك في صالون عمار بنجاح إلى " +
      newDay +
      " الساعة " +
      newTime +
      " (بدلاً من " +
      oldDay +
      " " +
      oldTime +
      ") · رقم الدور #" +
      appt.code;
    payload.message_customer =
      (customer && customer.language) === "he" ? payload.message_he : payload.message_ar;

    var res = sendMakeWebhook_("appointment_rescheduled", payload);
    if (res.messageId) {
      updateRowByField_(TABS.APPOINTMENTS, "id", appt.id, { webhook_message_id: res.messageId });
    }
    sendOneSignalPush_("שינוי מועד תור 🔄", payload.message_barber, { role: "admin" });
    if (custPhone) {
      sendOneSignalPush_("עודכן מועד התור שלך ✅", payload.message_customer, { externalId: custPhone });
    }
  } catch (err) {
    logActivity_("שגיאת Webhook (שינוי מועד)", appt.id, "מערכת", String(err));
  }
}

function sendOneSignalPush_(title, body, target) {
  try {
    var props = PropertiesService.getScriptProperties();
    var appId = props.getProperty("ONESIGNAL_APP_ID");
    var restKey = props.getProperty("ONESIGNAL_REST_API_KEY");
    if (!appId || !restKey) return;

    var payload = {
      app_id: appId,
      headings: { en: title, he: title, ar: title },
      contents: { en: body, he: body, ar: body },
      ios_sound: "default",
      android_sound: "default",
    };

    if (target && target.externalId) {
      payload.include_aliases = { external_id: [String(target.externalId)] };
      payload.target_channel = "push";
    } else if (target && target.role === "admin") {
      payload.filters = [{ field: "tag", key: "role", relation: "=", value: "admin" }];
    } else {
      payload.included_segments = ["Subscribed Users"];
    }

    UrlFetchApp.fetch("https://api.onesignal.com/notifications", {
      method: "post",
      contentType: "application/json; charset=utf-8",
      headers: { Authorization: "Key " + restKey },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    });
  } catch (e) {}
}

function notifyMakeStatus_(appt, status, customer, service, vipInfo) {
  try {
    var eventType =
      status === "CANCELLED" || status === "NO_SHOW"
        ? "appointment_cancelled"
        : vipInfo && vipInfo.reward_available
          ? "vip_reward_unlocked"
          : "appointment_status_changed";
    var payload = buildWebhookPayload_(appt, customer, service, [], eventType, vipInfo);
    payload.appointment.status = status;
    payload.appointment.status_he = STATUS_TO_HE[status] || status;
    var res = sendMakeWebhook_(eventType, payload);
    if (res.messageId) {
      updateRowByField_(TABS.APPOINTMENTS, "id", appt.id, { webhook_message_id: res.messageId });
    }
  } catch (err) {
    logActivity_("שגיאת Webhook (שינוי סטטוס)", appt.id, "מערכת", String(err));
  }
}

function buildWebhookPayload_(appt, customer, service, selectedProducts, eventType, vipInfo) {
  var startDt = new Date(appt.starts_at);
  var dayStr = formatDateIsrael_(startDt);
  var timeStr = formatTimeIsrael_(startDt);
  var svcHe = (service && service.name_he) || appt.service_name_he || "תספורת";
  var svcAr = (service && service.name_ar) || svcHe;
  var custName = (customer && customer.full_name) || appt.customer_name || "";
  var custPhone = cleanPhone_((customer && customer.phone) || appt.customer_phone || "");
  var lang = (customer && customer.language) || appt.language || "ar";
  var totalPrice = Number(appt.price || 0) + Number(appt.products_total || 0);

  var msgs = buildBilingualMessages_(
    eventType,
    custName,
    custPhone,
    appt.code,
    dayStr,
    timeStr,
    svcHe,
    svcAr,
    totalPrice,
    customer ? Number(customer.member_no || 0) : 0,
    vipInfo
  );

  return {
    event: eventType,
    barber_whatsapp: BUSINESS_RULES.whatsapp,
    barber_phone_e164: BUSINESS_RULES.whatsapp,
    location: BUSINESS_RULES.location,
    timezone: BUSINESS_RULES.timezone,
    customer: {
      id: (customer && customer.id) || appt.customer_id || "",
      name: custName,
      phone: custPhone,
      phone_e164: toE164Israel_(custPhone),
      member_no: customer ? Number(customer.member_no || 0) : 0,
      language: lang,
      completed_visits: customer ? Number(customer.completed_visits || 0) : 0,
      rewards_redeemed: customer ? Number(customer.rewards_redeemed || 0) : 0,
    },
    appointment: {
      id: appt.id,
      code: appt.code,
      day: dayStr,
      time: timeStr,
      starts_at: appt.starts_at,
      ends_at: appt.ends_at,
      duration_min: Number(appt.duration_min || BUSINESS_RULES.default_duration_min),
      service_name_he: svcHe,
      service_name_ar: svcAr,
      service_price: Number(appt.price || 0),
      products: selectedProducts || [],
      products_total: Number(appt.products_total || 0),
      total_price: totalPrice,
      status: appt.status,
      status_he: STATUS_TO_HE[appt.status] || appt.status,
      notes: appt.notes || "",
      calendar_event_id: appt.calendar_event_id || "",
    },
    vip: vipInfo || null,
    message_he: msgs.customer_he,
    message_ar: msgs.customer_ar,
    message_customer: lang === "he" ? msgs.customer_he : msgs.customer_ar,
    message_barber: msgs.barber_he,
  };
}

function buildBilingualMessages_(
  eventType,
  name,
  phone,
  code,
  day,
  time,
  svcHe,
  svcAr,
  totalPrice,
  memberNo,
  vipInfo
) {
  if (eventType === "reminder_24h") {
    return {
      customer_he:
        "היי " + name + " ✂️ תזכורת ממספרת עמאר אלג'והר: יש לך תור מחר (" + day + ") בשעה " + time + " לשירות " + svcHe + " (קוד #" + code + "). מחכים לך בטייבה!",
      customer_ar:
        "مرحباً " + name + " ✂️ تذكير من صالون عمار الجوهر: موعدك غداً (" + day + ") الساعة " + time + " لخدمة " + svcAr + " (رقم الدور #" + code + "). أهلاً وسهلاً بك!",
      barber_he: "תזכורת 24ש נשלחה ללקוח " + name + " (" + phone + ") לתור מחר ב-" + time,
    };
  }
  if (eventType === "reminder_2h") {
    return {
      customer_he:
        "היי " + name + " 💈 עוד שעתיים התור שלך אצל עמאר אלג'והר! היום (" + day + ") בשעה " + time + " — " + svcHe + " (קוד #" + code + ").",
      customer_ar:
        "مرحباً " + name + " 💈 بعد ساعتين موعدك في صالون عمار الجوهر! اليوم (" + day + ") الساعة " + time + " — " + svcAr + " (رقم الدور #" + code + ").",
      barber_he: "תזכורת שעתיים נשלחה ללקוח " + name + " (" + phone + ") לתור היום ב-" + time,
    };
  }
  if (eventType === "appointment_cancelled") {
    return {
      customer_he: "היי " + name + "، התור שלך בתאריך " + day + " בשעה " + time + " (#" + code + ") בוטל. נשמח לראותך בפעם אחרת!",
      customer_ar: "مرحباً " + name + "، تم إلغاء دورك بتاريخ " + day + " الساعة " + time + " (#" + code + "). نتشرف بزيارتك في موعد آخر!",
      barber_he: "❌ ביטול תור: " + name + " (" + phone + ") · " + day + " " + time + " · " + svcHe + " (#" + code + ")",
    };
  }
  if (eventType === "vip_reward_unlocked" && vipInfo) {
    return {
      customer_he:
        "🎉 מזל טוב " + name + "! השלמת 10 ביקורים במספרת עמאר אלג'והר ונפתחה לך הטבת VIP: תספורת חינם (חבר #" + memberNo + ")!",
      customer_ar:
        "🎉 مبروك " + name + "! أكملت 10 زيارات في صالون عمار الجوهر وانفتحت لك هدية VIP: حلاقة مجانية (عضوية #" + memberNo + ")!",
      barber_he: "🎉 הטבת VIP נפתחה ללקוח " + name + " (" + phone + ") — חבר #" + memberNo,
    };
  }
  return {
    customer_he:
      "היי " + name + " ✅ התור שלך במספרת עמאר אלג'והר נקבע! " + day + " בשעה " + time + " · " + svcHe + " (" + totalPrice + " ₪) · קוד #" + code + " · חבר VIP #" + memberNo,
    customer_ar:
      "مرحباً " + name + " ✅ تم تأكيد حجزك في صالون عمار الجوهر! " + day + " الساعة " + time + " · " + svcAr + " (" + totalPrice + " ₪) · رقم الدور #" + code + " · رقم العضوية #" + memberNo,
    barber_he:
      "✂️ תור חדש באתר! לקוח: " + name + " (" + phone + ") · " + day + " " + time + " · " + svcHe + " (" + totalPrice + " ₪) · קוד #" + code,
  };
}

function sendMakeWebhook_(eventType, payload) {
  var url = getMakeWebhookUrl_();
  if (!url) return { sent: false, reason: "NO_URL" };

  var body = Object.assign({ event: eventType, sent_at: new Date().toISOString() }, payload || {});
  var resp = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  var code = resp.getResponseCode();
  var text = resp.getContentText() || "";
  var msgId = "";
  try {
    var parsed = JSON.parse(text);
    msgId = parsed.message_id || parsed.messageId || parsed.id || "";
  } catch (e) {
    // Make default webhook response is often plain text "Accepted"
    if (text && text.length < 80) msgId = text.trim();
  }
  return { sent: code >= 200 && code < 300, statusCode: code, messageId: String(msgId || "") };
}

function toE164Israel_(phone) {
  var cleaned = cleanPhone_(phone);
  if (/^05\d{8}$/.test(cleaned)) {
    return "+972" + cleaned.slice(1);
  }
  return cleaned;
}


