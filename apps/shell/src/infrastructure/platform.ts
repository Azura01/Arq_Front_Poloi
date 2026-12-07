import { createEventBus } from '@novamarket/contracts';
import { createRemoteLoader } from './remote-loader';

/**
 * Composition root del Shell: instancias únicas de infraestructura.
 * La URL del manifiesto se puede cambiar por ambiente con VITE_MFE_MANIFEST_URL.
 */
export const bus = createEventBus('shell');

export const remoteLoader = createRemoteLoader({
  manifestUrl:
    import.meta.env.VITE_MFE_MANIFEST_URL ?? `${import.meta.env.BASE_URL}mfe-manifest.json`,
  timeoutMs: 8000,
});
