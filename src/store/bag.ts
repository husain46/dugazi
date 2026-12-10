import { create } from "zustand";

export type BagItem = { slug: string; colour: string; size: string; qty: number };

type BagState = {
  items: BagItem[];
  add: (item: Omit<BagItem, "qty">, qty?: number) => void;
};

// Minimal bag; prompt 10 adds the drawer, remove and totals.
export const useBag = create<BagState>((set) => ({
  items: [],
  add: (item, qty = 1) =>
    set((s) => {
      const i = s.items.findIndex((x) => x.slug === item.slug && x.colour === item.colour && x.size === item.size);
      if (i === -1) return { items: [...s.items, { ...item, qty }] };
      const items = [...s.items];
      items[i] = { ...items[i], qty: items[i].qty + qty };
      return { items };
    }),
}));

export const useBagCount = () => useBag((s) => s.items.reduce((n, x) => n + x.qty, 0));
