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
export function vipStatus(completedVisits: number, rewardsRedeemed: number, threshold: number = BUSINESS.vipThreshold) {
  const stamps = Math.max(0, completedVisits - rewardsRedeemed * threshold);
  return {
    stamps: Math.min(stamps, threshold),
    rewardAvailable: stamps >= threshold,
    remaining: Math.max(0, threshold - stamps),
  };
}
