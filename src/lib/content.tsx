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
import {
  type Product,
  type Category,
  type CategoryInfo,
  type Review,
} from "./products";
import { authToken } from "./supabase/client";
import { getCatalog, type CatalogData } from "./api/catalog.functions";
import {
  saveProduct,
  deleteProduct,
  saveArticle,
  deleteArticle,
  saveCategory,
  deleteCategory,
  saveReview,
  deleteReview,
} from "./api/content.functions";
import { sendMessage, listMessages, markMessageRead, deleteMessage } from "./api/messages.functions";

export type { Product, Category, ProductSize, CategoryInfo, Review } from "./products";

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  tag: string;
  readTime?: string;
  content: string[];
}

export interface Message {
  id: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  createdAt: number;
  read: boolean;
}

interface ContentCtx {
  products: Product[];
  articles: Article[];
  categories: CategoryInfo[];
  reviews: Review[];
  messages: Message[];
  upsertProduct: (p: Product) => void;
  removeProduct: (slug: string) => void;
  upsertArticle: (a: Article) => void;
  removeArticle: (slug: string) => void;
  upsertCategory: (c: CategoryInfo) => void;
  removeCategory: (id: string) => void;
  upsertReview: (r: Review) => void;
  removeReview: (id: string) => void;
  addMessage: (m: Omit<Message, "id" | "createdAt" | "read">) => void;
  removeMessage: (id: string) => void;
  markMessageRead: (id: string) => void;
  /** Admin: (re)load contact messages. Requires an authenticated session. */
  refreshMessages: () => Promise<void>;
  /** Re-pull the catalog from the server (used to resync after a failed write). */
  refreshCatalog: () => Promise<void>;
}

const Ctx = createContext<ContentCtx | null>(null);

/** Wrap a persistence call: on failure, toast and resync from the server. */
function token(): string {
  return authToken() ?? "";
}

