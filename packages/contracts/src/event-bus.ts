import {
  CONTRACT_VERSION,
  RETAINED_EVENTS,
  type EventEnvelope,
  type EventMap,
  type EventName,
} from './events';

/**
 * Bus de eventos Publish/Subscribe agnóstico de framework.
 *
 * Decisiones de diseño:
 *  - Usa `CustomEvent` sobre `window`: es un estándar del navegador, así que React, Vue,
 *    Svelte y Lit pueden comunicarse sin compartir ninguna instancia en memoria ni librería.
 *  - Cada MFE empaqueta su propia copia de este módulo; el estado retenido vive en un
 *    registro global indexado con `Symbol.for`, de modo que todas las copias lo comparten.
 *  - Los manejadores se aíslan con try/catch: un error en un consumidor no rompe al emisor.
 */

const DOM_EVENT_PREFIX = 'novamarket:';
const REGISTRY_KEY = Symbol.for('novamarket.event-bus.retained');

type Handler<K extends EventName> = (payload: EventMap[K], envelope: EventEnvelope<K>) => void;

export interface SubscribeOptions {
  /** Si el evento es retenido, entrega inmediatamente el último valor conocido. Por defecto: true. */
  replay?: boolean;
}

export interface EventBus {
  publish<K extends EventName>(type: K, payload: EventMap[K]): void;
  subscribe<K extends EventName>(
    type: K,
    handler: Handler<K>,
    options?: SubscribeOptions,
  ): () => void;
  /** Último valor retenido de un evento de estado, si existe. */
  getLast<K extends EventName>(type: K): EventMap[K] | undefined;
}

type RetainedRegistry = Map<EventName, EventEnvelope>;

function retainedRegistry(): RetainedRegistry {
  const host = globalThis as unknown as Record<symbol, RetainedRegistry | undefined>;
  host[REGISTRY_KEY] ??= new Map();
  return host[REGISTRY_KEY];
}

function domEventName(type: EventName): string {
  return `${DOM_EVENT_PREFIX}${type}`;
}

/**
 * Fábrica del bus. `source` identifica al MFE emisor (aparece en cada envelope).
 */
export function createEventBus(source: string, target: EventTarget = globalThis.window): EventBus {
  if (!target) {
    throw new Error('[event-bus] No hay un EventTarget disponible (¿entorno sin DOM?).');
  }

  return {
    publish(type, payload) {
      const envelope: EventEnvelope<typeof type> = {
        type,
        payload,
        source,
        version: CONTRACT_VERSION,
        timestamp: Date.now(),
      };
      if (RETAINED_EVENTS.has(type)) {
        retainedRegistry().set(type, envelope as EventEnvelope);
      }
      target.dispatchEvent(new CustomEvent(domEventName(type), { detail: envelope }));
    },

    subscribe(type, handler, { replay = true } = {}) {
      const safeInvoke = (envelope: EventEnvelope<typeof type>) => {
        try {
          handler(envelope.payload, envelope);
        } catch (error) {
          console.error(`[event-bus] Error en suscriptor de "${type}" (${source}):`, error);
        }
      };

      const listener = (event: Event) => {
        safeInvoke((event as CustomEvent<EventEnvelope<typeof type>>).detail);
      };
      target.addEventListener(domEventName(type), listener);

      if (replay && RETAINED_EVENTS.has(type)) {
        const last = retainedRegistry().get(type) as EventEnvelope<typeof type> | undefined;
        if (last) safeInvoke(last);
      }

      return () => target.removeEventListener(domEventName(type), listener);
    },

    getLast(type) {
      return (retainedRegistry().get(type) as EventEnvelope<typeof type> | undefined)?.payload;
    },
  };
}

/** Solo para pruebas: limpia el estado retenido global. */
export function __resetRetainedEvents(): void {
  retainedRegistry().clear();
}
