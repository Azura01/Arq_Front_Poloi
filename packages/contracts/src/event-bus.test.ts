import { afterEach, describe, expect, it, vi } from 'vitest';
import { __resetRetainedEvents, createEventBus } from './event-bus';
import { CONTRACT_VERSION } from './events';

describe('createEventBus', () => {
  afterEach(() => __resetRetainedEvents());

  it('entrega el payload y el envelope con metadatos al suscriptor', () => {
    const publisher = createEventBus('catalog');
    const consumer = createEventBus('cart');
    const handler = vi.fn();

    consumer.subscribe('cart:add-item', handler);
    publisher.publish('cart:add-item', {
      product: { id: 'p-1', name: 'Café', price: 100 },
      quantity: 2,
    });

    expect(handler).toHaveBeenCalledTimes(1);
    const [payload, envelope] = handler.mock.calls[0]!;
    expect(payload.quantity).toBe(2);
    expect(envelope).toMatchObject({
      type: 'cart:add-item',
      source: 'catalog',
      version: CONTRACT_VERSION,
    });
  });

  it('reproduce el último valor de un evento retenido a suscriptores tardíos', () => {
    const cart = createEventBus('cart');
    cart.publish('cart:updated', { itemCount: 3, total: 300 });

    const late = vi.fn();
    createEventBus('shell').subscribe('cart:updated', late);

    expect(late).toHaveBeenCalledWith(
      { itemCount: 3, total: 300 },
      expect.objectContaining({ source: 'cart' }),
    );
  });

  it('no reproduce eventos no retenidos (comandos)', () => {
    const bus = createEventBus('catalog');
    bus.publish('ui:notify', { level: 'info', message: 'hola' });

    const late = vi.fn();
    bus.subscribe('ui:notify', late);
    expect(late).not.toHaveBeenCalled();
  });

  it('permite desactivar el replay', () => {
    const bus = createEventBus('account');
    bus.publish('auth:changed', { user: null });
    const handler = vi.fn();
    bus.subscribe('auth:changed', handler, { replay: false });
    expect(handler).not.toHaveBeenCalled();
  });

  it('la función devuelta por subscribe cancela la suscripción', () => {
    const bus = createEventBus('x');
    const handler = vi.fn();
    const off = bus.subscribe('nav:navigate', handler);
    off();
    bus.publish('nav:navigate', { path: '/carrito' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('aísla errores de un suscriptor para no afectar a los demás', () => {
    const bus = createEventBus('x');
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const healthy = vi.fn();
    bus.subscribe('nav:navigate', () => {
      throw new Error('boom');
    });
    bus.subscribe('nav:navigate', healthy);

    bus.publish('nav:navigate', { path: '/' });

    expect(healthy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('getLast devuelve el estado retenido compartido entre instancias', () => {
    createEventBus('account').publish('auth:changed', {
      user: { id: 'u1', name: 'Ana', email: 'ana@test.co' },
    });
    expect(createEventBus('shell').getLast('auth:changed')?.user?.name).toBe('Ana');
  });
});