export function ContentProvider({
  initial,
  children,
}: {
  initial: CatalogData;
  children: ReactNode;
}) {
  const [products, setProducts] = useState<Product[]>(initial.products);
  const [articles, setArticles] = useState<Article[]>(initial.articles);
  const [categories, setCategories] = useState<CategoryInfo[]>(initial.categories);
  const [reviews, setReviews] = useState<Review[]>(initial.reviews);
  const [messages, setMessages] = useState<Message[]>([]);

  const refreshCatalog = useCallback(async () => {
    try {
      const c = await getCatalog();
      setProducts(c.products);
      setArticles(c.articles);
      setCategories(c.categories);
      setReviews(c.reviews);
    } catch {
      /* keep current state */
    }
  }, []);

  // Stable ref so callbacks below don't need refreshCatalog in deps.
  const resync = useRef(refreshCatalog);
  resync.current = refreshCatalog;

  const onError = useCallback((e: unknown, what: string) => {
    const msg = e instanceof Error ? e.message : String(e);
    toast.error(`Couldn't save ${what}: ${msg}`);
    resync.current();
  }, []);

  const refreshMessages = useCallback(async () => {
    const t = token();
    if (!t) return;
    try {
      setMessages(await listMessages({ data: { token: t } }));
    } catch {
      /* ignore — admin may not be authed yet */
    }
  }, []);

  const value = useMemo<ContentCtx>(
    () => ({
      products,
      articles,
      categories,
      reviews,
      messages,
      upsertProduct: (p) => {
        setProducts((prev) => {
          const idx = prev.findIndex((x) => x.slug === p.slug);
          if (idx === -1) return [p, ...prev];
          const next = [...prev];
          next[idx] = p;
          return next;
        });
        saveProduct({ data: { token: token(), product: p } }).catch((e) =>
          onError(e, "product"),
        );
      },
      removeProduct: (slug) => {
        setProducts((prev) => prev.filter((x) => x.slug !== slug));
        deleteProduct({ data: { token: token(), slug } }).catch((e) => onError(e, "product"));
      },
      upsertArticle: (a) => {
        setArticles((prev) => {
          const idx = prev.findIndex((x) => x.slug === a.slug);
          if (idx === -1) return [a, ...prev];
          const next = [...prev];
          next[idx] = a;
          return next;
        });
        saveArticle({ data: { token: token(), article: a } }).catch((e) =>
          onError(e, "article"),
        );
      },
      removeArticle: (slug) => {
        setArticles((prev) => prev.filter((x) => x.slug !== slug));
        deleteArticle({ data: { token: token(), slug } }).catch((e) => onError(e, "article"));
      },
      upsertCategory: (c) => {
        setCategories((prev) => {
          const idx = prev.findIndex((x) => x.id === c.id);
          if (idx === -1) return [...prev, c];
          const next = [...prev];
          next[idx] = c;
          return next;
        });
        saveCategory({ data: { token: token(), category: c } }).catch((e) =>
          onError(e, "category"),
        );
      },
      removeCategory: (id) => {
        setCategories((prev) => prev.filter((x) => x.id !== id));
        deleteCategory({ data: { token: token(), id } }).catch((e) => onError(e, "category"));
      },
      upsertReview: (r) => {
        setReviews((prev) => {
          const idx = prev.findIndex((x) => x.id === r.id);
          if (idx === -1) return [r, ...prev];
          const next = [...prev];
          next[idx] = r;
          return next;
        });
        saveReview({ data: { token: token(), review: r } }).catch((e) => onError(e, "review"));
      },
      removeReview: (id) => {
        setReviews((prev) => prev.filter((x) => x.id !== id));
        deleteReview({ data: { token: token(), id } }).catch((e) => onError(e, "review"));
      },
      addMessage: (m) => {
        // Public contact form. Optimistic temp entry; replaced on next refresh.
        const temp: Message = {
          ...m,
          id: `tmp-${Date.now()}`,
          createdAt: Date.now(),
          read: false,
        };
        setMessages((prev) => [temp, ...prev]);
        sendMessage({ data: { name: m.name, phone: m.phone, email: m.email, message: m.message } })
          .then((saved) =>
            setMessages((prev) => prev.map((x) => (x.id === temp.id ? saved : x))),
          )
          .catch((e) => toast.error(`Couldn't send message: ${e?.message ?? e}`));
      },
      removeMessage: (id) => {
        setMessages((prev) => prev.filter((x) => x.id !== id));
        deleteMessage({ data: { token: token(), id } }).catch((e) => onError(e, "message"));
      },
      markMessageRead: (id) => {
        setMessages((prev) => prev.map((x) => (x.id === id ? { ...x, read: true } : x)));
        markMessageRead({ data: { token: token(), id } }).catch((e) => onError(e, "message"));
      },
      refreshMessages,
      refreshCatalog,
    }),
    [products, articles, categories, reviews, messages, onError, refreshMessages, refreshCatalog],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useContent() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useContent must be used within ContentProvider");
  return ctx;
}

export function useProducts() {
  return useContent().products;
}

export function useArticles() {
  return useContent().articles;
}

export function useCategories() {
  return useContent().categories;
}

export function useReviews() {
  return useContent().reviews;
}

export function useMessages() {
  return useContent().messages;
}

export function useProduct(slug: string | undefined) {
  const products = useProducts();
  return useMemo(
    () => (slug ? products.find((p) => p.slug === slug) : undefined),
    [products, slug],
  );
}

export function useArticle(slug: string | undefined) {
  const articles = useArticles();
  return useMemo(
    () => (slug ? articles.find((a) => a.slug === slug) : undefined),
    [articles, slug],
  );
}

/** Stable getter to use inside callbacks (e.g. cart pricing). */
export function useProductLookup() {
  const products = useProducts();
  return useCallback((slug: string) => products.find((p) => p.slug === slug), [products]);
}
