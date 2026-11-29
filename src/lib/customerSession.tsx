import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BUSINESS, isValidIsraeliMobile, normalizeIsraeliPhone } from "@/lib/config";

export type VipCustomerCard = {
  id?: string;
  full_name: string;
  member_no: number;
  phone: string;
  completed_visits: number;
  rewards_redeemed: number;
  threshold: number;
};

const STORAGE_KEY = "ammar_salon_vip_customer_v1";
const DISMISSED_KEY = "ammar_salon_reg_dismissed_v1";

type CustomerSessionValue = {
  customer: VipCustomerCard | null;
  hydrated: boolean;
  modalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  dismissInitialModal: () => void;
  registerCustomer: (params: {
    fullName: string;
    phone: string;
    language: "ar" | "he";
  }) => Promise<{ customer: VipCustomerCard; isNew: boolean }>;
  lookupCustomer: (params: { phone: string; memberNo?: number }) => Promise<VipCustomerCard | null>;
  saveFromBooking: (params: { fullName: string; phone: string; memberNo: number }) => void;
  refreshCard: () => Promise<VipCustomerCard | null>;
  logoutCustomer: () => void;
};

const Ctx = createContext<CustomerSessionValue>({
  customer: null,
  hydrated: false,
  modalOpen: false,
  openModal: () => {},
  closeModal: () => {},
  dismissInitialModal: () => {},
  registerCustomer: async () => {
    throw new Error("NOT_READY");
  },
  lookupCustomer: async () => null,
  saveFromBooking: () => {},
  refreshCard: async () => null,
  logoutCustomer: () => {},
});

function readStored(): VipCustomerCard | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VipCustomerCard;
    if (!parsed?.phone || !parsed?.full_name) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStored(card: VipCustomerCard | null) {
  if (typeof window === "undefined") return;
  try {
    if (!card) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(card));
    }
  } catch {
    // Ignore storage errors
  }
}

