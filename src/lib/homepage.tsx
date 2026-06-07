import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Leaf,
  ShieldCheck,
  Heart,
  Sparkles,
  Droplets,
  Truck,
  Flower2,
  Sun,
  Star,
  Award,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { authToken } from "./supabase/client";
import {
  saveHeroSlide,
  deleteHeroSlide,
  saveWhyCard,
  deleteWhyCard,
  saveHomepageSettings,
} from "./api/homepage.functions";

export interface HeroSlide {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  secondaryLabel: string;
  secondaryLink: string;
}

export interface WhyCard {
  id: string;
  icon: string;
  title: string;
  text: string;
}

export interface CtaContent {
  heading: string;
  text: string;
  primaryLabel: string;
  primaryLink: string;
  secondaryLabel: string;
  secondaryLink: string;
  showWhatsApp: boolean;
}

export interface SectionToggles {
  bestSellers: boolean;
  categories: boolean;
  whyZeina: boolean;
  articles: boolean;
  reviews: boolean;
  cta: boolean;
}

export interface HomepageContent {
  heroSlides: HeroSlide[];
  whyCards: WhyCard[];
  cta: CtaContent;
  sections: SectionToggles;
}

/** Selectable icons for the "Why Zeina" feature cards. */
export const WHY_ICONS: Record<string, LucideIcon> = {
  Leaf,
  ShieldCheck,
  Heart,
  Sparkles,
  Droplets,
  Truck,
  Flower2,
  Sun,
  Star,
  Award,
};

export const WHY_ICON_NAMES = Object.keys(WHY_ICONS);

interface Ctx {
  content: HomepageContent;
  upsertHeroSlide: (s: HeroSlide) => void;
  removeHeroSlide: (id: string) => void;
  upsertWhyCard: (c: WhyCard) => void;
  removeWhyCard: (id: string) => void;
  updateCta: (patch: Partial<CtaContent>) => void;
  toggleSection: (key: keyof SectionToggles, value: boolean) => void;
}

const C = createContext<Ctx | null>(null);

function token(): string {
  return authToken() ?? "";
}

function fail(e: unknown, what: string) {
  toast.error(`Couldn't save ${what}: ${e instanceof Error ? e.message : String(e)}`);
}

export function HomepageProvider({
  initial,
  children,
}: {
  initial: HomepageContent;
  children: ReactNode;
}) {
  const [content, setContent] = useState<HomepageContent>(initial);

  // Debounce settings (CTA) writes — updateCta fires on every keystroke.
  const settingsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(content);
  latest.current = content;

  const value = useMemo<Ctx>(() => {
    const scheduleSettingsSave = () => {
      if (settingsTimer.current) clearTimeout(settingsTimer.current);
      settingsTimer.current = setTimeout(() => {
        saveHomepageSettings({
          data: {
            token: token(),
            cta: latest.current.cta,
            sections: latest.current.sections,
          },
        }).catch((e) => fail(e, "homepage settings"));
      }, 600);
    };

    return {
      content,
      upsertHeroSlide: (s) => {
        setContent((prev) => {
          const idx = prev.heroSlides.findIndex((x) => x.id === s.id);
          if (idx === -1) return { ...prev, heroSlides: [...prev.heroSlides, s] };
          const next = [...prev.heroSlides];
          next[idx] = s;
          return { ...prev, heroSlides: next };
        });
        const sortOrder = latest.current.heroSlides.findIndex((x) => x.id === s.id);
        saveHeroSlide({
          data: { token: token(), slide: { ...s, sortOrder: sortOrder < 0 ? undefined : sortOrder } },
        }).catch((e) => fail(e, "hero slide"));
      },
      removeHeroSlide: (id) => {
        setContent((prev) => ({
          ...prev,
          heroSlides: prev.heroSlides.filter((x) => x.id !== id),
        }));
        deleteHeroSlide({ data: { token: token(), id } }).catch((e) => fail(e, "hero slide"));
      },
      upsertWhyCard: (c) => {
        setContent((prev) => {
          const idx = prev.whyCards.findIndex((x) => x.id === c.id);
          if (idx === -1) return { ...prev, whyCards: [...prev.whyCards, c] };
          const next = [...prev.whyCards];
          next[idx] = c;
          return { ...prev, whyCards: next };
        });
        const sortOrder = latest.current.whyCards.findIndex((x) => x.id === c.id);
        saveWhyCard({
          data: { token: token(), card: { ...c, sortOrder: sortOrder < 0 ? undefined : sortOrder } },
        }).catch((e) => fail(e, "why card"));
      },
      removeWhyCard: (id) => {
        setContent((prev) => ({ ...prev, whyCards: prev.whyCards.filter((x) => x.id !== id) }));
        deleteWhyCard({ data: { token: token(), id } }).catch((e) => fail(e, "why card"));
      },
      updateCta: (patch) => {
        setContent((prev) => ({ ...prev, cta: { ...prev.cta, ...patch } }));
        scheduleSettingsSave();
      },
      toggleSection: (key, val) => {
        setContent((prev) => ({ ...prev, sections: { ...prev.sections, [key]: val } }));
        scheduleSettingsSave();
      },
    };
  }, [content]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useHomepage() {
  const ctx = useContext(C);
  if (!ctx) throw new Error("useHomepage must be used within HomepageProvider");
  return ctx;
}
