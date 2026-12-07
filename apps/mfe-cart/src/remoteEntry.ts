import { mount as svelteMount, unmount as svelteUnmount, type Component } from 'svelte';
import type { MountFn, MountProps, RemoteModule } from '@novamarket/contracts';
import CartPage from './components/CartPage.svelte';
import CartBadge from './components/CartBadge.svelte';
import { createReactiveProps } from './props.svelte';

/** Adapter genérico: convierte cualquier componente Svelte en una MountFn del contrato. */
function toMountFn(component: Component<MountProps>): MountFn {
  return (target, initialProps) => {
    const props = createReactiveProps(initialProps);
    const instance = svelteMount(component, { target, props });
    let mounted = true;
    return {
      update(next) {
        Object.assign(props, next);
      },
      unmount() {
        if (!mounted) return;
        mounted = false;
        void svelteUnmount(instance);
      },
    };
  };
}

const mount = toMountFn(CartPage);

const remote: RemoteModule = {
  name: 'cart',
  version: '1.0.0',
  mount,
  widgets: {
    badge: toMountFn(CartBadge),
  },
};

export default remote;
export { mount };
