import { describe, expect, it } from "vitest";
import {
  BUSINESS,
  isValidIsraeliMobile,
  normalizeIsraeliPhone,
  vipStatus,
  whatsappLink,
} from "@/lib/config";

describe("Version 2.0 rules", () => {
  it("VIP threshold is 10 completed visits", () => {
    expect(BUSINESS.vipThreshold).toBe(10);
    expect(vipStatus(9, 0).rewardAvailable).toBe(false);
    expect(vipStatus(10, 0).rewardAvailable).toBe(true);
    expect(vipStatus(10, 1)).toEqual({ stamps: 0, rewardAvailable: false, remaining: 10 });
  });
  it("default appointment is 20 minutes and no fixed rest day", () => {
    expect(BUSINESS.defaultDurationMin).toBe(20);
    expect(BUSINESS.fixedRestDay).toBe("NONE");
  });
  it("WhatsApp goes to the official number", () => {
    expect(whatsappLink("hi")).toBe("https://wa.me/972525887877?text=hi");
  });
  it("normalizes Israeli mobile formats including dashes, +972, 972, and Arabic numerals", () => {
    expect(normalizeIsraeliPhone("050-886-0896")).toBe("0508860896");
    expect(normalizeIsraeliPhone("+972 50 886 0896")).toBe("0508860896");
    expect(normalizeIsraeliPhone("972508860896")).toBe("0508860896");
    expect(normalizeIsraeliPhone("٠٥٠٨٨٦٠٨٩٦")).toBe("0508860896");
    expect(isValidIsraeliMobile("050-886-0896")).toBe(true);
    expect(isValidIsraeliMobile("12345")).toBe(false);
  });
});
