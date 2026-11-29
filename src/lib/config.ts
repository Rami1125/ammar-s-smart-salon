// Locked Version 2.0 business rules (mirrored by CHECK constraints in business_settings).
export const BUSINESS = {
  whatsapp: "+972525887877",
  whatsappDigits: "972525887877",
  location: "Tayibe, Israel",
  timezone: "Asia/Jerusalem",
  defaultDurationMin: 20,
  vipThreshold: 10,
  fixedRestDay: "NONE",
  hoursMode: "CUSTOM",
} as const;

export function whatsappLink(text: string) {
  return `https://wa.me/${BUSINESS.whatsappDigits}?text=${encodeURIComponent(text)}`;
}

/** VIP progress: stamps on the current card and whether the reward is open. */
export function vipStatus(
  completedVisits: number,
  rewardsRedeemed: number,
  threshold: number = BUSINESS.vipThreshold,
) {
  const stamps = Math.max(0, completedVisits - rewardsRedeemed * threshold);
  return {
    stamps: Math.min(stamps, threshold),
    rewardAvailable: stamps >= threshold,
    remaining: Math.max(0, threshold - stamps),
  };
}

/** Converts Arabic/Persian digits, removes formatting, and normalizes +972/972/05 to 05XXXXXXXX. */
export function normalizeIsraeliPhone(raw: string): string {
  const ascii = String(raw || "")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  let cleaned = ascii.replace(/[^0-9+]/g, "");
  if (cleaned.startsWith("00972")) {
    cleaned = "0" + cleaned.slice(5);
  } else if (cleaned.startsWith("+972")) {
    cleaned = "0" + cleaned.slice(4);
  } else if (cleaned.startsWith("972") && cleaned.length >= 11) {
    cleaned = "0" + cleaned.slice(3);
  } else if (/^5\d{8}$/.test(cleaned)) {
    cleaned = "0" + cleaned;
  }
  return cleaned;
}

export function isValidIsraeliMobile(raw: string): boolean {
  return /^05\d{8}$/.test(normalizeIsraeliPhone(raw));
}
