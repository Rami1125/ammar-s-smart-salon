import { describe, expect, it } from "vitest";
import { BUSINESS, vipStatus, whatsappLink } from "@/lib/config";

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
});
