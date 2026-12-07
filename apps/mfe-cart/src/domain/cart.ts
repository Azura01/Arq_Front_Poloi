import type { OrderLine, ProductRef } from '@novamarket/contracts';

/**
 * Lógica de dominio pura e inmutable (sin framework ni efectos secundarios):
 * fácil de probar y reutilizable si mañana el carrito migra a otro framework.
 */
export type CartLine = OrderLine;

export interface CartState {
  lines: CartLine[];
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
}

export const MAX_QUANTITY_PER_LINE = 99;
export const FREE_SHIPPING_FROM = 150_000;
export const SHIPPING_FEE = 9_900;

export const emptyCart = (): CartState => ({ lines: [] });

const clamp = (n: number) => Math.max(0, Math.min(MAX_QUANTITY_PER_LINE, Math.floor(n)));

export function addItem(state: CartState, product: ProductRef, quantity = 1): CartState {
  if (!Number.isFinite(quantity) || quantity <= 0) return state;
  const existing = state.lines.find((l) => l.productId === product.id);
  if (existing) {
    return setQuantity(state, product.id, existing.quantity + quantity);
  }
  return {
    lines: [
      ...state.lines,
      {
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        quantity: clamp(quantity),
      },
    ],
  };
}

export function setQuantity(state: CartState, productId: string, quantity: number): CartState {
  const q = clamp(quantity);
  if (q === 0) return removeItem(state, productId);
  return {
    lines: state.lines.map((l) => (l.productId === productId ? { ...l, quantity: q } : l)),
  };
}

export function removeItem(state: CartState, productId: string): CartState {
  return { lines: state.lines.filter((l) => l.productId !== productId) };
}

export function computeTotals(state: CartState): CartTotals {
  const itemCount = state.lines.reduce((acc, l) => acc + l.quantity, 0);
  const subtotal = state.lines.reduce((acc, l) => acc + l.unitPrice * l.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return { itemCount, subtotal, shipping, total: subtotal + shipping };
}

/** Valida datos externos (localStorage) antes de confiar en ellos. */
export function isCartState(value: unknown): value is CartState {
  if (typeof value !== 'object' || value === null) return false;
  const lines = (value as { lines?: unknown }).lines;
  return (
    Array.isArray(lines) &&
    lines.every(
      (l) =>
        typeof l === 'object' &&
        l !== null &&
        typeof l.productId === 'string' &&
        typeof l.name === 'string' &&
        typeof l.unitPrice === 'number' &&
        typeof l.quantity === 'number',
    )
  );
}
