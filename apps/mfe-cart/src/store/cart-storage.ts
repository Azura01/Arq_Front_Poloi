import { emptyCart, isCartState, type CartState } from '../domain/cart';

/** Puerto de persistencia (arquitectura hexagonal): el store no conoce el mecanismo concreto. */
export interface CartStorage {
  load(): CartState;
  save(state: CartState): void;
}

export class LocalStorageCartStorage implements CartStorage {
  constructor(private readonly key = 'novamarket.cart.v1') {}

  load(): CartState {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return emptyCart();
      const parsed: unknown = JSON.parse(raw);
      return isCartState(parsed) ? parsed : emptyCart();
    } catch {
      return emptyCart();
    }
  }

  save(state: CartState): void {
    try {
      localStorage.setItem(this.key, JSON.stringify(state));
    } catch {
      // Almacenamiento lleno o bloqueado (modo privado): el carrito sigue en memoria.
    }
  }
}

export class MemoryCartStorage implements CartStorage {
  private state = emptyCart();
  load() {
    return this.state;
  }
  save(state: CartState) {
    this.state = state;
  }
}
