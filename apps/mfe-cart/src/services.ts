import { createEventBus } from '@novamarket/contracts';
import { CartStore } from './store/cart-store';
import { LocalStorageCartStorage } from './store/cart-storage';

export const bus = createEventBus('cart');

let store: CartStore | null = null;

/**
 * Singleton perezoso: la página del carrito y el badge del header comparten
 * la misma instancia porque viven en el mismo remoteEntry.js.
 */
export function getCartStore(): CartStore {
  store ??= new CartStore(bus, new LocalStorageCartStorage());
  return store;
}
