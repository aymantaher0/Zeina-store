import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface Currency {
  code: string;
  symbol: string;
  /** Conversion rate from base (EGP) to this currency. 1 EGP = rate. */
  rate: number;
  position?: "before" | "after";
  decimals?: number;
}

export const DEFAULT_CURRENCIES: Currency[] = [
  { code: "EGP", symbol: "ج.م", rate: 1, position: "after", decimals: 0 },
  { code: "USD", symbol: "$", rate: 0.02, position: "before", decimals: 2 },
  { code: "SAR", symbol: "ر.س", rate: 0.075, position: "after", decimals: 2 },
  { code: "AED", symbol: "د.إ", rate: 0.0734, position: "after", decimals: 2 },
];

interface Ctx {
  active: Currency;
  currencies: Currency[];
  setActiveCode: (code: string) => void;
  upsertCurrency: (c: Currency) => void;
  removeCurrency: (code: string) => void;
  format: (amountUsd: number) => string;
  convert: (amountUsd: number) => number;
}

const C = createContext<Ctx | null>(null);
const KEY = "zeina-currency-v2";

interface Persisted {
  active: string;
  currencies: Currency[];
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currencies, setCurrencies] = useState<Currency[]>(DEFAULT_CURRENCIES);
  const [active, setActive] = useState<string>("EGP");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw) as Persisted;
        if (Array.isArray(p.currencies) && p.currencies.length) setCurrencies(p.currencies);
        if (p.active) setActive(p.active);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ active, currencies } as Persisted));
    } catch {
      /* ignore */
    }
  }, [active, currencies]);

  const value = useMemo<Ctx>(() => {
    const cur = currencies.find((x) => x.code === active) ?? currencies[0];
    const convert = (usd: number) => +(usd * cur.rate).toFixed(cur.decimals ?? 2);
    const format = (usd: number) => {
      const n = convert(usd);
      const formatted = n.toLocaleString(undefined, {
        minimumFractionDigits: cur.decimals ?? 2,
        maximumFractionDigits: cur.decimals ?? 2,
      });
      return cur.position === "after" ? `${formatted} ${cur.symbol}` : `${cur.symbol}${formatted}`;
    };
    return {
      active: cur,
      currencies,
      setActiveCode: setActive,
      upsertCurrency: (c) =>
        setCurrencies((prev) => {
          const idx = prev.findIndex((x) => x.code === c.code);
          if (idx === -1) return [...prev, c];
          const next = [...prev];
          next[idx] = c;
          return next;
        }),
      removeCurrency: (code) => setCurrencies((prev) => prev.filter((x) => x.code !== code)),
      format,
      convert,
    };
  }, [active, currencies]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useCurrency() {
  const ctx = useContext(C);
  if (!ctx) throw new Error("useCurrency must be used within CurrencyProvider");
  return ctx;
}

/** Convenience hook for components that only need to format prices. */
export function usePrice() {
  const { format } = useCurrency();
  return useCallback((usd: number) => format(usd), [format]);
}
