import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useState, useMemo } from "react";
import { useCart } from "@/lib/cart";
import type { FileRouteTypes } from "@/routeTree.gen";
import { Logo } from "./Logo";

type NavItem = {
  to: FileRouteTypes["to"];
  label: string;
  search?: { cat: "skin" | "hair" | "body" };
  exact: boolean;
};

const nav: NavItem[] = [
  { to: "/", label: "Home", exact: true },
  { to: "/shop", label: "Shop", exact: true },
  { to: "/shop", label: "Skin Care", search: { cat: "skin" }, exact: false },
  { to: "/shop", label: "Hair Care", search: { cat: "hair" }, exact: false },
  { to: "/shop", label: "Body Care", search: { cat: "body" }, exact: false },
  { to: "/bundles", label: "Bundles", exact: true }, // added: bundles page
  { to: "/articles", label: "Tips & Articles", exact: false },
  { to: "/contact", label: "Contact", exact: true },
];

function useActiveNav() {
  const router = useRouterState();
  const pathname = router.location.pathname;
  const search = router.location.search;

  return useMemo(() => {
    const cat = (search as Record<string, unknown>)?.cat as string | undefined;

    return {
      isHome: pathname === "/",
      isShop: pathname === "/shop" && !cat,
      isSkin: pathname === "/shop" && cat === "skin",
      isHair: pathname === "/shop" && cat === "hair",
      isBody: pathname === "/shop" && cat === "body",
      isArticles: pathname === "/articles" || pathname.startsWith("/articles/"),
      isContact: pathname === "/contact",
      isProduct: pathname.startsWith("/products/"),
      isBundles: pathname === "/bundles", // added: bundles page
    };
  }, [pathname, search]);
}

export function Header() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const active = useActiveNav();

  const getActive = (n: (typeof nav)[number]) => {
    switch (n.label) {
      case "Home":
        return active.isHome;
      case "Shop":
        return active.isShop || active.isProduct;
      case "Skin Care":
        return active.isSkin;
      case "Hair Care":
        return active.isHair;
      case "Body Care":
        return active.isBody;
      case "Bundles":
        return active.isBundles;
      case "Tips & Articles":
        return active.isArticles;
      case "Contact":
        return active.isContact;
      default:
        return false;
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
      <div className="container-zeina flex h-20 items-center justify-between gap-6">
        <button
          className="md:hidden text-foreground"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>

        <Logo />

        <nav className="hidden md:flex items-center gap-7 text-[0.82rem] text-foreground/80">
          {nav.map((n) => {
            const isActive = getActive(n);
            return (
              <Link
                key={n.label}
                to={n.to}
                search={n.search}
                className={`hover:text-foreground transition-colors ${
                  isActive ? "text-foreground font-medium" : ""
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-4 text-foreground">
          <button aria-label="Search" className="hidden sm:inline-flex">
            <Search size={18} />
          </button>
          <Link to="/checkout" className="relative" aria-label="Cart">
            <ShoppingBag size={18} />
            {count > 0 && (
              <span className="absolute -right-2 -top-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-medium text-background">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-border/60 bg-background">
          <nav className="container-zeina flex flex-col py-3 text-sm">
            {nav.map((n) => {
              const isActive = getActive(n);
              return (
                <Link
                  key={n.label}
                  to={n.to}
                  search={n.search}
                  onClick={() => setOpen(false)}
                  className={`py-2 ${isActive ? "text-foreground font-medium" : "text-foreground/80"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