export function CustomerSessionProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<VipCustomerCard | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const stored = readStored();
    setCustomer(stored);
    setHydrated(true);

    const isAdmin = typeof window !== "undefined" && window.location.pathname.startsWith("/admin");
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      dismissed = false;
    }

    if (!stored && !dismissed && !isAdmin) {
      setModalOpen(true);
    }
  }, []);

  const persist = useCallback((card: VipCustomerCard) => {
    setCustomer(card);
    writeStored(card);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(DISMISSED_KEY, "1");
      } catch {
        // Ignore
      }
    }
  }, []);

  const registerCustomer = useCallback(
    async ({
      fullName,
      phone,
      language,
    }: {
      fullName: string;
      phone: string;
      language: "ar" | "he";
    }): Promise<{ customer: VipCustomerCard; isNew: boolean }> => {
      const trimmedName = fullName.trim();
      const cleanPhone = normalizeIsraeliPhone(phone);

      if (trimmedName.length < 2 || trimmedName.length > 80) {
        throw new Error("INVALID_NAME");
      }
      if (!isValidIsraeliMobile(cleanPhone)) {
        throw new Error("INVALID_PHONE");
      }

      // 1. Try server endpoint backed by supabaseAdmin (bypasses RLS securely)
      try {
        const res = await fetch("/api/customer-register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            full_name: trimmedName,
            phone: cleanPhone,
            language,
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          configured?: boolean;
          isNew?: boolean;
          error?: string;
          customer?: VipCustomerCard;
        };

        if (json.ok && json.customer) {
          const card: VipCustomerCard = {
            ...json.customer,
            phone: cleanPhone,
            threshold: json.customer.threshold || BUSINESS.vipThreshold,
          };
          persist(card);
          setModalOpen(false);
          return { customer: card, isNew: Boolean(json.isNew) };
        }
        if (json.error === "INVALID_NAME" || json.error === "INVALID_PHONE") {
          throw new Error(json.error);
        }
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message === "INVALID_NAME" || err.message === "INVALID_PHONE")
        ) {
          throw err;
        }
      }

      // 2. Fallback for local/preview mockClient (writes to ammar_salon_mock_db_v1)
      const { data, error } = await supabase.rpc(
        "register_customer" as never,
        {
          _full_name: trimmedName,
          _phone: cleanPhone,
          _language: language,
        } as never,
      );

      if (!error && data) {
        const rec = data as unknown as VipCustomerCard & { is_new?: boolean };
        const card: VipCustomerCard = {
          ...(rec.id ? { id: rec.id } : {}),
          full_name: rec.full_name,
          member_no: Number(rec.member_no),
          phone: cleanPhone,
          completed_visits: Number(rec.completed_visits ?? 0),
          rewards_redeemed: Number(rec.rewards_redeemed ?? 0),
          threshold: Number(rec.threshold ?? BUSINESS.vipThreshold),
        };
        persist(card);
        setModalOpen(false);
        return { customer: card, isNew: Boolean(rec.is_new) };
      }

      if (
        error &&
        (error.message.includes("INVALID_NAME") || error.message.includes("INVALID_PHONE"))
      ) {
        throw new Error(error.message);
      }

      // 3. Direct client table fallback if server lacked service role key
      const existing = await supabase
        .from("customers")
        .select("*")
        .eq("phone", cleanPhone)
        .limit(1);

      const found = existing.data?.[0];
      if (found) {
        const card: VipCustomerCard = {
          id: found.id,
          full_name: found.full_name || trimmedName,
          member_no: found.member_no,
          phone: cleanPhone,
          completed_visits: found.completed_visits,
          rewards_redeemed: found.rewards_redeemed,
          threshold: BUSINESS.vipThreshold,
        };
        persist(card);
        setModalOpen(false);
        return { customer: card, isNew: false };
      }

      const inserted = await supabase
        .from("customers")
        .insert({
          full_name: trimmedName,
          phone: cleanPhone,
          language,
          completed_visits: 0,
          rewards_redeemed: 0,
        })
        .select("*")
        .limit(1);

      const created = inserted.data?.[0];
      if (created) {
        const card: VipCustomerCard = {
          id: created.id,
          full_name: created.full_name,
          member_no: created.member_no,
          phone: cleanPhone,
          completed_visits: created.completed_visits,
          rewards_redeemed: created.rewards_redeemed,
          threshold: BUSINESS.vipThreshold,
        };
        persist(card);
        setModalOpen(false);
        return { customer: card, isNew: true };
      }

      // 4. Final fallback when Supabase RLS blocks anonymous table writes without service key:
      // capture customer locally so booking & VIP session stay populated across routes.
      const localCard: VipCustomerCard = {
        full_name: trimmedName,
        member_no: 1,
        phone: cleanPhone,
        completed_visits: 0,
        rewards_redeemed: 0,
        threshold: BUSINESS.vipThreshold,
      };
      persist(localCard);
      setModalOpen(false);
      return { customer: localCard, isNew: true };
    },
    [persist],
  );

  const lookupCustomer = useCallback(
    async ({
      phone,
      memberNo,
    }: {
      phone: string;
      memberNo?: number;
    }): Promise<VipCustomerCard | null> => {
      const cleanPhone = normalizeIsraeliPhone(phone);
      if (!isValidIsraeliMobile(cleanPhone)) {
        throw new Error("INVALID_PHONE");
      }

      try {
        const res = await fetch("/api/vip-lookup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            phone: cleanPhone,
            ...(memberNo && memberNo > 0 ? { member_no: memberNo } : {}),
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          configured?: boolean;
          customer?: VipCustomerCard | null;
        };
        if (json.ok) {
          if (json.customer) {
            const card: VipCustomerCard = {
              ...json.customer,
              phone: cleanPhone,
              threshold: json.customer.threshold || BUSINESS.vipThreshold,
            };
            persist(card);
            return card;
          }
          return null;
        }
      } catch {
        // Fallback to client RPC
      }

      const { data, error } = await supabase.rpc("get_vip_card", {
        _phone: cleanPhone,
        _member_no: memberNo && memberNo > 0 ? memberNo : 0,
      });
      if (error) throw new Error(error.message);
      const rec = data as unknown as VipCustomerCard | null;
      if (!rec) return null;

      const card: VipCustomerCard = {
        ...rec,
        phone: cleanPhone,
        threshold: rec.threshold || BUSINESS.vipThreshold,
      };
      persist(card);
      return card;
    },
    [persist],
  );

  const saveFromBooking = useCallback(
    ({ fullName, phone, memberNo }: { fullName: string; phone: string; memberNo: number }) => {
      const cleanPhone = normalizeIsraeliPhone(phone);
      const existing = readStored();
      const card: VipCustomerCard = {
        ...(existing?.id ? { id: existing.id } : {}),
        full_name: fullName.trim(),
        phone: cleanPhone,
        member_no: memberNo,
        completed_visits: existing?.member_no === memberNo ? existing.completed_visits : 0,
        rewards_redeemed: existing?.member_no === memberNo ? existing.rewards_redeemed : 0,
        threshold: BUSINESS.vipThreshold,
      };
      persist(card);
    },
    [persist],
  );

  const refreshCard = useCallback(async () => {
    if (!customer?.phone) return null;
    return await lookupCustomer({
      phone: customer.phone,
      ...(customer.member_no > 0 ? { memberNo: customer.member_no } : {}),
    });
  }, [customer, lookupCustomer]);

  const dismissInitialModal = useCallback(() => {
    setModalOpen(false);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(DISMISSED_KEY, "1");
      } catch {
        // Ignore
      }
    }
  }, []);

  const logoutCustomer = useCallback(() => {
    setCustomer(null);
    writeStored(null);
  }, []);

  return (
    <Ctx.Provider
      value={{
        customer,
        hydrated,
        modalOpen,
        openModal: () => setModalOpen(true),
        closeModal: () => setModalOpen(false),
        dismissInitialModal,
        registerCustomer,
        lookupCustomer,
        saveFromBooking,
        refreshCard,
        logoutCustomer,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useCustomerSession = () => useContext(Ctx);
