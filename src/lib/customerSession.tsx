import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  customerLoginByPhoneApi,
  getCustomerAppointmentsApi,
  type CustomerAppointment,
  type CustomerProfile,
} from "@/integrations/sheets/sheetsClient";
import { getDevicePlatform, getOrCreateDeviceId, syncOneSignalIdentity } from "@/lib/notifications";

const CUSTOMER_STORAGE_KEY = "ammar_salon_customer_v1";
const ONBOARDED_KEY = "ammar_salon_onboarded_v1";

type CustomerContextValue = {
  customer: CustomerProfile | null;
  appointments: CustomerAppointment[];
  loadingAppointments: boolean;
  hydrated: boolean;
  onboardingOpen: boolean;
  openOnboarding: () => void;
  closeOnboarding: () => void;
  loginByPhone: (params: {
    phone: string;
    fullName?: string;
    language: "ar" | "he";
    onesignalId?: string;
  }) => Promise<CustomerProfile>;
  refreshCustomerData: () => Promise<void>;
  logoutCustomer: () => void;
};

const CustomerSessionContext = createContext<CustomerContextValue>({
  customer: null,
  appointments: [],
  loadingAppointments: false,
  hydrated: false,
  onboardingOpen: false,
  openOnboarding: () => {},
  closeOnboarding: () => {},
  loginByPhone: async () => {
    throw new Error("NOT_READY");
  },
  refreshCustomerData: async () => {},
  logoutCustomer: () => {},
});

function readStoredCustomer(): CustomerProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerProfile;
    if (!parsed?.phone || !parsed?.full_name) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredCustomer(cust: CustomerProfile | null) {
  if (typeof window === "undefined") return;
  try {
    if (!cust) {
      window.localStorage.removeItem(CUSTOMER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(cust));
      window.localStorage.setItem(ONBOARDED_KEY, "1");
    }
  } catch {
    // Ignore storage issues
  }
}

export function CustomerSessionProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [appointments, setAppointments] = useState<CustomerAppointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const refreshWithPhone = useCallback(async (cust: CustomerProfile) => {
    setLoadingAppointments(true);
    try {
      const list = await getCustomerAppointmentsApi(cust.phone);
      setAppointments(list);
    } catch {
      // Keep cached appointments on transient failure
    } finally {
      setLoadingAppointments(false);
    }
  }, []);

  useEffect(() => {
    const stored = readStoredCustomer();
    setCustomer(stored);
    setHydrated(true);

    const isAdminRoute =
      typeof window !== "undefined" && window.location.pathname.startsWith("/admin");

    if (stored) {
      void syncOneSignalIdentity({
        role: "customer",
        phone: stored.phone,
        name: stored.full_name,
        lang: stored.language || "ar",
      });
      void refreshWithPhone(stored);
    } else if (!isAdminRoute) {
      setOnboardingOpen(true);
    }
  }, [refreshWithPhone]);

  const loginByPhone = useCallback(
    async ({
      phone,
      fullName,
      language,
      onesignalId,
    }: {
      phone: string;
      fullName?: string;
      language: "ar" | "he";
      onesignalId?: string;
    }) => {
      const deviceId = getOrCreateDeviceId();
      const platform = getDevicePlatform();
      const payload: {
        phone: string;
        full_name?: string;
        language: "ar" | "he";
        device_id?: string;
        onesignal_id?: string;
        device_platform?: string;
      } = {
        phone,
        language,
        device_id: deviceId,
        device_platform: platform,
      };
      if (fullName && fullName.trim().length > 0) {
        payload.full_name = fullName.trim();
      }
      if (onesignalId && onesignalId.trim().length > 0) {
        payload.onesignal_id = onesignalId.trim();
      }

      const res = await customerLoginByPhoneApi(payload);
      setCustomer(res.customer);
      setAppointments(res.appointments ?? []);
      writeStoredCustomer(res.customer);
      setOnboardingOpen(false);

      void syncOneSignalIdentity({
        role: "customer",
        phone: res.customer.phone,
        name: res.customer.full_name,
        lang: res.customer.language || language,
      });

      return res.customer;
    },
    [],
  );

  const refreshCustomerData = useCallback(async () => {
    if (!customer?.phone) return;
    setLoadingAppointments(true);
    try {
      const res = await customerLoginByPhoneApi({
        phone: customer.phone,
        language: customer.language || "ar",
        device_id: getOrCreateDeviceId(),
        device_platform: getDevicePlatform(),
      });
      setCustomer(res.customer);
      setAppointments(res.appointments ?? []);
      writeStoredCustomer(res.customer);
    } catch {
      await refreshWithPhone(customer);
    } finally {
      setLoadingAppointments(false);
    }
  }, [customer, refreshWithPhone]);

  const logoutCustomer = useCallback(() => {
    setCustomer(null);
    setAppointments([]);
    writeStoredCustomer(null);
    try {
      window.localStorage.removeItem(ONBOARDED_KEY);
    } catch {
      // Ignore
    }
    setOnboardingOpen(true);
  }, []);

  return (
    <CustomerSessionContext.Provider
      value={{
        customer,
        appointments,
        loadingAppointments,
        hydrated,
        onboardingOpen,
        openOnboarding: () => setOnboardingOpen(true),
        closeOnboarding: () => setOnboardingOpen(false),
        loginByPhone,
        refreshCustomerData,
        logoutCustomer,
      }}
    >
      {children}
    </CustomerSessionContext.Provider>
  );
}

export function useCustomerSession() {
  return useContext(CustomerSessionContext);
}
