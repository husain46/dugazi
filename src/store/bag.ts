import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { flushSync } from "react-dom";
import { getProduct } from "@/data/products";

export type BagItem = { slug: string; colour: string; size: string; qty: number };

export const SIZES = ["S", "M", "L", "XL", "XXL"];
export const MAX_QTY = 10;

const same = (a: Omit<BagItem, "qty">, b: Omit<BagItem, "qty">) => a.slug === b.slug && a.colour === b.colour && a.size === b.size;
const clampQty = (n: number) => Math.max(1, Math.min(MAX_QTY, Math.round(n)));

/** A saved item is kept only if its product, colour and size still exist (never shows invented stock). */
const valid = (x: unknown): x is BagItem => {
  const i = x as BagItem;
  const p = i && typeof i.slug === "string" ? getProduct(i.slug) : undefined;
  return !!p && p.colours.includes(i.colour) && SIZES.includes(i.size) && Number.isFinite(i.qty) && i.qty >= 1;
};

// localStorage can throw (Safari private mode, storage full, blocked cookies): the bag then just lives in memory.
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};

type BagState = {
  items: BagItem[];
  add: (item: Omit<BagItem, "qty">, qty?: number) => void;
  setQty: (i: number, qty: number) => void;
  /** Changes a line's size; merges into an existing line with that size. */
  setSize: (i: number, size: string) => void;
  remove: (i: number) => BagItem | undefined;
  restore: (item: BagItem, at: number) => void;
  clear: () => void;
};

/** The one bag. Persisted in localStorage (`dz-bag`); hydrated on the client by the bag drawer. */
export const useBag = create<BagState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item, qty = 1) =>
        set((s) => {
          const i = s.items.findIndex((x) => same(x, item));
          if (i === -1) return { items: [...s.items, { ...item, qty: clampQty(qty) }] };
          const items = [...s.items];
          items[i] = { ...items[i], qty: clampQty(items[i].qty + qty) };
          return { items };
        }),
      setQty: (i, qty) => set((s) => ({ items: s.items.map((x, n) => (n === i ? { ...x, qty: clampQty(qty) } : x)) })),
      setSize: (i, size) =>
        set((s) => {
          const it = s.items[i];
          if (!it || it.size === size) return s;
          const j = s.items.findIndex((x) => same(x, { ...it, size }));
          if (j === -1) return { items: s.items.map((x, n) => (n === i ? { ...x, size } : x)) };
          return { items: s.items.map((x, n) => (n === j ? { ...x, qty: clampQty(x.qty + it.qty) } : x)).filter((_, n) => n !== i) };
        }),
      remove: (i) => {
        const it = get().items[i];
        set((s) => ({ items: s.items.filter((_, n) => n !== i) }));
        return it;
      },
      restore: (item, at) =>
        set((s) => {
          if (s.items.some((x) => same(x, item))) return s;
          const items = [...s.items];
          items.splice(Math.min(at, items.length), 0, item);
          return { items };
        }),
      clear: () => set({ items: [] }),
    }),
    {
      name: "dz-bag",
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ items: s.items }),
      merge: (saved, current) => {
        const items = (saved as { items?: unknown[] } | undefined)?.items;
        return { ...current, items: Array.isArray(items) ? items.filter(valid).map((x) => ({ ...x, qty: clampQty(x.qty) })) : [] };
      },
      skipHydration: true, // server + first client render agree on an empty bag; BagDrawer rehydrates after mount
    },
  ),
);

export const useBagCount = () => useBag((s) => s.items.reduce((n, x) => n + x.qty, 0));
export const useSubtotal = () => useBag((s) => s.items.reduce((n, x) => n + (getProduct(x.slug)?.price ?? 0) * x.qty, 0));

/* ---------- overlays: one at a time ---------- */

export type Panel = "bag" | "checkout" | "search" | null;

export const usePanel = create<{ panel: Panel; open: (p: Panel) => void; close: () => void }>((set) => ({
  panel: null,
  open: (panel) => set({ panel }),
  close: () => set({ panel: null }),
}));

/** Opens search and focuses its input in the same tap, so phones raise the keyboard. */
export function openSearch() {
  flushSync(() => usePanel.getState().open("search"));
  document.getElementById("dz-search")?.focus({ preventScroll: true });
}
