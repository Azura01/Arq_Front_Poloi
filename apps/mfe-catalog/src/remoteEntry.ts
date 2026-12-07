import { createApp, h, shallowReactive } from 'vue';
import type { MountFn, MountProps, RemoteModule } from '@novamarket/contracts';
import CatalogApp from './components/CatalogApp.vue';
import { PRODUCT_REPOSITORY_KEY, productRepository } from './services';

/** Adapter: traduce el contrato mount/update/unmount al ciclo de vida de Vue. */
const mount: MountFn = (container, initialProps) => {
  const state = shallowReactive<MountProps>({ ...initialProps });
  const app = createApp({ render: () => h(CatalogApp, { ...state }) });
  app.provide(PRODUCT_REPOSITORY_KEY, productRepository);
  app.config.errorHandler = (err) => console.error('[catalog] Error no controlado', err);
  app.mount(container);

  let mounted = true;
  return {
    update(next) {
      Object.assign(state, next);
    },
    unmount() {
      if (!mounted) return;
      mounted = false;
      app.unmount();
    },
  };
};

const remote: RemoteModule = {
  name: 'catalog',
  version: '1.0.0',
  mount,
};

export default remote;
export { mount };
