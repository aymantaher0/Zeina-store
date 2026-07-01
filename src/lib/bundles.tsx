import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { authToken, getAccessToken } from "./supabase/client";
import { type Bundle } from "./bundles.types";
import { listAllBundles, saveBundle, deleteBundle, setBundleOrder } from "./api/bundles.functions";
import { saveBundleSettings } from "./api/settings.functions";

// Re-export the dependency-free types so existing-style `@/lib/bundles` importers
// work, while the canonical source stays in the leaf module (avoids the
// circular-import / TDZ pitfall that bit the orders module).
export { BUNDLE_STATUSES } from "./bundles.types";
export type { Bundle, BundleItem, BundleStatus, PublicSettings } from "./bundles.types";

/** Loader-provided seed: the public (active) bundles + durable section config. */
export interface BundlesInitial {
  bundles: Bundle[];
  showBundles: boolean;
  bundlesTitle: string;
}

interface Ctx {
  /** Active bundles for the public storefront (homepage section + /bundles). */
  bundles: Bundle[];
  showBundles: boolean;
  bundlesTitle: string;
  /** Admin: full list (incl. drafts), null until first loaded. */
  adminBundles: Bundle[] | null;
  refreshAdminBundles: () => Promise<void>;
  upsertBundle: (b: Bundle) => void;
  removeBundle: (id: string) => void;
  reorderBundles: (ordered: Bundle[]) => void;
  updateBundleSettings: (patch: { showBundles?: boolean; bundlesTitle?: string }) => void;
}

const C = createContext<Ctx | null>(null);

function token(): string {
  return authToken() ?? "";
}

// Authoritative token for admin writes. The sync `authToken()` cache can be null
// on the first action right after login (the session resolves asynchronously),
// which made writes fail; `getAccessToken()` reads the live session token.
async function authedToken(): Promise<string> {
  return (await getAccessToken()) ?? token();
}

/** Active subset, sorted display_order asc then created_at desc (matches SQL). */
function activeSorted(list: Bundle[]): Bundle[] {
  return list
    .filter((b) => b.status === "active")
    .sort((a, b) => a.displayOrder - b.displayOrder || b.createdAt - a.createdAt);
}

function toSlugs(b: Bundle): string[] {
  return b.products.map((p) => p.productSlug);
}

export function BundlesProvider({
  initial,
  children,
}: {
  initial: BundlesInitial;
  children: ReactNode;
}) {
  const [bundles, setBundles] = useState<Bundle[]>(initial.bundles);
  const [adminBundles, setAdminBundles] = useState<Bundle[] | null>(null);
  const [showBundles, setShowBundles] = useState(initial.showBundles);
  const [bundlesTitle, setBundlesTitle] = useState(initial.bundlesTitle);

  // Debounce settings writes — the title input fires on every keystroke.
  const settingsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestSettings = useRef({ showBundles, bundlesTitle });
  latestSettings.current = { showBundles, bundlesTitle };

  const onError = useCallback((e: unknown, what: string) => {
    toast.error(`Couldn't save ${what}: ${e instanceof Error ? e.message : String(e)}`);
  }, []);

  const refreshAdminBundles = useCallback(async () => {
    const t = token();
    if (!t) return;
    try {
      const all = await listAllBundles({ data: { token: t } });
      setAdminBundles(all);
      setBundles(activeSorted(all));
    } catch {
      /* ignore — admin may not be authed yet */
    }
  }, []);

  const value = useMemo<Ctx>(() => {
    const scheduleSettingsSave = () => {
      if (settingsTimer.current) clearTimeout(settingsTimer.current);
      settingsTimer.current = setTimeout(async () => {
        // Use the authoritative async token (same fix as site-settings): the
        // synchronous cache can be null on the first save after login, which
        // would make this write fail/no-op.
        const t = (await getAccessToken()) ?? token();
        if (!t) {
          toast.error("Sign in as admin to save settings");
          return;
        }
        saveBundleSettings({
          data: {
            token: t,
            showBundles: latestSettings.current.showBundles,
            bundlesTitle: latestSettings.current.bundlesTitle,
          },
        }).catch((e) => onError(e, "bundle settings"));
      }, 600);
    };

    return {
      bundles,
      showBundles,
      bundlesTitle,
      adminBundles,
      refreshAdminBundles,
      upsertBundle: (b) => {
        setAdminBundles((prev) => {
          const base = prev ?? [];
          const idx = base.findIndex((x) => x.id === b.id);
          const next = idx === -1 ? [...base, b] : base.map((x) => (x.id === b.id ? b : x));
          setBundles(activeSorted(next));
          return next;
        });
        authedToken()
          .then((t) =>
            saveBundle({ data: { token: t, bundle: { ...b, productSlugs: toSlugs(b) } } }),
          )
          .catch((e) => {
            onError(e, "bundle");
            refreshAdminBundles();
          });
      },
      removeBundle: (id) => {
        setAdminBundles((prev) => {
          const next = (prev ?? []).filter((x) => x.id !== id);
          setBundles(activeSorted(next));
          return next;
        });
        authedToken()
          .then((t) => deleteBundle({ data: { token: t, id } }))
          .catch((e) => {
            onError(e, "bundle");
            refreshAdminBundles();
          });
      },
      reorderBundles: (ordered) => {
        const reindexed = ordered.map((b, i) => ({ ...b, displayOrder: i }));
        setAdminBundles(reindexed);
        setBundles(activeSorted(reindexed));
        authedToken()
          .then((t) =>
            setBundleOrder({
              data: {
                token: t,
                order: reindexed.map((b) => ({ id: b.id, displayOrder: b.displayOrder })),
              },
            }),
          )
          .catch((e) => {
            onError(e, "bundle order");
            refreshAdminBundles();
          });
      },
      updateBundleSettings: (patch) => {
        if (patch.showBundles !== undefined) setShowBundles(patch.showBundles);
        if (patch.bundlesTitle !== undefined) setBundlesTitle(patch.bundlesTitle);
        scheduleSettingsSave();
      },
    };
  }, [bundles, adminBundles, showBundles, bundlesTitle, refreshAdminBundles, onError]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useBundles() {
  const ctx = useContext(C);
  if (!ctx) throw new Error("useBundles must be used within BundlesProvider");
  return ctx;
}
