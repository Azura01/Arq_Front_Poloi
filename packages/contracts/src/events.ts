/**
 * Catálogo de eventos públicos entre dominios.
 *
 * Convención de nombres  `<dominio>:<acción>`:
 *  - Comandos (imperativo, alguien pide algo):   `cart:add-item`, `nav:navigate`
 *  - Eventos  (pasado/estado, algo ocurrió):      `cart:updated`, `auth:changed`, `order:placed`
 *
 * Cualquier cambio incompatible en un payload exige subir CONTRACT_VERSION (SemVer mayor).
 */
export const CONTRACT_VERSION = '1.0.0';

export interface ProductRef {
  id: string;
  name: string;
  price: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface OrderLine {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  userId: string;
  lines: OrderLine[];
  total: number;
  placedAt: string;
}

export type NotificationLevel = 'info' | 'success' | 'error';

export interface EventMap {
  /** Comando: Catálogo solicita a Carrito agregar un producto. */
  'cart:add-item': { product: ProductRef; quantity: number };
  /** Evento retenido: resumen del carrito (dueño: Carrito). */
  'cart:updated': { itemCount: number; total: number };
  /** Evento retenido: sesión actual (dueño: Cuenta). */
  'auth:changed': { user: User | null };
  /** Evento: un pedido fue confirmado (dueño: Carrito, consumidor: Cuenta). */
  'order:placed': { order: Order };
  /** Comando: cualquier MFE pide al Shell navegar. */
  'nav:navigate': { path: string };
  /** Comando: cualquier MFE pide al Shell mostrar una notificación. */
  'ui:notify': { level: NotificationLevel; message: string };
}

export type EventName = keyof EventMap;

/** Sobre (envelope) que viaja por el bus: metadatos para trazabilidad y versionado. */
export interface EventEnvelope<K extends EventName = EventName> {
  type: K;
  payload: EventMap[K];
  source: string;
  version: string;
  timestamp: number;
}

/**
 * Eventos de estado cuyo último valor se retiene para que un MFE que se monta tarde
 * (p. ej. el badge del carrito) reciba el estado actual sin acoplarse al emisor.
 */
export const RETAINED_EVENTS: ReadonlySet<EventName> = new Set<EventName>([
  'cart:updated',
  'auth:changed',
]);
