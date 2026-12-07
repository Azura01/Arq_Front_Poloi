import { createEventBus } from '@novamarket/contracts';
import { AccountService, type KeyValueStore } from './domain/account-service';
import { MockAuthProvider } from './domain/auth-provider';

const browserStore: KeyValueStore = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* almacenamiento no disponible */
    }
  },
  remove: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* almacenamiento no disponible */
    }
  },
};

export const bus = createEventBus('account');

let service: AccountService | null = null;

/** Singleton perezoso compartido por la página de cuenta y el menú de usuario. */
export function getAccountService(): AccountService {
  service ??= new AccountService(bus, new MockAuthProvider(), browserStore);
  return service;
}
