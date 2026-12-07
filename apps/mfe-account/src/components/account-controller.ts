import type { ReactiveController, ReactiveControllerHost } from 'lit';
import type { AccountState } from '../domain/account-service';
import { getAccountService } from '../services';

/**
 * Reactive Controller de Lit: conecta un componente al AccountService
 * y lo re-renderiza cuando cambia el estado. Reutilizable entre componentes.
 */
export class AccountController implements ReactiveController {
  readonly service = getAccountService();
  state: AccountState = this.service.snapshot;
  private unsubscribe?: () => void;

  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this);
  }

  hostConnected(): void {
    this.unsubscribe = this.service.subscribe((s) => {
      this.state = s;
      this.host.requestUpdate();
    });
  }

  hostDisconnected(): void {
    this.unsubscribe?.();
  }
}
