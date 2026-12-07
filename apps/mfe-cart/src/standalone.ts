/** Modo aislado: el equipo Checkout trabaja sin depender del Shell ni de otros MFE. */
import '@novamarket/design-tokens/tokens.css';
import { createEventBus } from '@novamarket/contracts';
import remote from './remoteEntry';

const fake = createEventBus('standalone');
const props = {
  basePath: '/carrito',
  pathname: '/carrito',
  navigate: (to: string) => console.info('navigate', to),
};

remote.widgets!.badge!(document.getElementById('badge')!, props);
remote.mount(document.getElementById('app')!, props);

// Datos de ejemplo para desarrollo aislado.
fake.publish('auth:changed', { user: { id: 'u-dev', name: 'Dev', email: 'dev@novamarket.co' } });
fake.publish('cart:add-item', {
  product: { id: 'p-001', name: 'Café de origen Huila 500 g', price: 38000 },
  quantity: 2,
});
