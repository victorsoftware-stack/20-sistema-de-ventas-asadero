"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { ProductRecord, SelectedModifier } from "@/db/schema";

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  nameEs: string;
  nameEn: string;
  imageUrl: string;
  basePriceCents: number;
  unitPriceCents: number;
  quantity: number;
  modifiers: SelectedModifier[];
  notes: string;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  totalItems: number;
  subtotalCents: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    product: ProductRecord,
    quantity: number,
    modifiers: SelectedModifier[],
    notes: string
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CART_STORAGE_KEY = "biti_asadero_cart_v1";
const EMPTY_CART: CartItem[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

function notifyCartChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeCart(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === CART_STORAGE_KEY) listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getCartSnapshot(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_CART;
    return cachedParsed;
  } catch {
    return EMPTY_CART;
  }
}

function writeCartStorage(nextItems: CartItem[]) {
  const serialized = JSON.stringify(nextItems);
  cachedRaw = serialized;
  cachedParsed = nextItems;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage errors
  }
  notifyCartChange();
}

const CartContext = createContext<CartContextValue>({
  items: EMPTY_CART,
  isOpen: false,
  totalItems: 0,
  subtotalCents: 0,
  openCart: () => {},
  closeCart: () => {},
  addItem: () => {},
  updateQuantity: () => {},
  removeItem: () => {},
  clearCart: () => {},
});

function buildCartItemKey(
  productId: string,
  modifiers: SelectedModifier[],
  notes: string
): string {
  const modKey = modifiers
    .map((m) => m.id)
    .sort()
    .join(",");
  return `${productId}::${modKey}::${notes.trim().toLowerCase()}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    () => EMPTY_CART
  );
  const [isOpen, setIsOpen] = useState(false);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (
      product: ProductRecord,
      quantity: number,
      modifiers: SelectedModifier[],
      notes: string
    ) => {
      const current = getCartSnapshot();
      const key = buildCartItemKey(product.id, modifiers, notes);
      const modifierDelta = modifiers.reduce(
        (sum, m) => sum + m.priceDeltaCents,
        0
      );
      const unitPriceCents = product.priceCents + modifierDelta;

      const existing = current.find((i) => i.key === key);
      const next = existing
        ? current.map((i) =>
            i.key === key
              ? { ...i, quantity: Math.min(50, i.quantity + quantity) }
              : i
          )
        : [
            ...current,
            {
              key,
              productId: product.id,
              slug: product.slug,
              nameEs: product.nameEs,
              nameEn: product.nameEn,
              imageUrl: product.imageUrl,
              basePriceCents: product.priceCents,
              unitPriceCents,
              quantity,
              modifiers,
              notes: notes.trim(),
            },
          ];

      writeCartStorage(next);
      setIsOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    const current = getCartSnapshot();
    const next =
      quantity <= 0
        ? current.filter((i) => i.key !== key)
        : current.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(50, quantity) } : i
          );
    writeCartStorage(next);
  }, []);

  const removeItem = useCallback((key: string) => {
    const current = getCartSnapshot();
    writeCartStorage(current.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    writeCartStorage(EMPTY_CART);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotalCents = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        totalItems,
        subtotalCents,
        openCart,
        closeCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
