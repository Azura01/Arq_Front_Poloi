import type { User } from '@novamarket/contracts';

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

/**
 * Patrón Strategy: el proveedor de identidad es intercambiable
 * (mock local hoy; OAuth2/OIDC, Cognito o Auth0 en producción).
 */
export interface AuthProvider {
  login(email: string, password: string): Promise<User>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 6;

function displayNameFrom(email: string): string {
  const local = email.split('@')[0] ?? email;
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function stableId(email: string): string {
  let hash = 0;
  for (const char of email) hash = (Math.imul(31, hash) + char.charCodeAt(0)) | 0;
  return `u-${(hash >>> 0).toString(36)}`;
}

/** Proveedor de demostración: acepta cualquier correo válido con contraseña de 6+ caracteres. */
export class MockAuthProvider implements AuthProvider {
  constructor(private readonly latencyMs = 400) {}

  async login(email: string, password: string): Promise<User> {
    await new Promise((r) => setTimeout(r, this.latencyMs));
    const normalized = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalized)) throw new AuthError('Ingresa un correo electrónico válido.');
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new AuthError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
    }
    return { id: stableId(normalized), name: displayNameFrom(normalized), email: normalized };
  }
}
