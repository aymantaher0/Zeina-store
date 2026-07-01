import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Package,
  ShoppingBag,
  MessageSquare,
  FileText,
  Tag,
  Star,
  LayoutGrid,
  Settings,
  Search,
  Plus,
  TrendingUp,
  X,
  Upload,
  Pencil,
  Building2,
  PhoneCall,
  Coins,
  LogOut,
  Layers,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  useContent,
  type Product,
  type Category,
  type Article,
  type CategoryInfo,
  type Review,
} from "@/lib/content";
import { useSiteSettings, telLink, mailLink, type SiteSettings } from "@/lib/site-settings";
import { useHomepage, WHY_ICONS, WHY_ICON_NAMES, type HeroSlide } from "@/lib/homepage";
import { useBundles, type Bundle, type BundleItem } from "@/lib/bundles"; // added: bundles admin
import {
  getOrders,
  updateOrderStatus,
  ORDER_STATUSES,
  timeAgo,
  type Order,
  type OrderStatus,
} from "@/lib/orders";
import { useCurrency, usePrice, type Currency } from "@/lib/currency";
import { getSupabase, getAccessToken } from "@/lib/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — Zeina" }] }),
  component: Admin,
});

// Client-side gate backed by a real Supabase session. SSR has no session, and
// route `beforeLoad` does not re-run on client hydration for a direct page load,
// so the check runs in an effect. We render a neutral placeholder until it passes
// so the dashboard HTML is never sent to an unauthenticated visitor. The
// authoritative check is server-side: every write requires an admin-role token.
function useAdminGuard() {
  const [authed, setAuthed] = useState(false);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await getSupabase().auth.getSession();
        const role = (data.session?.user?.app_metadata as { role?: string } | undefined)?.role;
        if (data.session && role === "admin") {
          // Warm the synchronous token cache before the dashboard renders, so the
          // first admin save (logo, settings, products, etc.) always has a token.
          // Without this, sync `authToken()` callers could see null and silently
          // skip the DB write — the root cause of "admin changes don't persist".
          await getAccessToken();
          if (active) setAuthed(true);
          return;
        }
      } catch {
        /* fall through to redirect */
      }
      window.location.href = "/admin/login";
    })();
    return () => {
      active = false;
    };
  }, []);
  return authed;
}

const sections = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "products", label: "Products", icon: Package },
  { id: "bundles", label: "Bundles", icon: Layers }, // added: bundles admin
  { id: "categories", label: "Categories", icon: Tag },
  { id: "articles", label: "Articles", icon: FileText },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "settings", label: "Settings", icon: Settings },
];

const statusColor: Record<string, string> = {
  New: "bg-cream text-foreground",
  Confirmed: "bg-sand text-foreground",
  Processing: "bg-gold/30 text-foreground",
  Shipped: "bg-foreground/10 text-foreground",
  Delivered: "bg-foreground text-background",
  Cancelled: "bg-destructive/15 text-destructive",
};

function useOrders(): Order[] {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    let active = true;
    const sync = () => {
      getOrders()
        .then((o) => {
          if (active) setOrders(o);
        })
        .catch(() => {
          /* ignore — surfaced elsewhere */
        });
    };
    sync();
    window.addEventListener("zeina-orders-changed", sync);
    return () => {
      active = false;
      window.removeEventListener("zeina-orders-changed", sync);
    };
  }, []);
  return orders;
}

