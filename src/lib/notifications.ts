import { playBookingChime, playRingtoneAlert, setSoundEnabled, unlockAudio } from "./sound";

const DEVICE_ID_KEY = "ammar_salon_device_id_v1";

type OneSignalApi = {
  init: (opts: Record<string, unknown>) => Promise<void>;
  login: (externalId: string) => Promise<void>;
  User?: {
    addTag?: (key: string, value: string) => void;
    addTags?: (tags: Record<string, string>) => void;
    PushSubscription?: {
      id?: string | null;
      optedIn?: boolean;
      optIn?: () => Promise<void>;
    };
  };
  Notifications?: {
    permission?: boolean;
    requestPermission?: () => Promise<void>;
    addEventListener?: (event: string, cb: (ev: unknown) => void) => void;
  };
};

declare global {
  interface Window {
    OneSignalDeferred?: Array<(oneSignal: OneSignalApi) => void | Promise<void>>;
    OneSignal?: OneSignalApi;
  }
}

let oneSignalInitialized = false;

export function getOneSignalAppId(): string {
  const val = import.meta.env["VITE_ONESIGNAL_APP_ID"];
  return typeof val === "string" ? val.trim() : "";
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev-${Date.now().toString(36)}`;
  }
}

export function getDevicePlatform(): string {
  if (typeof window === "undefined" || typeof navigator === "undefined") return "server";
  const ua = navigator.userAgent || "";
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? "iOS"
    : /Android/i.test(ua)
      ? "Android"
      : /Mac/i.test(ua)
        ? "macOS"
        : /Win/i.test(ua)
          ? "Windows"
          : "Web";
  return `${os}${isStandalone ? " (PWA)" : ""}`;
}

export function initOneSignal() {
  if (typeof window === "undefined" || oneSignalInitialized) return;
  const appId = getOneSignalAppId();
  if (!appId) return;

  oneSignalInitialized = true;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async (OneSignal) => {
    try {
      await OneSignal.init({
        appId,
        allowLocalhostAsSecureOrigin: true,
        serviceWorkerParam: { scope: "/" },
        serviceWorkerPath: "/OneSignalSDKWorker.js",
        notifyButton: { enable: false },
      });

      OneSignal.Notifications?.addEventListener?.("foregroundWillDisplay", () => {
        void playRingtoneAlert();
      });
    } catch {
      // Ignore duplicate or blocked init
    }
  });
}

function getCurrentOneSignalId(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.OneSignal?.User?.PushSubscription?.id || "";
  } catch {
    return "";
  }
}

export async function syncOneSignalIdentity(opts: {
  role: "customer" | "admin";
  phone?: string;
  name?: string;
  lang: "ar" | "he";
}): Promise<string> {
  const appId = getOneSignalAppId();
  const deviceId = getOrCreateDeviceId();
  if (!appId || typeof window === "undefined") return "";

  initOneSignal();
  return new Promise((resolve) => {
    const queue = (window.OneSignalDeferred = window.OneSignalDeferred || []);
    const timer = window.setTimeout(() => resolve(getCurrentOneSignalId()), 1800);

    queue.push(async (OneSignal) => {
      try {
        const externalId = opts.role === "admin" ? "admin_ammar" : opts.phone || deviceId;
        if (externalId) {
          await OneSignal.login(externalId);
        }
        OneSignal.User?.addTags?.({
          role: opts.role,
          lang: opts.lang,
          device_id: deviceId,
          ...(opts.name ? { full_name: opts.name } : {}),
        });
      } catch {
        // OneSignal login/tags are best-effort
      } finally {
        window.clearTimeout(timer);
        resolve(getCurrentOneSignalId());
      }
    });
  });
}

export async function enableNotificationsAndRingtone(opts: {
  role: "customer" | "admin";
  phone?: string;
  name?: string;
  lang: "ar" | "he";
}): Promise<{
  permission: NotificationPermission | "unsupported";
  onesignalId: string;
  soundReady: boolean;
}> {
  setSoundEnabled(true);
  await unlockAudio();
  const soundReady =
    opts.role === "admin" ? await playRingtoneAlert(true) : await playBookingChime(true);

  let permission: NotificationPermission | "unsupported" = "unsupported";
  if (typeof window !== "undefined" && "Notification" in window) {
    try {
      permission =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
    } catch {
      permission = Notification.permission;
    }
  }

  let onesignalId = "";
  const appId = getOneSignalAppId();
  if (appId && typeof window !== "undefined") {
    initOneSignal();
    await new Promise<void>((resolve) => {
      const queue = (window.OneSignalDeferred = window.OneSignalDeferred || []);
      const timer = window.setTimeout(resolve, 2500);
      queue.push(async (OneSignal) => {
        try {
          await OneSignal.Notifications?.requestPermission?.();
          await OneSignal.User?.PushSubscription?.optIn?.();
        } catch {
          // Ignore OneSignal prompt errors
        } finally {
          window.clearTimeout(timer);
          resolve();
        }
      });
    });
    onesignalId = await syncOneSignalIdentity(opts);
  }

  return { permission, onesignalId, soundReady };
}

export async function showLocalNotification(title: string, body: string, url = "/admin") {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, {
          body,
          icon: "/pwa-192x192.png",
          badge: "/pwa-192x192.png",
          dir: "rtl",
          tag: "ammar-salon-alert",
          data: { url },
        });
        return;
      }
    }
    new Notification(title, { body, icon: "/pwa-192x192.png", dir: "rtl" });
  } catch {
    // Ignore browser notification errors
  }
}
