/**
 * Modo aislado (npm run dev:standalone): permite que el equipo Catálogo desarrolle y
 * pruebe su MFE sin levantar el Shell ni los demás dominios.
 */
import '@novamarket/design-tokens/tokens.css';
import { createEventBus } from '@novamarket/contracts';
import remote from './remoteEntry';

const container = document.getElementById('app')!;
const debugBus = createEventBus('standalone');
debugBus.subscribe('cart:add-item', (p) => console.info('[standalone] cart:add-item', p));
debugBus.subscribe('ui:notify', (p) => console.info('[standalone] ui:notify', p));

const basePath = '/catalogo';
const navigate = (to: string) => app.update({ basePath, pathname: to, navigate });
const app = remote.mount(container, { basePath, pathname: basePath, navigate });