function Admin() {
  const [active, setActive] = useState("overview");
  const authed = useAdminGuard();
  const { refreshMessages } = useContent();

  useEffect(() => {
    if (authed) refreshMessages();
  }, [authed, refreshMessages]);

  if (!authed) {
    return (
      <div className="container-zeina flex min-h-[60vh] items-center justify-center py-12">
        <p className="text-sm text-muted-foreground">Checking access…</p>
      </div>
    );
  }

  return (
    <div className="container-zeina grid gap-8 py-12 lg:grid-cols-[240px_1fr]">
      <aside className="rounded-md border border-border bg-background p-4 h-fit lg:sticky lg:top-24">
        <div className="px-2 pb-3">
          <span className="eyebrow">Dashboard</span>
          <h2 className="font-serif text-xl">Admin</h2>
        </div>
        <nav className="flex flex-col gap-1">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => setActive(s.id)}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
                active === s.id
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60"
              }`}
            >
              <s.icon size={16} /> {s.label}
            </button>
          ))}
        </nav>
        <div className="mt-4 border-t border-border pt-4">
          <button
            onClick={async () => {
              await getSupabase().auth.signOut();
              window.location.href = "/admin/login";
            }}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <section>
        {active === "overview" && <Overview />}
        {active === "orders" && <Orders />}
        {active === "products" && <Products />}
        {active === "bundles" && <BundlesAdmin />}
        {active === "categories" && <CategoriesAdmin />}
        {active === "articles" && <ArticlesAdmin />}
        {active === "reviews" && <ReviewsAdmin />}
        {active === "messages" && <MessagesAdmin />}
        {active === "settings" && <SettingsPanel />}
      </section>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-md border border-border bg-background p-6">
      <span className="eyebrow">{label}</span>
      <div className="mt-3 flex items-end justify-between">
        <span className="font-serif text-3xl">{value}</span>
        {hint && (
          <span className="flex items-center gap-1 text-xs text-taupe">
            <TrendingUp size={12} /> {hint}
          </span>
        )}
      </div>
    </div>
  );
}

function Overview() {
  const orders = useOrders();
  const price = usePrice();
  const { products, messages } = useContent();
  const pending = orders.filter((o) => !["Delivered", "Cancelled"].includes(o.status)).length;
  const delivered = orders.filter((o) => o.status === "Delivered").length;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl">Welcome back ✿</h1>
        <p className="text-sm text-muted-foreground">
          A gentle look at how your store is doing today.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total Orders" value={String(orders.length)} />
        <Stat label="Pending" value={String(pending)} />
        <Stat label="Delivered" value={String(delivered)} />
        <Stat label="Products" value={String(products.length)} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-border bg-background p-6">
          <h3 className="font-serif text-xl">Recent orders</h3>
          {orders.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No orders yet. New checkouts will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border text-sm">
              {orders.slice(0, 5).map((o) => (
                <li key={o.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium">
                      {o.id} · {o.customer.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {timeAgo(o.createdAt)} · {price(o.total)}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[0.65rem] uppercase tracking-widest ${statusColor[o.status]}`}
                  >
                    {o.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-md border border-border bg-background p-6">
          <h3 className="font-serif text-xl">New messages</h3>
          {messages.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No messages yet. Contact form submissions will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border text-sm">
              {messages.slice(0, 5).map((m) => (
                <li key={m.id} className="py-3">
                  <div className="flex items-center justify-between">
                    <b>{m.name}</b>
                    <span className="text-xs text-muted-foreground">{timeAgo(m.createdAt)}</span>
                  </div>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Orders() {
  const orders = useOrders();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = orders.filter(
    (o) =>
      (statusFilter === "all" || o.status === statusFilter) &&
      (!query ||
        o.id.toLowerCase().includes(query.toLowerCase()) ||
        o.customer.name.toLowerCase().includes(query.toLowerCase()) ||
        o.customer.phone.includes(query)),
  );

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-3xl">Orders</h1>
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search orders"
            className="rounded-full border border-border bg-background py-2 pl-8 pr-4 text-sm"
          />
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        {(["all", ...ORDER_STATUSES] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s as OrderStatus | "all")}
            className={`rounded-full border px-3 py-1.5 text-xs uppercase tracking-widest ${
              statusFilter === s
                ? "border-foreground bg-foreground text-background"
                : "border-border text-foreground/70"
            }`}
          >
            {s === "all" ? "All" : s}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-background p-16 text-center text-sm text-muted-foreground">
          {orders.length === 0
            ? "No orders yet. Place a test order from checkout to see it here."
            : "No orders match your filters."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border bg-background">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-left text-xs uppercase tracking-[0.18em] text-muted-foreground">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((o) => (
                <FragmentRow
                  key={o.id}
                  order={o}
                  expanded={expanded === o.id}
                  onToggle={() => setExpanded(expanded === o.id ? null : o.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FragmentRow({
  order,
  expanded,
  onToggle,
}: {
  order: Order;
  expanded: boolean;
  onToggle: () => void;
}) {
  const price = usePrice();
  return (
    <>
      <tr className="cursor-pointer hover:bg-secondary/40" onClick={onToggle}>
        <td className="p-4 font-medium">{order.id}</td>
        <td className="p-4">
          <div>{order.customer.name}</div>
          <div className="text-xs text-muted-foreground">{order.customer.phone}</div>
        </td>
        <td className="p-4">{price(order.total)}</td>
        <td className="p-4 text-xs uppercase tracking-widest text-muted-foreground">COD</td>
        <td className="p-4 text-muted-foreground">{timeAgo(order.createdAt)}</td>
        <td className="p-4" onClick={(e) => e.stopPropagation()}>
          <select
            value={order.status}
            onChange={async (e) => {
              try {
                await updateOrderStatus(order.id, e.target.value as OrderStatus);
                window.dispatchEvent(new Event("zeina-orders-changed"));
              } catch (err) {
                toast.error(
                  `Couldn't update status: ${err instanceof Error ? err.message : String(err)}`,
                );
              }
            }}
            className={`rounded-full px-3 py-1 text-[0.65rem] uppercase tracking-widest border border-border ${statusColor[order.status]}`}
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-secondary/30">
          <td colSpan={6} className="p-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <span className="eyebrow">Delivery to</span>
                <p className="mt-2 text-sm">
                  {order.customer.name}
                  <br />
                  {order.customer.address}
                  <br />
                  {order.customer.area}, {order.customer.city}
                  {order.customer.landmark ? (
                    <>
                      <br />
                      Landmark: {order.customer.landmark}
                    </>
                  ) : null}
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  {order.customer.phone}
                  {order.customer.email ? ` · ${order.customer.email}` : ""}
                </p>
                {order.customer.notes && (
                  <p className="mt-3 text-xs italic text-muted-foreground">
                    "{order.customer.notes}"
                  </p>
                )}
              </div>
              <div>
                <span className="eyebrow">Items</span>
                <ul className="mt-2 divide-y divide-border text-sm">
                  {order.items.map((i) => (
                    <li key={i.slug} className="flex items-center gap-3 py-2">
                      {i.image && (
                        <img
                          src={i.image}
                          alt={i.name}
                          className="h-10 w-10 rounded object-cover"
                        />
                      )}
                      <span className="flex-1">
                        {i.name}
                        {i.size ? ` (${i.size})` : ""}{" "}
                        <span className="text-muted-foreground">× {i.qty}</span>
                      </span>
                      <span>{price(i.price * i.qty)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-3 space-y-1 border-t border-border pt-2 text-xs">
                  <div className="flex justify-between">
                    <dt>Subtotal</dt>
                    <dd>{price(order.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Delivery</dt>
                    <dd>{price(order.delivery)}</dd>
                  </div>
                  <div className="flex justify-between font-medium">
                    <dt>Total (COD)</dt>
                    <dd>{price(order.total)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function Products() {
  const { products: list, categories, upsertProduct, removeProduct } = useContent();
  const price = usePrice();
  const [editing, setEditing] = useState<Product | null>(null);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<Category | "all">("all");

  const filtered = useMemo(
    () =>
      list.filter(
        (p) =>
          (catFilter === "all" || p.category === catFilter) &&
          (!query || p.name.toLowerCase().includes(query.toLowerCase())),
      ),
    [list, catFilter, query],
  );

  const save = (p: Product) => {
    upsertProduct(p);
    setEditing(null);
  };

  const remove = (slug: string) => removeProduct(slug);

  const blank: Product = {
    slug: `new-${Date.now()}`,
    name: "",
    category: categories[0]?.id ?? "skin",
    categoryLabel: categories[0]?.label ?? "Skin Care",
    price: 0,
    image: "",
    short: "",
    description: "",
    benefits: [],
    ingredients: [],
    howToUse: "",
    suitableFor: "",
    sizes: [],
    inStock: true,
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl">Products</h1>
          <p className="text-sm text-muted-foreground">{list.length} products in your catalog.</p>
        </div>
        <button
          onClick={() => setEditing(blank)}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-[0.18em] text-background"
        >
          <Plus size={14} /> Add Product
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products"
            className="w-full rounded-full border border-border bg-background py-2 pl-8 pr-4 text-sm"
          />
        </div>
        {[
          { id: "all", label: "All" },
          ...categories.map((c) => ({ id: c.id, label: c.label })),
        ].map((c) => (
          <button
            key={c.id}
            onClick={() => setCatFilter(c.id)}
            className={`rounded-full border px-3 py-1.5 text-xs uppercase tracking-widest ${
              catFilter === c.id
                ? "border-foreground bg-foreground text-background"
                : "border-border text-foreground/70"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => (
          <div key={p.slug} className="rounded-md border border-border bg-background p-4">
            <div className="relative">
              {p.image ? (
                <img
                  src={p.image}
                  alt={p.name}
                  className="aspect-square w-full rounded-md object-contain bg-secondary"
                />
              ) : (
                <div className="aspect-square w-full rounded-md bg-cream flex items-center justify-center text-xs text-muted-foreground">
                  No image
                </div>
              )}
              {p.featured && (
                <span className="absolute left-2 top-2 rounded-full bg-foreground/90 px-2 py-0.5 text-[0.6rem] uppercase tracking-widest text-background">
                  Featured
                </span>
              )}
              {!p.inStock && (
                <span className="absolute right-2 top-2 rounded-full bg-destructive px-2 py-0.5 text-[0.6rem] uppercase tracking-widest text-destructive-foreground">
                  Out
                </span>
              )}
            </div>
            <div className="mt-3 flex justify-between gap-2">
              <div>
                <div className="font-medium">{p.name}</div>
                <div className="text-xs text-muted-foreground">
                  {p.categoryLabel}
                  {p.sizes.length > 0 ? ` · ${p.sizes.map((s) => s.label).join(", ")}` : ""}
                </div>
              </div>
              <div className="font-serif">{price(p.price)}</div>
            </div>
            <div className="mt-3 flex gap-2 text-xs">
              <button
                onClick={() => setEditing(p)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-border py-1.5"
              >
                <Pencil size={12} /> Edit
              </button>
              <button
                onClick={() => confirm(`Delete ${p.name}?`) && remove(p.slug)}
                className="flex-1 rounded-full border border-destructive/30 text-destructive py-1.5"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ProductEditor product={editing} onClose={() => setEditing(null)} onSave={save} />
      )}
    </div>
  );
}

const PRESET_SIZES = ["30 ml", "50 ml", "100 ml", "150 ml", "200 ml", "250 ml", "100 g", "200 g"];

function ProductEditor({
  product,
  onClose,
  onSave,
}: {
  product: Product;
  onClose: () => void;
  onSave: (p: Product) => void;
}) {
  const { categories } = useContent();
  const [p, setP] = useState<Product>(product);
  const [hasVariants, setHasVariants] = useState(product.sizes.length > 0);
  const [customSize, setCustomSize] = useState("");
  const update = <K extends keyof Product>(k: K, v: Product[K]) =>
    setP((prev) => ({ ...prev, [k]: v }));

  const addSize = (raw: string) => {
    const val = raw.trim();
    if (val && !p.sizes.some((s) => s.label === val)) {
      update("sizes", [...p.sizes, { label: val, price: p.price || 0 }]);
    }
  };

  const updateSizePrice = (i: number, price: number) =>
    update(
      "sizes",
      p.sizes.map((s, j) => (j === i ? { ...s, price } : s)),
    );

  const toggleVariants = (on: boolean) => {
    setHasVariants(on);
    if (!on) update("sizes", []);
  };

  const onImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update("image", String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-background p-8 shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-secondary"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <h2 className="font-serif text-2xl">{product.name ? "Edit product" : "Add product"}</h2>
        <p className="text-xs text-muted-foreground">All fields can be edited freely.</p>

        <div className="mt-6 grid gap-5 md:grid-cols-[180px_1fr]">
          <div>
            <label className="eyebrow">Image</label>
            <div className="mt-2 aspect-square w-full overflow-hidden rounded-md border border-border bg-cream flex items-center justify-center">
              {p.image ? (
                <img src={p.image} alt="preview" className="h-full w-full object-contain" />
              ) : (
                <span className="text-xs text-muted-foreground">Replaceable placeholder</span>
              )}
            </div>
            <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border py-2 text-xs uppercase tracking-widest">
              <Upload size={12} /> Upload image
              <input type="file" accept="image/*" className="hidden" onChange={onImageChange} />
            </label>
          </div>

          <div className="space-y-3">
            <Field label="Product name">
              <input
                className={inputCls}
                value={p.name}
                onChange={(e) => update("name", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <select
                  className={inputCls}
                  value={p.category}
                  onChange={(e) => {
                    const c = e.target.value;
                    update("category", c);
                    const match = categories.find((x) => x.id === c);
                    if (match) update("categoryLabel", match.label);
                  }}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Base price (EGP)">
                <input
                  type="number"
                  className={inputCls}
                  value={p.price}
                  onChange={(e) => update("price", Number(e.target.value))}
                />
              </Field>
            </div>

            <Field label="Sizes">
              <div className="space-y-3 rounded-md border border-border p-3">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hasVariants}
                    onChange={(e) => toggleVariants(e.target.checked)}
                  />
                  This product has size variants
                </label>

                {!hasVariants ? (
                  <p className="text-xs text-muted-foreground">
                    No size variants — customers add this product without choosing a size.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-2 rounded-md border border-border bg-background p-2">
                      {p.sizes.length === 0 && (
                        <span className="block px-1 text-xs text-muted-foreground">
                          No sizes added yet — pick from the list or add a custom one below.
                        </span>
                      )}
                      {p.sizes.map((s, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 rounded-md bg-secondary px-3 py-2 text-xs"
                        >
                          <span className="min-w-[70px] font-medium">{s.label}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-muted-foreground">EGP</span>
                            <input
                              type="number"
                              value={s.price}
                              onChange={(e) => updateSizePrice(i, Number(e.target.value))}
                              className="w-24 rounded-md border border-border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-foreground/30"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              update(
                                "sizes",
                                p.sizes.filter((_, j) => j !== i),
                              )
                            }
                            className="ml-auto text-muted-foreground hover:text-foreground"
                            aria-label={`Remove ${s.label}`}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <span className="mb-1 block text-xs text-muted-foreground">
                          Add a preset size
                        </span>
                        <select
                          className={inputCls}
                          value=""
                          onChange={(e) => {
                            addSize(e.target.value);
                            e.target.value = "";
                          }}
                        >
                          <option value="">Choose a size…</option>
                          {PRESET_SIZES.filter((s) => !p.sizes.some((ps) => ps.label === s)).map(
                            (s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                      <div>
                        <span className="mb-1 block text-xs text-muted-foreground">
                          Add a custom size
                        </span>
                        <div className="flex gap-2">
                          <input
                            className={inputCls}
                            value={customSize}
                            placeholder="e.g. 500 ml, S, Large"
                            onChange={(e) => setCustomSize(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addSize(customSize);
                                setCustomSize("");
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="shrink-0 rounded-full border border-border px-3 py-2 text-xs uppercase tracking-widest"
                            onClick={() => {
                              addSize(customSize);
                              setCustomSize("");
                            }}
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Field>
            <Field label="Short description">
              <input
                className={inputCls}
                value={p.short}
                onChange={(e) => update("short", e.target.value)}
              />
            </Field>
            <Field label="Full description">
              <textarea
                className={`${inputCls} min-h-[90px]`}
                value={p.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </Field>
            <Field label="Benefits (one per line)">
              <textarea
                className={`${inputCls} min-h-[90px]`}
                value={p.benefits.join("\n")}
                onChange={(e) =>
                  update(
                    "benefits",
                    e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
              />
            </Field>
            <Field label="How to use">
              <textarea
                className={`${inputCls} min-h-[70px]`}
                value={p.howToUse}
                onChange={(e) => update("howToUse", e.target.value)}
              />
            </Field>
            <Field label="Ingredients (comma separated)">
              <textarea
                className={`${inputCls} min-h-[60px]`}
                value={p.ingredients.join(", ")}
                onChange={(e) =>
                  update(
                    "ingredients",
                    e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
              />
            </Field>
            <Field label="Suitable for">
              <input
                className={inputCls}
                value={p.suitableFor}
                onChange={(e) => update("suitableFor", e.target.value)}
              />
            </Field>
            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={p.inStock}
                  onChange={(e) => update("inStock", e.target.checked)}
                />
                In stock
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!p.featured}
                  onChange={(e) => update("featured", e.target.checked)}
                />
                Featured product
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!p.bestseller}
                  onChange={(e) => update("bestseller", e.target.checked)}
                />
                Bestseller
              </label>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-widest"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(p)}
            className="rounded-full bg-foreground px-5 py-2 text-xs uppercase tracking-widest text-background"
          >
            Save product
          </button>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-foreground/30";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="eyebrow">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function CategoriesAdmin() {
  const { categories, upsertCategory, removeCategory, products } = useContent();
  const [editing, setEditing] = useState<CategoryInfo | null>(null);
  const [isNew, setIsNew] = useState(false);

  const startAdd = () => {
    setIsNew(true);
    setEditing({ id: "", label: "", description: "", image: "" });
  };
  const startEdit = (c: CategoryInfo) => {
    setIsNew(false);
    setEditing(c);
  };
  const close = () => {
    setEditing(null);
    setIsNew(false);
  };

  const onDelete = (c: CategoryInfo) => {
    const count = products.filter((p) => p.category === c.id).length;
    if (count > 0) {
      alert(
        `"${c.label}" still has ${count} product${count === 1 ? "" : "s"}. Reassign them before deleting.`,
      );
      return;
    }
    if (confirm(`Delete category "${c.label}"?`)) removeCategory(c.id);
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl">Categories</h1>
          <p className="text-sm text-muted-foreground">
            Edit the collections shown on the homepage slider and shop filters.
          </p>
        </div>
        <button
          onClick={startAdd}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-[0.18em] text-background"
        >
          <Plus size={14} /> Add Category
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.id} className="rounded-md border border-border bg-background p-4">
            <div className="aspect-[4/5] w-full overflow-hidden rounded-md bg-cream">
              {c.image ? (
                <img src={c.image} alt={c.label} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                  No image
                </div>
              )}
            </div>
            <div className="mt-3">
              <span className="eyebrow">{c.id}</span>
              <h3 className="mt-1 font-serif text-lg leading-snug">{c.label}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.description}</p>
            </div>
            <div className="mt-3 flex gap-2 text-xs">
              <button
                onClick={() => startEdit(c)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-border py-1.5"
              >
                <Pencil size={12} /> Edit
              </button>
              <button
                onClick={() => onDelete(c)}
                className="flex-1 rounded-full border border-destructive/30 py-1.5 text-destructive"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <CategoryEditor
          category={editing}
          isNew={isNew}
          existingIds={categories.map((c) => c.id)}
          onClose={close}
          onSave={(c) => {
            upsertCategory(c);
            close();
            toast.success("Category saved");
          }}
        />
      )}
    </div>
  );
}

function CategoryEditor({
  category,
  isNew,
  existingIds,
  onClose,
  onSave,
}: {
  category: CategoryInfo;
  isNew: boolean;
  existingIds: string[];
  onClose: () => void;
  onSave: (c: CategoryInfo) => void;
}) {
  const [c, setC] = useState<CategoryInfo>(category);
  const update = <K extends keyof CategoryInfo>(k: K, v: CategoryInfo[K]) =>
    setC((prev) => ({ ...prev, [k]: v }));

  const onImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update("image", String(reader.result));
    reader.readAsDataURL(file);
  };

  const slugify = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleSave = () => {
    const id = isNew ? slugify(c.id || c.label) : c.id;
    if (!c.label.trim()) {
      alert("Label is required.");
      return;
    }
    if (isNew) {
      if (!id) {
        alert("A valid id/slug is required.");
        return;
      }
      if (existingIds.includes(id)) {
        alert(`Category id "${id}" already exists.`);
        return;
      }
    }
    onSave({ ...c, id });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-background p-8 shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-secondary"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <h2 className="font-serif text-2xl">{isNew ? "New category" : "Edit category"}</h2>

        <div className="mt-6 grid gap-5 md:grid-cols-[180px_1fr]">
          <div>
            <label className="eyebrow">Image</label>
            <div className="mt-2 aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-cream flex items-center justify-center">
              {c.image ? (
                <img src={c.image} alt="preview" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-muted-foreground">No image</span>
              )}
            </div>
            <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border py-2 text-xs uppercase tracking-widest">
              <Upload size={12} /> Upload
              <input type="file" accept="image/*" className="hidden" onChange={onImageChange} />
            </label>
          </div>
          <div className="space-y-3">
            <Field label="Label">
              <input
                className={inputCls}
                value={c.label}
                onChange={(e) => update("label", e.target.value)}
              />
            </Field>
            {isNew ? (
              <Field label="Id / slug (used in URLs)">
                <input
                  className={inputCls}
                  value={c.id}
                  placeholder="auto-generated from label if left blank"
                  onChange={(e) => update("id", e.target.value)}
                />
              </Field>
            ) : (
              <Field label="Id (fixed)">
                <input className={`${inputCls} opacity-60`} value={c.id} readOnly />
              </Field>
            )}
            <Field label="Description">
              <textarea
                className={`${inputCls} min-h-[100px]`}
                value={c.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </Field>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-widest"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="rounded-full bg-foreground px-6 py-2 text-xs uppercase tracking-widest text-background"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function ReviewsAdmin() {
  const { reviews, upsertReview, removeReview } = useContent();
  const [editing, setEditing] = useState<Review | null>(null);

  const blank: Review = { id: `rev-${Date.now()}`, name: "", rating: 5, text: "" };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl">Reviews</h1>
          <p className="text-sm text-muted-foreground">
            {reviews.length} testimonials shown on the homepage.
          </p>
        </div>
        <button
          onClick={() => setEditing(blank)}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-[0.18em] text-background"
        >
          <Plus size={14} /> Add Review
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((r) => (
          <div key={r.id} className="rounded-md border border-border bg-background p-5">
            <div className="flex gap-0.5" style={{ color: "var(--gold)" }}>
              {Array.from({ length: r.rating }).map((_, i) => (
                <span key={i}>★</span>
              ))}
            </div>
            <blockquote className="mt-3 font-serif text-lg leading-snug">“{r.text}”</blockquote>
            <figcaption className="mt-3 text-sm text-muted-foreground">— {r.name}</figcaption>
            <div className="mt-4 flex gap-2 text-xs">
              <button
                onClick={() => setEditing(r)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-border py-1.5"
              >
                <Pencil size={12} /> Edit
              </button>
              <button
                onClick={() => confirm(`Delete review by "${r.name}"?`) && removeReview(r.id)}
                className="flex-1 rounded-full border border-destructive/30 text-destructive py-1.5"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ReviewEditor
          review={editing}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            upsertReview(r);
            setEditing(null);
            toast.success("Review saved");
          }}
        />
      )}
    </div>
  );
}

function ReviewEditor({
  review,
  onClose,
  onSave,
}: {
  review: Review;
  onClose: () => void;
  onSave: (r: Review) => void;
}) {
  const [r, setR] = useState<Review>(review);
  const update = <K extends keyof Review>(k: K, v: Review[K]) =>
    setR((prev) => ({ ...prev, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="relative w-full max-w-lg rounded-lg bg-background p-8 shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-secondary"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <h2 className="font-serif text-2xl">{review.name ? "Edit review" : "New review"}</h2>

        <div className="mt-6 space-y-3">
          <Field label="Customer name">
            <input
              className={inputCls}
              value={r.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </Field>
          <Field label="Rating">
            <div className="flex gap-1 text-2xl" style={{ color: "var(--gold)" }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => update("rating", n)}
                  className={n <= r.rating ? "opacity-100" : "opacity-25"}
                >
                  ★
                </button>
              ))}
            </div>
          </Field>
          <Field label="Review text">
            <textarea
              className={`${inputCls} min-h-[120px]`}
              value={r.text}
              onChange={(e) => update("text", e.target.value)}
            />
          </Field>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-widest"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!r.name.trim() || !r.text.trim()) {
                alert("Name and review text are required.");
                return;
              }
              onSave(r);
            }}
            className="rounded-full bg-foreground px-6 py-2 text-xs uppercase tracking-widest text-background"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function MessagesAdmin() {
  const { messages, markMessageRead, removeMessage } = useContent();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl">Messages</h1>
        <p className="text-sm text-muted-foreground">
          {messages.length} contact submission{messages.length === 1 ? "" : "s"}.
        </p>
      </header>

      {messages.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-background p-16 text-center text-sm text-muted-foreground">
          No messages yet. Submissions from the contact form will appear here.
        </div>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li
              key={m.id}
              className={`rounded-md border bg-background p-5 ${
                m.read ? "border-border" : "border-foreground/40"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{m.name}</h3>
                    {!m.read && (
                      <span className="rounded-full bg-foreground px-2 py-0.5 text-[0.6rem] uppercase tracking-widest text-background">
                        New
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    <a href={telLink(m.phone)} className="hover:underline">
                      {m.phone}
                    </a>
                    {m.email && (
                      <>
                        {" · "}
                        <a href={mailLink(m.email)} className="hover:underline">
                          {m.email}
                        </a>
                      </>
                    )}
                    {" · "}
                    {timeAgo(m.createdAt)}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  {!m.read && (
                    <button
                      onClick={() => markMessageRead(m.id)}
                      className="rounded-full border border-border px-3 py-1.5"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    onClick={() =>
                      confirm(`Delete message from "${m.name}"?`) && removeMessage(m.id)
                    }
                    className="rounded-full border border-destructive/30 px-3 py-1.5 text-destructive"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-foreground/90">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ============================ Bundles admin =================================
// Additive feature: manage product bundles (list + create/edit). Images upload
// inline as data: URLs (validated jpg/png/webp, max 5MB) — same durable pattern
// as products, never the local filesystem.
const BUNDLE_IMG_TYPES = ["image/jpeg", "image/png", "image/webp"];

function BundlesAdmin() {
  const { adminBundles, refreshAdminBundles, upsertBundle, removeBundle, reorderBundles } =
    useBundles();
  const price = usePrice();
  const [editing, setEditing] = useState<Bundle | null>(null);

  useEffect(() => {
    refreshAdminBundles();
  }, [refreshAdminBundles]);

  const list = adminBundles ?? [];

  const blank = (): Bundle => ({
    id: globalThis.crypto?.randomUUID?.() ?? `bundle-${Date.now()}`,
    name: "",
    description: "",
    image: "",
    originalPrice: 0,
    bundlePrice: 0,
    status: "draft",
    displayOrder: list.length,
    createdAt: Date.now(),
    products: [],
  });

  const move = (index: number, dir: -1 | 1) => {
    const next = [...list];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    reorderBundles(next);
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl">Bundles</h1>
          <p className="text-sm text-muted-foreground">
            {list.length} bundle(s). Active bundles appear on the storefront.
          </p>
        </div>
        <button
          onClick={() => setEditing(blank())}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-[0.18em] text-background"
        >
          <Plus size={14} /> New bundle
        </button>
      </header>

      {adminBundles === null ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading bundles…</p>
      ) : list.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No bundles yet. Click “New bundle” to create your first one.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-left text-xs uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Bundle</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((b, i) => (
                <tr key={b.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {b.image ? (
                        <img
                          src={b.image}
                          alt={b.name}
                          className="h-10 w-10 rounded object-cover bg-secondary"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded bg-cream" />
                      )}
                      <span className="font-medium">{b.name || "Untitled"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[0.6rem] uppercase tracking-widest ${
                        b.status === "active"
                          ? "bg-foreground text-background"
                          : "bg-secondary text-foreground/70"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{b.products.length}</td>
                  <td className="px-4 py-3 font-serif">{price(b.bundlePrice)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => move(i, -1)}
                        disabled={i === 0}
                        className="rounded border border-border p-1 disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        onClick={() => move(i, 1)}
                        disabled={i === list.length - 1}
                        className="rounded border border-border p-1 disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown size={14} />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(b.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2 text-xs">
                      {/* added: toggle visibility (active ⇄ draft) directly from the list */}
                      <button
                        onClick={() =>
                          upsertBundle({
                            ...b,
                            status: b.status === "active" ? "draft" : "active",
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5"
                        aria-label={b.status === "active" ? "Set to draft" : "Set active"}
                      >
                        {b.status === "active" ? <EyeOff size={12} /> : <Eye size={12} />}
                        {b.status === "active" ? "Hide" : "Activate"}
                      </button>
                      <button
                        onClick={() => setEditing(b)}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        onClick={() =>
                          confirm(`Delete ${b.name || "this bundle"}?`) && removeBundle(b.id)
                        }
                        className="rounded-full border border-destructive/30 px-3 py-1.5 text-destructive"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <BundleEditor
          bundle={editing}
          onClose={() => setEditing(null)}
          onSave={(b) => {
            upsertBundle(b);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "product"
  );
}

function BundleEditor({
  bundle,
  onClose,
  onSave,
}: {
  bundle: Bundle;
  onClose: () => void;
  onSave: (b: Bundle) => void;
}) {
  const { products, categories, upsertProduct } = useContent();
  const price = usePrice();
  const [b, setB] = useState<Bundle>(bundle);
  const [query, setQuery] = useState("");
  const [showNew, setShowNew] = useState(false);
  // Inline new-product mini-form state.
  const [np, setNp] = useState({
    name: "",
    price: 0,
    category: categories[0]?.id ?? "skin",
    image: "",
  });

  const set = <K extends keyof Bundle>(k: K, v: Bundle[K]) => setB((prev) => ({ ...prev, [k]: v }));

  const onImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!BUNDLE_IMG_TYPES.includes(file.type)) {
      toast.error("Image must be a JPG, PNG or WEBP file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5MB or smaller");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set("image", String(reader.result));
    reader.readAsDataURL(file);
  };

  const onNewImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!BUNDLE_IMG_TYPES.includes(file.type)) {
      toast.error("Image must be a JPG, PNG or WEBP file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5MB or smaller");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setNp((d) => ({ ...d, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const addToBundle = (item: BundleItem) =>
    setB((prev) =>
      prev.products.some((p) => p.productSlug === item.productSlug)
        ? prev
        : { ...prev, products: [...prev.products, item] },
    );

  const toggleProduct = (slug: string) => {
    const existing = b.products.find((p) => p.productSlug === slug);
    if (existing) {
      set(
        "products",
        b.products.filter((p) => p.productSlug !== slug),
      );
      return;
    }
    const p = products.find((x) => x.slug === slug);
    if (p) addToBundle({ productSlug: p.slug, name: p.name, image: p.image, price: p.price });
  };

  const createInlineProduct = () => {
    if (!np.name.trim()) {
      toast.error("Enter a product name");
      return;
    }
    const slug = `${slugify(np.name)}-${Date.now().toString(36)}`;
    const cat = categories.find((c) => c.id === np.category);
    const product: Product = {
      slug,
      name: np.name.trim(),
      category: np.category,
      categoryLabel: cat?.label ?? "",
      price: np.price,
      image: np.image,
      short: "",
      description: "",
      benefits: [],
      ingredients: [],
      howToUse: "",
      suitableFor: "",
      sizes: [],
      inStock: true,
    };
    upsertProduct(product); // creates the product on the fly (provider + DB)
    addToBundle({
      productSlug: slug,
      name: product.name,
      image: product.image,
      price: product.price,
    });
    setNp({ name: "", price: 0, category: categories[0]?.id ?? "skin", image: "" });
    setShowNew(false);
    toast.success(`${product.name} created and added`);
  };

  const filtered = products.filter(
    (p) => !query || p.name.toLowerCase().includes(query.toLowerCase()),
  );
  const canSave = b.name.trim().length > 0;
  const savings = b.originalPrice - b.bundlePrice;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-background p-8 shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-secondary"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <h2 className="font-serif text-2xl">{bundle.name ? "Edit bundle" : "New bundle"}</h2>
        <p className="text-xs text-muted-foreground">
          Set the details, pick products, then save. Only “active” bundles show on the storefront.
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-[180px_1fr]">
          <div>
            <label className="eyebrow">Image</label>
            <div className="mt-2 aspect-square w-full overflow-hidden rounded-md border border-border bg-cream flex items-center justify-center">
              {b.image ? (
                <img src={b.image} alt="preview" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-muted-foreground">No image</span>
              )}
            </div>
            <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border py-2 text-xs uppercase tracking-widest">
              <Upload size={12} /> Upload
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={onImageChange}
              />
            </label>
            <p className="mt-2 text-[0.65rem] text-muted-foreground">JPG, PNG or WEBP · max 5MB</p>
          </div>

          <div className="space-y-3">
            <Field label="Name">
              <input
                className={inputCls}
                value={b.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>
            <Field label="Description">
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={b.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Original price">
                <input
                  type="number"
                  className={inputCls}
                  value={b.originalPrice}
                  onChange={(e) => set("originalPrice", Number(e.target.value))}
                />
              </Field>
              <Field label="Bundle price">
                <input
                  type="number"
                  className={inputCls}
                  value={b.bundlePrice}
                  onChange={(e) => set("bundlePrice", Number(e.target.value))}
                />
              </Field>
            </div>
            {savings > 0 && (
              <p className="text-xs text-muted-foreground">
                Customers save {price(savings)} versus buying separately.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status">
                <select
                  className={inputCls}
                  value={b.status}
                  onChange={(e) => set("status", e.target.value as Bundle["status"])}
                >
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                </select>
              </Field>
              <Field label="Display order">
                <input
                  type="number"
                  className={inputCls}
                  value={b.displayOrder}
                  onChange={(e) => set("displayOrder", Number(e.target.value))}
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Product selector */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <label className="eyebrow">Products in this bundle ({b.products.length})</label>
            <button
              onClick={() => setShowNew((v) => !v)}
              className="inline-flex items-center gap-1 text-xs text-foreground/80 underline-offset-4 hover:underline"
            >
              <Plus size={12} /> Add new product
            </button>
          </div>

          {b.products.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {b.products.map((p) => (
                <span
                  key={p.productSlug}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs"
                >
                  {p.name}
                  <button
                    onClick={() => toggleProduct(p.productSlug)}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${p.name}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          {showNew && (
            <div className="mt-3 rounded-md border border-border bg-secondary/40 p-4">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                New product
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Name">
                  <input
                    className={inputCls}
                    value={np.name}
                    onChange={(e) => setNp({ ...np, name: e.target.value })}
                  />
                </Field>
                <Field label="Price">
                  <input
                    type="number"
                    className={inputCls}
                    value={np.price}
                    onChange={(e) => setNp({ ...np, price: Number(e.target.value) })}
                  />
                </Field>
                <Field label="Category">
                  <select
                    className={inputCls}
                    value={np.category}
                    onChange={(e) => setNp({ ...np, category: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Image">
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border py-2 text-xs uppercase tracking-widest">
                    <Upload size={12} /> {np.image ? "Change" : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={onNewImageChange}
                    />
                  </label>
                </Field>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={createInlineProduct}
                  className="rounded-full bg-foreground px-4 py-1.5 text-xs uppercase tracking-widest text-background"
                >
                  Create &amp; add
                </button>
                <button
                  onClick={() => setShowNew(false)}
                  className="rounded-full border border-border px-4 py-1.5 text-xs uppercase tracking-widest"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="relative mt-3">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all products"
              className="w-full rounded-full border border-border bg-background py-2 pl-8 pr-4 text-sm"
            />
          </div>
          <div className="mt-3 max-h-56 space-y-1 overflow-y-auto rounded-md border border-border p-2">
            {filtered.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                No products found.
              </p>
            ) : (
              filtered.map((p) => {
                const selected = b.products.some((x) => x.productSlug === p.slug);
                return (
                  <button
                    key={p.slug}
                    onClick={() => toggleProduct(p.slug)}
                    className={`flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm transition ${
                      selected ? "bg-secondary" : "hover:bg-secondary/60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={selected}
                      className="pointer-events-none"
                    />
                    {p.image ? (
                      <img
                        src={p.image}
                        alt=""
                        className="h-8 w-8 rounded object-cover bg-secondary"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded bg-cream" />
                    )}
                    <span className="flex-1">{p.name}</span>
                    <span className="text-xs text-muted-foreground">{p.categoryLabel}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2">
          <button
            onClick={() => onSave(b)}
            disabled={!canSave}
            className="rounded-full bg-foreground px-6 py-2 text-xs uppercase tracking-widest text-background disabled:opacity-40"
          >
            Save bundle
          </button>
          <button
            onClick={onClose}
            className="rounded-full border border-border px-6 py-2 text-xs uppercase tracking-widest"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingsPanel() {
  const tabs = [
    { id: "site", label: "Site Info", Icon: Building2 },
    { id: "homepage", label: "Homepage", Icon: LayoutGrid },
    { id: "contact", label: "Contact & Social", Icon: PhoneCall },
    { id: "currency", label: "Currency", Icon: Coins },
  ] as const;
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("site");

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-serif text-3xl">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure your storefront identity, contact channels and currencies.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm transition ${
              tab === t.id
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <t.Icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "site" && <SiteInfoSettings />}
      {tab === "homepage" && <HomepageSettings />}
      {tab === "contact" && <ContactSettings />}
      {tab === "currency" && <CurrencySettings />}
    </div>
  );
}

function HomepageSettings() {
  const subTabs = [
    { id: "hero", label: "Hero Slider" },
    { id: "why", label: "Why Zeina" },
    { id: "cta", label: "CTA Strip" },
    { id: "sections", label: "Sections" },
    { id: "bundle", label: "Bundle Section" }, // added: bundle section settings
  ] as const;
  const [sub, setSub] = useState<(typeof subTabs)[number]["id"]>("hero");

  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-serif text-xl">Homepage content</h2>
        <p className="text-sm text-muted-foreground">
          Edit the slides and sections shown on the storefront homepage.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-widest transition ${
              sub === t.id
                ? "border-foreground bg-foreground text-background"
                : "border-border text-foreground/70 hover:border-foreground/40"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === "hero" && <HeroSlidesSettings />}
      {sub === "why" && <WhyCardsSettings />}
      {sub === "cta" && <CtaSettings />}
      {sub === "sections" && <SectionToggleSettings />}
      {sub === "bundle" && <BundleSectionSettings />}
    </section>
  );
}

// added: Feature 4 — homepage bundle section visibility toggle + editable title.
// Both persist to the durable `site_settings` table (read on every SSR request).
function BundleSectionSettings() {
  const { showBundles, bundlesTitle, updateBundleSettings } = useBundles();

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-serif text-xl">Bundle section</h2>
        <p className="text-sm text-muted-foreground">
          Control the bundle block shown on the homepage. When hidden, it leaves no empty space.
        </p>
      </div>

      <label className="flex items-center justify-between rounded-md border border-border bg-background px-4 py-3">
        <span className="text-sm">Show bundles section on homepage</span>
        <input
          type="checkbox"
          checked={showBundles}
          onChange={(e) => updateBundleSettings({ showBundles: e.target.checked })}
          className="h-4 w-4"
        />
      </label>

      <Field label="Bundle section title">
        <input
          className={inputCls}
          value={bundlesTitle}
          onChange={(e) => updateBundleSettings({ bundlesTitle: e.target.value })}
          placeholder="Shop Our Bundles"
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        The homepage shows your first active bundle here, with a link to the full bundles page.
      </p>
    </section>
  );
}

function HeroSlidesSettings() {
  const { content, upsertHeroSlide, removeHeroSlide } = useHomepage();
  const slides = content.heroSlides;

  const addSlide = () =>
    upsertHeroSlide({
      id: `hero-${Date.now()}`,
      image: "",
      eyebrow: "",
      title: "New slide",
      subtitle: "",
      ctaLabel: "Shop Now",
      ctaLink: "/shop",
      secondaryLabel: "",
      secondaryLink: "/shop",
    });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{slides.length} slide(s) in the carousel.</p>
        <button
          onClick={addSlide}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-[0.18em] text-background"
        >
          <Plus size={14} /> Add Slide
        </button>
      </div>

      <div className="space-y-5">
        {slides.map((s, i) => (
          <HeroSlideRow
            key={s.id}
            index={i}
            slide={s}
            onChange={upsertHeroSlide}
            onRemove={() =>
              slides.length > 1
                ? confirm("Delete this slide?") && removeHeroSlide(s.id)
                : alert("Keep at least one slide.")
            }
          />
        ))}
      </div>
    </div>
  );
}

function HeroSlideRow({
  index,
  slide,
  onChange,
  onRemove,
}: {
  index: number;
  slide: HeroSlide;
  onChange: (s: HeroSlide) => void;
  onRemove: () => void;
}) {
  const set = <K extends keyof HeroSlide>(k: K, v: HeroSlide[K]) => onChange({ ...slide, [k]: v });
  const onImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set("image", String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="rounded-md border border-border bg-background p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="eyebrow">Slide {index + 1}</span>
        <button
          onClick={onRemove}
          className="rounded-full border border-destructive/30 px-3 py-1 text-xs text-destructive"
        >
          Delete
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-[200px_1fr]">
        <div>
          <div className="aspect-[5/4] w-full overflow-hidden rounded-md border border-border bg-cream flex items-center justify-center">
            {slide.image ? (
              <img src={slide.image} alt="preview" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs text-muted-foreground">No image</span>
            )}
          </div>
          <label className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border py-2 text-xs uppercase tracking-widest">
            <Upload size={12} /> Upload
            <input type="file" accept="image/*" className="hidden" onChange={onImageChange} />
          </label>
        </div>
        <div className="space-y-3">
          <Field label="Eyebrow">
            <input
              className={inputCls}
              value={slide.eyebrow}
              onChange={(e) => set("eyebrow", e.target.value)}
            />
          </Field>
          <Field label="Title">
            <input
              className={inputCls}
              value={slide.title}
              onChange={(e) => set("title", e.target.value)}
            />
          </Field>
          <Field label="Subtitle">
            <textarea
              className={`${inputCls} min-h-[70px]`}
              value={slide.subtitle}
              onChange={(e) => set("subtitle", e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Primary button text">
              <input
                className={inputCls}
                value={slide.ctaLabel}
                onChange={(e) => set("ctaLabel", e.target.value)}
              />
            </Field>
            <Field label="Primary button link">
              <input
                className={inputCls}
                value={slide.ctaLink}
                onChange={(e) => set("ctaLink", e.target.value)}
              />
            </Field>
            <Field label="Secondary button text">
              <input
                className={inputCls}
                value={slide.secondaryLabel}
                onChange={(e) => set("secondaryLabel", e.target.value)}
              />
            </Field>
            <Field label="Secondary button link">
              <input
                className={inputCls}
                value={slide.secondaryLink}
                onChange={(e) => set("secondaryLink", e.target.value)}
              />
            </Field>
          </div>
        </div>
      </div>
    </div>
  );
}

function WhyCardsSettings() {
  const { content, upsertWhyCard, removeWhyCard } = useHomepage();
  const cards = content.whyCards;

  const addCard = () =>
    upsertWhyCard({
      id: `why-${Date.now()}`,
      icon: WHY_ICON_NAMES[0],
      title: "New reason",
      text: "",
    });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{cards.length} feature card(s).</p>
        <button
          onClick={addCard}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-[0.18em] text-background"
        >
          <Plus size={14} /> Add Card
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((card) => {
          const Icon = WHY_ICONS[card.icon] ?? WHY_ICONS[WHY_ICON_NAMES[0]];
          return (
            <div key={card.id} className="rounded-md border border-border bg-background p-5">
              <div className="mb-3 flex items-center justify-between">
                <Icon className="text-taupe" size={20} />
                <button
                  onClick={() =>
                    cards.length > 1
                      ? confirm("Delete this card?") && removeWhyCard(card.id)
                      : alert("Keep at least one card.")
                  }
                  className="rounded-full border border-destructive/30 px-3 py-1 text-xs text-destructive"
                >
                  Delete
                </button>
              </div>
              <div className="space-y-3">
                <Field label="Icon">
                  <select
                    className={inputCls}
                    value={card.icon}
                    onChange={(e) => upsertWhyCard({ ...card, icon: e.target.value })}
                  >
                    {WHY_ICON_NAMES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Title">
                  <input
                    className={inputCls}
                    value={card.title}
                    onChange={(e) => upsertWhyCard({ ...card, title: e.target.value })}
                  />
                </Field>
                <Field label="Text">
                  <textarea
                    className={`${inputCls} min-h-[60px]`}
                    value={card.text}
                    onChange={(e) => upsertWhyCard({ ...card, text: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CtaSettings() {
  const { content, updateCta } = useHomepage();
  const cta = content.cta;

  return (
    <div className="max-w-2xl space-y-3">
      <Field label="Heading">
        <input
          className={inputCls}
          value={cta.heading}
          onChange={(e) => updateCta({ heading: e.target.value })}
        />
      </Field>
      <Field label="Text">
        <textarea
          className={`${inputCls} min-h-[70px]`}
          value={cta.text}
          onChange={(e) => updateCta({ text: e.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Primary button text">
          <input
            className={inputCls}
            value={cta.primaryLabel}
            onChange={(e) => updateCta({ primaryLabel: e.target.value })}
          />
        </Field>
        <Field label="Primary button link">
          <input
            className={inputCls}
            value={cta.primaryLink}
            onChange={(e) => updateCta({ primaryLink: e.target.value })}
          />
        </Field>
        <Field label="Secondary button text">
          <input
            className={inputCls}
            value={cta.secondaryLabel}
            onChange={(e) => updateCta({ secondaryLabel: e.target.value })}
          />
        </Field>
        <Field label="Secondary button link">
          <input
            className={inputCls}
            value={cta.secondaryLink}
            onChange={(e) => updateCta({ secondaryLink: e.target.value })}
          />
        </Field>
      </div>
      <label className="mt-2 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={cta.showWhatsApp}
          onChange={(e) => updateCta({ showWhatsApp: e.target.checked })}
        />
        Show WhatsApp button
      </label>
    </div>
  );
}

function SectionToggleSettings() {
  const { content, toggleSection } = useHomepage();
  const rows: { key: keyof typeof content.sections; label: string }[] = [
    { key: "bestSellers", label: "Best Sellers" },
    { key: "categories", label: "Shop by Category" },
    { key: "whyZeina", label: "Why Zeina" },
    { key: "articles", label: "Tips & Articles" },
    { key: "reviews", label: "Reviews" },
    { key: "cta", label: "CTA Strip" },
  ];

  return (
    <div className="max-w-md space-y-2">
      <p className="text-sm text-muted-foreground">Show or hide whole sections on the homepage.</p>
      {rows.map((r) => (
        <label
          key={r.key}
          className="flex items-center justify-between rounded-md border border-border bg-background px-4 py-3 text-sm"
        >
          <span>{r.label}</span>
          <input
            type="checkbox"
            checked={content.sections[r.key]}
            onChange={(e) => toggleSection(r.key, e.target.checked)}
          />
        </label>
      ))}
    </div>
  );
}

function SiteInfoSettings() {
  const { settings, update } = useSiteSettings();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  useEffect(() => {
    setDraft(settings);
  }, [settings]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  const onLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((d) => ({ ...d, logoUrl: String(reader.result) }));
      toast.success("Logo loaded — click Save to apply");
    };
    reader.readAsDataURL(file);
  };

  const onSave = () => {
    update(draft);
    toast.success("Site identity saved");
  };
  const onReset = () => setDraft(settings);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-serif text-xl">Site identity</h2>
        <p className="text-sm text-muted-foreground">
          Used in the header, footer and browser tab title.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-[200px_1fr]">
        <div>
          <label className="eyebrow">Logo</label>
          <div className="mt-2 aspect-square w-full overflow-hidden rounded-md border border-border bg-cream flex items-center justify-center">
            {draft.logoUrl ? (
              <img src={draft.logoUrl} alt="Logo" className="h-full w-full object-contain" />
            ) : (
              <span className="text-xs text-muted-foreground">No logo</span>
            )}
          </div>
          <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border py-2 text-xs uppercase tracking-widest">
            <Upload size={12} /> Upload logo
            <input type="file" accept="image/*" className="hidden" onChange={onLogoChange} />
          </label>
          {draft.logoUrl && (
            <button
              onClick={() => setDraft((d) => ({ ...d, logoUrl: "" }))}
              className="mt-2 w-full text-xs text-destructive"
            >
              Remove logo
            </button>
          )}
        </div>

        <div className="space-y-3">
          <Field label="Site name">
            <input
              className={inputCls}
              value={draft.siteName}
              onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
            />
          </Field>
          <Field label="Tagline">
            <input
              className={inputCls}
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            />
          </Field>
          <Field label="Logo URL (optional)">
            <input
              className={inputCls}
              value={draft.logoUrl}
              onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
              placeholder="https://… or upload above"
            />
          </Field>
          <p className="text-xs text-muted-foreground">
            Click Save to apply changes across the header, footer and browser tab.
          </p>
          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={onSave}
              disabled={!dirty}
              className="rounded-full bg-foreground px-5 py-2 text-xs uppercase tracking-widest text-background disabled:opacity-40"
            >
              Save changes
            </button>
            <button
              onClick={onReset}
              disabled={!dirty}
              className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-widest disabled:opacity-40"
            >
              Discard
            </button>
            {dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactSettings() {
  const { settings, update } = useSiteSettings();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  useEffect(() => {
    setDraft(settings);
  }, [settings]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);
  const groups: { label: string; key: keyof SiteSettings; placeholder?: string }[][] = [
    [
      { label: "Phone number", key: "phone", placeholder: "+20 100 000 0000" },
      {
        label: "WhatsApp number",
        key: "whatsapp",
        placeholder: "201000000000 (international, digits only)",
      },
    ],
    [
      { label: "Email", key: "email", placeholder: "hello@brand.com" },
      { label: "Address", key: "address", placeholder: "City, Country" },
    ],
    [
      { label: "Instagram URL", key: "instagram", placeholder: "https://instagram.com/yourpage" },
      { label: "Facebook URL", key: "facebook", placeholder: "https://facebook.com/yourpage" },
    ],
    [
      { label: "TikTok URL", key: "tiktok", placeholder: "https://tiktok.com/@yourpage" },
      { label: "YouTube URL", key: "youtube", placeholder: "https://youtube.com/@yourchannel" },
    ],
  ];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-serif text-xl">Contact & social media</h2>
        <p className="text-sm text-muted-foreground">
          The phone, WhatsApp and social links appear in the footer, contact page and floating chat
          button.
        </p>
      </div>
      {groups.map((row, i) => (
        <div key={i} className="grid gap-4 md:grid-cols-2">
          {row.map((f) => (
            <Field key={f.key} label={f.label}>
              <input
                className={inputCls}
                value={draft[f.key]}
                placeholder={f.placeholder}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value } as SiteSettings)}
              />
            </Field>
          ))}
        </div>
      ))}
      <div className="rounded-md border border-dashed border-border bg-background p-4 text-xs text-muted-foreground">
        Tip: WhatsApp number should be the international number in digits only (e.g.{" "}
        <b>201000000000</b>), not a URL. The floating button and contact page will open chat using{" "}
        <code>wa.me</code>.
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            update(draft);
            toast.success("Contact details saved");
          }}
          disabled={!dirty}
          className="rounded-full bg-foreground px-5 py-2 text-xs uppercase tracking-widest text-background disabled:opacity-40"
        >
          Save changes
        </button>
        <button
          onClick={() => setDraft(settings)}
          disabled={!dirty}
          className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-widest disabled:opacity-40"
        >
          Discard
        </button>
        {dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
      </div>
    </section>
  );
}

function CurrencySettings() {
  const { currencies, active, setActiveCode, upsertCurrency, removeCurrency } = useCurrency();
  const [draft, setDraft] = useState<Currency>({
    code: "",
    symbol: "",
    rate: 1,
    position: "before",
    decimals: 2,
  });

  const addCurrency = () => {
    const code = draft.code.trim().toUpperCase();
    if (!code || !draft.symbol.trim() || !draft.rate) return;
    upsertCurrency({ ...draft, code });
    setDraft({ code: "", symbol: "", rate: 1, position: "before", decimals: 2 });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl">Currency</h2>
        <div className="text-xs text-muted-foreground">
          Active: <b className="text-foreground">{active.code}</b>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Prices are stored in USD as the base. Set conversion rates for each currency. Default is
        Egyptian Pound (EGP).
      </p>

      <div className="overflow-hidden rounded-md border border-border bg-background">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left text-xs uppercase tracking-[0.18em] text-muted-foreground">
            <tr>
              <th className="p-3">Active</th>
              <th className="p-3">Code</th>
              <th className="p-3">Symbol</th>
              <th className="p-3">Rate (per 1 USD)</th>
              <th className="p-3">Position</th>
              <th className="p-3">Decimals</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {currencies.map((c) => (
              <tr key={c.code}>
                <td className="p-3">
                  <input
                    type="radio"
                    name="active-currency"
                    checked={active.code === c.code}
                    onChange={() => setActiveCode(c.code)}
                  />
                </td>
                <td className="p-3 font-medium">{c.code}</td>
                <td className="p-3">
                  <input
                    className={inputCls}
                    value={c.symbol}
                    onChange={(e) => upsertCurrency({ ...c, symbol: e.target.value })}
                  />
                </td>
                <td className="p-3">
                  <input
                    type="number"
                    step="0.0001"
                    className={inputCls}
                    value={c.rate}
                    onChange={(e) => upsertCurrency({ ...c, rate: Number(e.target.value) || 0 })}
                  />
                </td>
                <td className="p-3">
                  <select
                    className={inputCls}
                    value={c.position ?? "before"}
                    onChange={(e) =>
                      upsertCurrency({ ...c, position: e.target.value as "before" | "after" })
                    }
                  >
                    <option value="before">Before</option>
                    <option value="after">After</option>
                  </select>
                </td>
                <td className="p-3">
                  <input
                    type="number"
                    min={0}
                    max={4}
                    className={inputCls}
                    value={c.decimals ?? 2}
                    onChange={(e) => upsertCurrency({ ...c, decimals: Number(e.target.value) })}
                  />
                </td>
                <td className="p-3">
                  <button
                    onClick={() => {
                      if (active.code === c.code) {
                        alert("Switch to another active currency before removing this one.");
                        return;
                      }
                      if (confirm(`Remove ${c.code}?`)) removeCurrency(c.code);
                    }}
                    className="text-xs text-destructive"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-md border border-dashed border-border bg-background p-5">
        <span className="eyebrow">Add new currency</span>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-5">
          <input
            placeholder="Code (e.g. KWD)"
            className={inputCls}
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value })}
          />
          <input
            placeholder="Symbol (e.g. د.ك)"
            className={inputCls}
            value={draft.symbol}
            onChange={(e) => setDraft({ ...draft, symbol: e.target.value })}
          />
          <input
            type="number"
            step="0.0001"
            placeholder="Rate per USD"
            className={inputCls}
            value={draft.rate}
            onChange={(e) => setDraft({ ...draft, rate: Number(e.target.value) })}
          />
          <select
            className={inputCls}
            value={draft.position}
            onChange={(e) => setDraft({ ...draft, position: e.target.value as "before" | "after" })}
          >
            <option value="before">Symbol before</option>
            <option value="after">Symbol after</option>
          </select>
          <button
            onClick={addCurrency}
            className="rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-widest text-background"
          >
            Add currency
          </button>
        </div>
      </div>
    </section>
  );
}

function ArticlesAdmin() {
  const { articles, upsertArticle, removeArticle } = useContent();
  const [editing, setEditing] = useState<Article | null>(null);
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => articles.filter((a) => !query || a.title.toLowerCase().includes(query.toLowerCase())),
    [articles, query],
  );

  const blank: Article = {
    slug: `article-${Date.now()}`,
    title: "",
    excerpt: "",
    image: "",
    tag: "Skin Tips",
    readTime: "3 min read",
    content: [],
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl">Articles</h1>
          <p className="text-sm text-muted-foreground">
            {articles.length} articles published on the site.
          </p>
        </div>
        <button
          onClick={() => setEditing(blank)}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs uppercase tracking-[0.18em] text-background"
        >
          <Plus size={14} /> Add Article
        </button>
      </header>

      <div className="relative max-w-sm">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search articles"
          className="w-full rounded-full border border-border bg-background py-2 pl-8 pr-4 text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((a) => (
          <div key={a.slug} className="rounded-md border border-border bg-background p-4">
            <div className="aspect-[5/4] w-full overflow-hidden rounded-md bg-cream">
              {a.image ? (
                <img src={a.image} alt={a.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                  No image
                </div>
              )}
            </div>
            <div className="mt-3">
              <span className="eyebrow">{a.tag}</span>
              <h3 className="mt-1 font-serif text-lg leading-snug">{a.title || "Untitled"}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.excerpt}</p>
            </div>
            <div className="mt-3 flex gap-2 text-xs">
              <button
                onClick={() => setEditing(a)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-border py-1.5"
              >
                <Pencil size={12} /> Edit
              </button>
              <button
                onClick={() => confirm(`Delete article "${a.title}"?`) && removeArticle(a.slug)}
                className="flex-1 rounded-full border border-destructive/30 text-destructive py-1.5"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ArticleEditor
          article={editing}
          onClose={() => setEditing(null)}
          onSave={(a) => {
            upsertArticle(a);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ArticleEditor({
  article,
  onClose,
  onSave,
}: {
  article: Article;
  onClose: () => void;
  onSave: (a: Article) => void;
}) {
  const [a, setA] = useState<Article>(article);
  const update = <K extends keyof Article>(k: K, v: Article[K]) =>
    setA((prev) => ({ ...prev, [k]: v }));

  const onImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update("image", String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-background p-8 shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-secondary"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <h2 className="font-serif text-2xl">{article.title ? "Edit article" : "New article"}</h2>

        <div className="mt-6 grid gap-5 md:grid-cols-[180px_1fr]">
          <div>
            <label className="eyebrow">Cover image</label>
            <div className="mt-2 aspect-[5/4] w-full overflow-hidden rounded-md border border-border bg-cream flex items-center justify-center">
              {a.image ? (
                <img src={a.image} alt="preview" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-muted-foreground">No image</span>
              )}
            </div>
            <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border py-2 text-xs uppercase tracking-widest">
              <Upload size={12} /> Upload
              <input type="file" accept="image/*" className="hidden" onChange={onImageChange} />
            </label>
          </div>
          <div className="space-y-3">
            <Field label="Title">
              <input
                className={inputCls}
                value={a.title}
                onChange={(e) => update("title", e.target.value)}
              />
            </Field>
            <Field label="Slug (URL)">
              <input
                className={inputCls}
                value={a.slug}
                onChange={(e) =>
                  update("slug", e.target.value.trim().toLowerCase().replace(/\s+/g, "-"))
                }
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tag">
                <input
                  className={inputCls}
                  value={a.tag}
                  onChange={(e) => update("tag", e.target.value)}
                />
              </Field>
              <Field label="Read time">
                <input
                  className={inputCls}
                  value={a.readTime ?? ""}
                  onChange={(e) => update("readTime", e.target.value)}
                  placeholder="e.g. 4 min read"
                />
              </Field>
            </div>
            <Field label="Excerpt">
              <textarea
                className={`${inputCls} min-h-[70px]`}
                value={a.excerpt}
                onChange={(e) => update("excerpt", e.target.value)}
              />
            </Field>
            <Field label="Content (one paragraph per line)">
              <textarea
                className={`${inputCls} min-h-[180px]`}
                value={a.content.join("\n\n")}
                onChange={(e) =>
                  update(
                    "content",
                    e.target.value
                      .split(/\n\s*\n/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
              />
            </Field>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-widest"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!a.title.trim() || !a.slug.trim()) {
                alert("Title and slug are required.");
                return;
              }
              onSave(a);
            }}
            className="rounded-full bg-foreground px-5 py-2 text-xs uppercase tracking-widest text-background"
          >
            Save article
          </button>
        </div>
      </div>
    </div>
  );
}
