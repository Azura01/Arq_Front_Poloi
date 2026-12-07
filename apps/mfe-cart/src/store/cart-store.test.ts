import { afterEach, describe, expect, it, vi } from 'vitest';
import { __resetRetainedEvents, createEventBus } from '@novamarket/contracts';
import { CartStore } from './cart-store';
import { MemoryCartStorage } from './cart-storage';

const product = { id: 'p-1', name: 'Café', price: 50_000 };
const user = { id: 'u-1', name: 'Ana', email: 'ana@test.co' };

function setup() {
  const bus = createEventBus('test');
  const store = new CartStore(createEventBus('cart'), new MemoryCartStorage(), () => 'ORD-TEST');
  return { bus, store };
}

describe('CartStore', () => {
  afterEach(() => __resetRetainedEvents());

  it('reacciona al comando cart:add-item de otro MFE y publica cart:updated', () => {
    const { bus, store } = setup();
    const summary = vi.fn();
    bus.subscribe('cart:updated', summary, { replay: false });

    bus.publish('cart:add-item', { product, quantity: 2 });

    expect(store.snapshot().totals.itemCount).toBe(2);
    expect(summary).toHaveBeenLastCalledWith(
      { itemCount: 2, total: 100_000 + 9_900 },
      expect.objectContaining({ source: 'cart' }),
    );
    store.dispose();
  });

  it('confirma el comando cart:add-item publicando ui:notify (el dueño confirma, no el emisor)', () => {
    const { bus, store } = setup();
    const notify = vi.fn();
    bus.subscribe('ui:notify', notify);

    bus.publish('cart:add-item', { product, quantity: 1 });
    bus.publish('cart:add-item', { product, quantity: 0 }); // cantidad inválida: sin cambios

    expect(notify).toHaveBeenNthCalledWith(
      1,
      { level: 'success', message: '“Café” agregado al carrito' },
      expect.objectContaining({ source: 'cart' }),
    );
    expect(notify).toHaveBeenNthCalledWith(
      2,
      { level: 'error', message: 'No se pudo agregar “Café”' },
      expect.anything(),
    );
    store.dispose();
  });

  it('notifica a los suscriptores con un snapshot inicial y en cada cambio', () => {
    const { bus, store } = setup();
    const listener = vi.fn();
    store.subscribe(listener);
    bus.publish('cart:add-item', { product, quantity: 1 });
    expect(listener).toHaveBeenCalledTimes(2);
    store.dispose();
  });

  it('no permite checkout sin sesión', () => {
    const { bus, store } = setup();
    bus.publish('cart:add-item', { product, quantity: 1 });
    expect(store.checkout()).toEqual({ ok: false, reason: 'unauthenticated' });
    store.dispose();
  });

  it('no permite checkout con el carrito vacío', () => {
    const { bus, store } = setup();
    bus.publish('auth:changed', { user });
    expect(store.checkout()).toEqual({ ok: false, reason: 'empty' });
    store.dispose();
  });

  it('confirma el pedido, publica order:placed y vacía el carrito', () => {
    const { bus, store } = setup();
    const placed = vi.fn();
    bus.subscribe('order:placed', placed);
    bus.publish('auth:changed', { user });
    bus.publish('cart:add-item', { product, quantity: 3 });

    const result = store.checkout();

    expect(result.ok).toBe(true);
    expect(placed).toHaveBeenCalledWith(
      { order: expect.objectContaining({ id: 'ORD-TEST', userId: 'u-1', total: 150_000 }) },
      expect.anything(),
    );
    expect(store.snapshot().totals.itemCount).toBe(0);
    store.dispose();
  });

  it('dispose cancela las suscripciones al bus', () => {
    const { bus, store } = setup();
    store.dispose();
    bus.publish('cart:add-item', { product, quantity: 1 });
    expect(store.snapshot().totals.itemCount).toBe(0);
  });
});
