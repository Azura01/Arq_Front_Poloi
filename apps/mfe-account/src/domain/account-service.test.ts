import { afterEach, describe, expect, it, vi } from 'vitest';
import { __resetRetainedEvents, createEventBus, type Order } from '@novamarket/contracts';
import { AccountService, type KeyValueStore } from './account-service';
import { MockAuthProvider } from './auth-provider';

class MemoryStore implements KeyValueStore {
  data = new Map<string, string>();
  get(k: string) {
    return this.data.get(k) ?? null;
  }
  set(k: string, v: string) {
    this.data.set(k, v);
  }
  remove(k: string) {
    this.data.delete(k);
  }
}

function setup(store = new MemoryStore()) {
  const bus = createEventBus('test');
  const service = new AccountService(createEventBus('account'), new MockAuthProvider(0), store);
  return { bus, service, store };
}

const order = (userId: string): Order => ({
  id: 'ORD-1',
  userId,
  lines: [{ productId: 'p-1', name: 'Café', unitPrice: 10, quantity: 1 }],
  total: 10,
  placedAt: new Date().toISOString(),
});

describe('AccountService', () => {
  afterEach(() => __resetRetainedEvents());

  it('publica auth:changed con user=null al iniciar sin sesión', () => {
    const { bus } = setup();
    expect(bus.getLast('auth:changed')).toEqual({ user: null });
  });

  it('inicia sesión, persiste y publica la identidad', async () => {
    const { bus, service, store } = setup();
    const ok = await service.login('ana.maria@test.co', 'secreto1');

    expect(ok).toBe(true);
    expect(service.snapshot.user).toMatchObject({ name: 'Ana Maria', email: 'ana.maria@test.co' });
    expect(bus.getLast('auth:changed')?.user?.email).toBe('ana.maria@test.co');
    expect(store.data.size).toBe(1);
  });

  it.each([
    ['correo-invalido', 'secreto1', /correo/],
    ['ana@test.co', '123', /contraseña/],
  ])('rechaza credenciales inválidas (%s)', async (email, password, msg) => {
    const { service, bus } = setup();
    expect(await service.login(email, password)).toBe(false);
    expect(service.snapshot.error).toMatch(msg);
    expect(bus.getLast('auth:changed')).toEqual({ user: null });
  });

  it('restaura la sesión persistida al recargar', async () => {
    const store = new MemoryStore();
    const first = setup(store);
    await first.service.login('ana@test.co', 'secreto1');
    first.service.dispose();

    const { service } = setup(store);
    expect(service.snapshot.user?.email).toBe('ana@test.co');
  });

  it('registra en el historial los pedidos del usuario actual (order:placed)', async () => {
    const { bus, service } = setup();
    await service.login('ana@test.co', 'secreto1');
    const userId = service.snapshot.user!.id;

    bus.publish('order:placed', { order: order(userId) });
    bus.publish('order:placed', { order: order('otro-usuario') });

    expect(service.snapshot.orders).toHaveLength(1);
  });

  it('cierra sesión y notifica a los demás dominios', async () => {
    const { bus, service } = setup();
    const listener = vi.fn();
    await service.login('ana@test.co', 'secreto1');
    bus.subscribe('auth:changed', listener, { replay: false });

    service.logout();

    expect(service.snapshot.user).toBeNull();
    expect(listener).toHaveBeenCalledWith({ user: null }, expect.anything());
  });
});
