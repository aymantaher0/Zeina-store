// PERSISTENCE FIX (was a real bug): this provider used to store the logo, site
// name, tagline, phone and social links ONLY in the browser's localStorage. That
// is per-device, not durable, and invisible to the server — so admins "lost"
// their saved settings (logo etc.) after switching device, clearing the browser,
// or simply over time, and SSR never saw the real values. The source of truth is
// now the `site_settings` table in Supabase: the values are read on every SSR
// request (via the root loader → `initial`) and written back through an
// admin-authenticated server function. No more localStorage.
import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { authToken, getAccessToken } from "./supabase/client";
import { saveSiteConfig } from "./api/settings.functions";

export interface SiteSettings {
  siteName: string;
  tagline: string;
  logoUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  youtube: string;
}

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Zeina Natural Products",
  tagline: "Pure care for skin, hair & body.",
  logoUrl: "",
  phone: "+20 100 000 0000",
  whatsapp: "201000000000",
  email: "hello@zeina.co",
  address: "Cairo, Egypt",
  instagram: "https://instagram.com/zeina.natural",
  facebook: "https://facebook.com/zeina.natural",
  tiktok: "",
  youtube: "",
};

interface Ctx {
  settings: SiteSettings;
  update: (patch: Partial<SiteSettings>) => void;
  reset: () => void;
}

const C = createContext<Ctx | null>(null);

export function SiteSettingsProvider({
  initial,
  children,
}: {
  // added: DB-loaded settings from the root loader (null if never saved).
  initial: SiteSettings | null;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState<SiteSettings>({
    ...DEFAULT_SETTINGS,
    ...(initial ?? {}),
  });

  // Debounce DB writes (admin Save may fire update() a couple of times).
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(settings);
  latest.current = settings;

  const value = useMemo<Ctx>(() => {
    const persist = () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        // BUGFIX: use the AUTHORITATIVE async token, not the synchronous cache.
        // On the first save right after login the cached `authToken()` can still
        // be null (the Supabase session resolves asynchronously), so the write
        // silently no-op'd — this was the real reason admin logo/settings never
        // reached the database. `getAccessToken()` fetches the live session token.
        const token = (await getAccessToken()) ?? authToken();
        if (!token) {
          // A real public visitor never opens admin; if we're here with no token
          // an admin tried to save while signed out — tell them instead of failing
          // silently like before.
          toast.error("Sign in as admin to save settings");
          return;
        }
        saveSiteConfig({ data: { token, config: latest.current } }).catch((e) =>
          toast.error(`Couldn't save site settings: ${e instanceof Error ? e.message : String(e)}`),
        );
      }, 400);
    };

    return {
      settings,
      update: (patch) => {
        setSettings((s) => ({ ...s, ...patch }));
        persist();
      },
      reset: () => {
        setSettings(DEFAULT_SETTINGS);
        persist();
      },
    };
  }, [settings]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useSiteSettings() {
  const ctx = useContext(C);
  if (!ctx) throw new Error("useSiteSettings must be used within SiteSettingsProvider");
  return ctx;
}

export function waLink(whatsapp: string, message?: string) {
  const digits = (whatsapp || "").replace(/\D/g, "");
  const q = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${q}`;
}

export function telLink(phone: string) {
  const cleaned = (phone || "").replace(/[^+\d]/g, "");
  return `tel:${cleaned}`;
}

export function mailLink(email: string) {
  return `mailto:${email}`;
}
