import { LitElement, css, html } from 'lit';
import { AccountController } from './account-controller';
import { sharedStyles } from './shared-styles';

/** Widget de header: muestra el usuario o el acceso a iniciar sesión. */
export class NmUserMenu extends LitElement {
  static override properties = {
    basePath: { attribute: false },
    navigate: { attribute: false },
  };

  // `declare` evita que los class fields nativos oculten los accessors reactivos de Lit.
  declare basePath: string;
  declare navigate: (to: string) => void;
  private readonly account = new AccountController(this);

  constructor() {
    super();
    this.basePath = '/cuenta';
    this.navigate = () => {};
  }

  static override styles = [
    sharedStyles,
    css`
      :host {
        display: inline-flex;
      }
      .user {
        display: inline-flex;
        align-items: center;
        gap: var(--nm-space-2);
        cursor: pointer;
        font: inherit;
        background: none;
        border: none;
        padding: var(--nm-space-1) var(--nm-space-2);
        border-radius: var(--nm-radius-sm);
      }
      .user:hover {
        background: var(--nm-color-surface-alt);
      }
      .avatar {
        display: grid;
        place-items: center;
        width: 2rem;
        height: 2rem;
        border-radius: 50%;
        background: var(--nm-color-primary);
        color: var(--nm-color-primary-contrast);
        font-weight: 700;
      }
    `,
  ];

  override render() {
    const { user } = this.account.state;
    if (!user) {
      return html`<button
        class="btn btn--ghost"
        data-testid="login-link"
        @click=${() => this.navigate(this.basePath)}
      >
        Iniciar sesión
      </button>`;
    }
    return html`<button
      class="user"
      data-testid="user-menu"
      aria-label=${`Cuenta de ${user.name}`}
      @click=${() => this.navigate(this.basePath)}
    >
      <span class="avatar" aria-hidden="true">${user.name.charAt(0)}</span>
      <span>${user.name}</span>
    </button>`;
  }
}

if (!customElements.get('nm-user-menu')) customElements.define('nm-user-menu', NmUserMenu);

declare global {
  interface HTMLElementTagNameMap {
    'nm-user-menu': NmUserMenu;
  }
}
