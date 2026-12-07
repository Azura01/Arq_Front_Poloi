import type { MountProps } from '@novamarket/contracts';

/** Crea un objeto de props reactivo (runa $state) para poder actualizarlo desde fuera de Svelte. */
export function createReactiveProps(initial: MountProps): MountProps {
  const props = $state({ ...initial });
  return props;
}
