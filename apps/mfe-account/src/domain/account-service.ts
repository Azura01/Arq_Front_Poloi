import type { EventBus, Order, User } from '@novamarket/contracts';
import { AuthError, type AuthProvider } from './auth-provider';

/** Puerto de persistencia clave/valor (localStorage en el navegador, memoria en pruebas). */
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export interface AccountState {
  user: User | null;
  orders: Order[];
  pending: boolean;
  error: string | null;
}

const SESSION_KEY = 'novamarket.session.v1';
const ordersKey = (userId: string) => `novamarket.orders.v1.${userId}`;

/**
 * Servicio de aplicación del dominio Cuenta (fachada + Observer).
 * Es la ÚNICA fuente de verdad de la identidad: publica `auth:changed` (retenido)
 * y es dueño del historial al consumir `order:placed`.
 */
export class AccountService {
  private state: AccountState = { user: null, orders: [], pending: false, error: null };
  private readonly listeners = new Set<(s: AccountState) => void>();
  private readonly disposers: Array<() => void> = [];

  constructor(
    private readonly bus: EventBus,
    private readonly auth: AuthProvider,
    private readonly store: KeyValueStore,
  ) {
    this.restoreSession();
    this.disposers.push(bus.subscribe('order:placed', ({ order }) => this.recordOrder(order)));
  }

  get snapshot(): AccountState {
    return this.state;
  }

  subscribe(listener: (s: AccountState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  async login(email: string, password: string): Promise<boolean> {
    this.setState({ pending: true, error: null });
    try {
      const user = await this.auth.login(email, password);
      this.store.set(SESSION_KEY, JSON.stringify(user));
      this.setState({ user, orders: this.loadOrders(user.id), pending: false });
      this.bus.publish('auth:changed', { user });
      this.bus.publish('ui:notify', { level: 'success', message: `¡Hola, ${user.name}!` });
      return true;
    } catch (e) {
      const message = e instanceof AuthError ? e.message : 'No fue posible iniciar sesión.';
      this.setState({ pending: false, error: message });
      return false;
    }
  }

  logout(): void {
    this.store.remove(SESSION_KEY);
    this.setState({ user: null, orders: [], error: null });
    this.bus.publish('auth:changed', { user: null });
    this.bus.publish('ui:notify', { level: 'info', message: 'Sesión cerrada' });
  }

  dispose(): void {
    this.disposers.forEach((d) => d());
    this.listeners.clear();
  }

  private restoreSession() {
    let user: User | null = null;
    try {
      const raw = this.store.get(SESSION_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof (parsed as User).id === 'string' &&
        typeof (parsed as User).email === 'string'
      ) {
        user = parsed as User;
      }
    } catch {
      user = null;
    }
    this.state = { ...this.state, user, orders: user ? this.loadOrders(user.id) : [] };
    this.bus.publish('auth:changed', { user });
  }

  private recordOrder(order: Order) {
    const user = this.state.user;
    if (!user || order.userId !== user.id) return;
    const orders = [order, ...this.state.orders];
    this.store.set(ordersKey(user.id), JSON.stringify(orders));
    this.setState({ orders });
  }

  private loadOrders(userId: string): Order[] {
    try {
      const raw = this.store.get(ordersKey(userId));
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as Order[]) : [];
    } catch {
      return [];
    }
  }

  private setState(patch: Partial<AccountState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l(this.state));
  }
}
