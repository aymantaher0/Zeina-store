// Leaf module: bundle constants + types with NO imports back into bundles.tsx
// or bundles.functions.ts. Both of those import FROM here. Keeping the shared
// VALUE export (BUNDLE_STATUSES) in a dependency-free file avoids the runtime
// circular-dependency / temporal-dead-zone bug that bit the orders module
// ("Cannot access X before initialization" after bundling). Type-only imports
// are erased at build time, so they are always safe.

export const BUNDLE_STATUSES = ["active", "draft"] as const;
export type BundleStatus = (typeof BUNDLE_STATUSES)[number];

/** A product included in a bundle (denormalised for display). */
export interface BundleItem {
  productSlug: string;
  name: string;
  image: string;
  price: number;
}

export interface Bundle {
  id: string;
  name: string;
  description: string;
  image: string;
  originalPrice: number;
  bundlePrice: number;
  status: BundleStatus;
  displayOrder: number;
  createdAt: number;
  products: BundleItem[];
}

/** Durable site-wide settings exposed to the public storefront (read on every
 *  SSR request, never from a stale client cache). */
export interface PublicSettings {
  /** Whether the homepage bundle section is shown at all. */
  showBundles: boolean;
  /** Editable homepage bundle section title. */
  bundlesTitle: string;
}
