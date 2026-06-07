import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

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
const KEY = "zeina-site-settings-v2";

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [settings, hydrated]);

  const value = useMemo<Ctx>(
    () => ({
      settings,
      update: (patch) => setSettings((s) => ({ ...s, ...patch })),
      reset: () => setSettings(DEFAULT_SETTINGS),
    }),
    [settings],
  );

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
