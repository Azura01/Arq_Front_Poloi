import { describe, expect, it } from 'vitest';
import {
  addItem,
  computeTotals,
  emptyCart,
  FREE_SHIPPING_FROM,
  isCartState,
  MAX_QUANTITY_PER_LINE,
  removeItem,
  setQuantity,
  SHIPPING_FEE,
} from './cart';

const coffee = { id: 'p-1', name: 'Café', price: 30_000 };
const book = { id: 'p-2', name: 'Libro', price: 140_000 };

describe('dominio del carrito', () => {
  it('agrega una línea nueva', () => {
    const state = addItem(emptyCart(), coffee, 2);
    expect(state.lines).toEqual([
      { productId: 'p-1', name: 'Café', unitPrice: 30_000, quantity: 2 },
    ]);
  });

  it('acumula cantidad si el producto ya existe (sin duplicar líneas)', () => {
    const state = addItem(addItem(emptyCart(), coffee, 1), coffee, 3);
    expect(state.lines).toHaveLength(1);
    expect(state.lines[0]!.quantity).toBe(4);
  });

  it('es inmutable', () => {
    const initial = emptyCart();
    addItem(initial, coffee);
    expect(initial.lines).toHaveLength(0);
  });

  it('ignora cantidades inválidas', () => {
    const initial = emptyCart();
    expect(addItem(initial, coffee, 0)).toBe(initial);
    expect(addItem(initial, coffee, Number.NaN)).toBe(initial);
  });

  it('limita la cantidad máxima por línea', () => {
    const state = setQuantity(addItem(emptyCart(), coffee), 'p-1', 1000);
    expect(state.lines[0]!.quantity).toBe(MAX_QUANTITY_PER_LINE);
  });

  it('elimina la línea cuando la cantidad llega a 0', () => {
    const state = setQuantity(addItem(emptyCart(), coffee), 'p-1', 0);
    expect(state.lines).toHaveLength(0);
  });

  it('remueve un producto', () => {
    const state = removeItem(addItem(addItem(emptyCart(), coffee), book), 'p-1');
    expect(state.lines.map((l) => l.productId)).toEqual(['p-2']);
  });

  it('cobra envío por debajo del umbral y lo regala por encima', () => {
    const small = computeTotals(addItem(emptyCart(), coffee, 1));
    expect(small).toEqual({
      itemCount: 1,
      subtotal: 30_000,
      shipping: SHIPPING_FEE,
      total: 30_000 + SHIPPING_FEE,
    });

    const big = computeTotals(addItem(emptyCart(), book, 2));
    expect(big.subtotal).toBeGreaterThanOrEqual(FREE_SHIPPING_FROM);
    expect(big.shipping).toBe(0);
  });

  it('carrito vacío no cobra envío', () => {
    expect(computeTotals(emptyCart()).total).toBe(0);
  });

  it('valida estados provenientes de almacenamiento externo', () => {
    expect(isCartState({ lines: [] })).toBe(true);
    expect(isCartState(addItem(emptyCart(), coffee))).toBe(true);
    expect(isCartState({ lines: [{ productId: 1 }] })).toBe(false);
    expect(isCartState('basura')).toBe(false);
  });
});
