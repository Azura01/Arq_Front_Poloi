import type { EventBus, Order, User } from '@novamarket/contracts';
import {
  addItem,
  computeTotals,
  emptyCart,
  removeItem,
  setQuantity,
  type CartState,
  type CartTotals,
} from '../domain/cart';
import type { CartStorage } from './cart-storage';

export interface CartSnapshot {
  state: CartState;
  totals: CartTotals;
  user: User | null;
}

type Listener = (snapshot: CartSnapshot) => void;

export type CheckoutResult =
  { ok: true; order: Order } | { ok: false; reason: 'empty' | 'unauthenticated' };

/**
 * Store del dominio Carrito (patrón Observer). Implementa el "store contract" de Svelte
 * (`subscribe` que devuelve la función de cancelación), por lo que se usa con `$cart`.
 *
 * Responsabilidades:
 *  - Escuchar el comando `cart:add-item` (venga de cualquier MFE) y confirmar su resultado
 *    con `ui:notify` (el dueño del comando es quien confirma).
 *  - Publicar el evento retenido `cart:updated` en cada cambio.
 *  - Conocer la sesión vía `auth:changed` (publicado por Cuenta) para permitir el checkout.
 *  - Emitir `order:placed` al confirmar un pedido.
 */
export class CartStore {
  private state: CartState;
  private user: User | null = null;
  private readonly listeners = new Set<Listener>();
  private readonly disposers: Array<() => void> = [];

  constructor(
    private readonly bus: EventBus,
    private readonly storage: CartStorage,
    private readonly idGenerator: () => string = () =>
      `ORD-${Date.now().toString(36).toUpperCase()}`,
  ) {
    this.state = storage.load();

    this.disposers.push(
      bus.subscribe('cart:add-item', ({ product, quantity }) => {
        const changed = this.commit(addItem(this.state, product, quantity));
        // El dueño del comando confirma su resultado (no el emisor).
        this.bus.publish(
          'ui:notify',
          changed
            ? { level: 'success', message: `“${product.name}” agregado al carrito` }
            : { level: 'error', message: `No se pudo agregar “${product.name}”` },
        );
      }),
      bus.subscribe('auth:changed', ({ user }) => {
        this.user = user;
        this.emit();
      }),
    );
    this.publishSummary();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => this.listeners.delete(listener);
  }

  snapshot(): CartSnapshot {
    return { state: this.state, totals: computeTotals(this.state), user: this.user };
  }

  setQuantity(productId: string, quantity: number) {
    this.commit(setQuantity(this.state, productId, quantity));
  }

  remove(productId: string) {
    this.commit(removeItem(this.state, productId));
  }

  clear() {
    this.commit(emptyCart());
  }

  checkout(): CheckoutResult {
    if (this.state.lines.length === 0) return { ok: false, reason: 'empty' };
    if (!this.user) return { ok: false, reason: 'unauthenticated' };

    const order: Order = {
      id: this.idGenerator(),
      userId: this.user.id,
      lines: this.state.lines,
      total: computeTotals(this.state).total,
      placedAt: new Date().toISOString(),
    };
    this.bus.publish('order:placed', { order });
    this.clear();
    return { ok: true, order };
  }

  dispose() {
    this.disposers.forEach((d) => d());
    this.listeners.clear();
  }

  /** Aplica un nuevo estado. Devuelve `false` si la operación no produjo cambios. */
  private commit(next: CartState): boolean {
    if (next === this.state) return false;
    this.state = next;
    this.storage.save(next);
    this.publishSummary();
    this.emit();
    return true;
  }

  private publishSummary() {
    const { itemCount, total } = computeTotals(this.state);
    this.bus.publish('cart:updated', { itemCount, total });
  }

  private emit() {
    const snap = this.snapshot();
    this.listeners.forEach((l) => l(snap));
  }
}
