import type { Product } from '../domain/product';
import { bus } from '../services';

/**
 * Anti-corruption layer: traduce el modelo interno del Catálogo al contrato público
 * (`ProductRef`) antes de emitir el comando hacia el dominio Carrito.
 *
 * Catálogo NO confirma la operación: solo envía el comando. La confirmación al usuario la
 * publica Carrito, dueño del comando, cuando realmente lo procesa. Así, si el remoto
 * Carrito no está disponible, el usuario no recibe un "agregado" falso.
 */
export function useCart() {
  function addToCart(product: Product, quantity = 1) {
    bus.publish('cart:add-item', {
      product: { id: product.id, name: product.name, price: product.price },
      quantity,
    });
  }
  return { addToCart };
}
