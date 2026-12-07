import { LitElement, css, html, nothing } from 'lit';
import { formatCurrency, relativePath } from '@novamarket/contracts';
import { AccountController } from './account-controller';
import { sharedStyles } from './shared-styles';

const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

/** Página del dominio Cuenta: login, perfil (/cuenta) e historial (/cuenta/pedidos). */
export class NmAccountPage extends LitElement {
  static override properties = {
    basePath: { attribute: false },
    pathname: { attribute: false },
    navigate: { attribute: false },
  };

  // `declare` evita que los class fields nativos oculten los accessors reactivos de Lit.
  declare basePath: string;
  declare pathname: string;
  declare navigate: (to: string) => void;
  private readonly account = new AccountController(this);

  constructor() {
    super();
    this.basePath = '/cuenta';
    this.pathname = '/cuenta';
    this.navigate = () => {};
  }

  static override styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      h1 {
        margin-top: 0;
        font-size: var(--nm-font-size-xl);
      }
      .card {
        background: var(--nm-color-surface);
        border: 1px solid var(--nm-color-border);
        border-radius: var(--nm-radius-lg);
        padding: var(--nm-space-8);
      }
      .login {
        max-width: 420px;
        margin: 0 auto;
      }
      form {
        display: grid;
        gap: var(--nm-space-4);
      }
      label {
        display: grid;
        gap: var(--nm-space-1);
        font-weight: 600;
        font-size: var(--nm-font-size-sm);
      }
      input {
        font: inherit;
        padding: var(--nm-space-2) var(--nm-space-3);
        border: 1px solid var(--nm-color-border);
        border-radius: var(--nm-radius-sm);
      }
      .error {
        color: var(--nm-color-danger);
        background: var(--nm-color-danger-surface);
        padding: var(--nm-space-2) var(--nm-space-3);
        border-radius: var(--nm-radius-sm);
        margin: 0;
      }
      .hint {
        font-size: var(--nm-font-size-sm);
        background: var(--nm-color-surface-alt);
        padding: var(--nm-space-2) var(--nm-space-3);
        border-radius: var(--nm-radius-sm);
      }
      .tabs {
        display: flex;
        gap: var(--nm-space-2);
        margin-bottom: var(--nm-space-6);
        border-bottom: 1px solid var(--nm-color-border);
      }
      .tab {
        font: inherit;
        cursor: pointer;
        background: none;
        border: none;
        padding: var(--nm-space-2) var(--nm-space-4);
        border-bottom: 3px solid transparent;
        color: var(--nm-color-text-muted);
      }
      .tab[aria-selected='true'] {
        color: var(--nm-color-primary);
        border-bottom-color: var(--nm-color-primary);
        font-weight: 600;
      }
      .profile {
        display: flex;
        align-items: center;
        gap: var(--nm-space-6);
      }
      .avatar {
        display: grid;
        place-items: center;
        width: 4.5rem;
        height: 4.5rem;
        border-radius: 50%;
        background: var(--nm-color-primary);
        color: var(--nm-color-on-accent);
        font-size: 2rem;
        font-weight: 700;
      }
      .orders {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: var(--nm-space-4);
      }
      .order header {
        display: flex;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--nm-space-2);
        margin-bottom: var(--nm-space-2);
      }
      .order ul {
        margin: 0;
        padding-left: var(--nm-space-6);
      }
      .actions {
        margin-top: var(--nm-space-6);
        display: flex;
        gap: var(--nm-space-2);
      }
    `,
  ];

  private get section(): 'perfil' | 'pedidos' {
    return relativePath(this.basePath, this.pathname).startsWith('/pedidos') ? 'pedidos' : 'perfil';
  }

  private async onSubmit(event: SubmitEvent) {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    await this.account.service.login(
      String(data.get('email') ?? ''),
      String(data.get('password') ?? ''),
    );
  }

  override render() {
    const { user } = this.account.state;
    return user ? this.renderAccount() : this.renderLogin();
  }

  private renderLogin() {
    const { pending, error } = this.account.state;
    return html`
      <section class="card login" aria-labelledby="login-title">
        <h1 id="login-title">Iniciar sesión</h1>
        <form @submit=${this.onSubmit} novalidate>
          <label>
            Correo electrónico
            <input name="email" type="email" autocomplete="email" required data-testid="email" />
          </label>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autocomplete="current-password"
              required
              minlength="6"
              data-testid="password"
            />
          </label>
          ${error ? html`<p class="error" role="alert">${error}</p>` : nothing}
          <button class="btn" type="submit" ?disabled=${pending} data-testid="login-submit">
            ${pending ? 'Ingresando…' : 'Ingresar'}
          </button>
          <p class="hint">
            Demo: usa cualquier correo válido y una contraseña de 6+ caracteres (p. ej.
            <code>demo@novamarket.co</code> / <code>demo123</code>).
          </p>
        </form>
      </section>
    `;
  }

  private renderAccount() {
    const { user, orders } = this.account.state;
    const go = (sub: string) => this.navigate(`${this.basePath}${sub}`);
    return html`
      <h1>Mi cuenta</h1>
      <nav class="tabs" role="tablist" aria-label="Secciones de la cuenta">
        <button
          class="tab"
          role="tab"
          aria-selected=${this.section === 'perfil'}
          @click=${() => go('')}
        >
          Perfil
        </button>
        <button
          class="tab"
          role="tab"
          aria-selected=${this.section === 'pedidos'}
          @click=${() => go('/pedidos')}
          data-testid="orders-tab"
        >
          Mis pedidos (${orders.length})
        </button>
      </nav>
      ${
        this.section === 'perfil'
          ? html`<section class="card" role="tabpanel">
              <div class="profile">
                <span class="avatar" aria-hidden="true">${user!.name.charAt(0)}</span>
                <div>
                  <h2 style="margin:0">${user!.name}</h2>
                  <p class="muted" style="margin:0">${user!.email}</p>
                  <p class="muted" style="margin:0"><small>ID: ${user!.id}</small></p>
                </div>
              </div>
              <div class="actions">
                <button class="btn" @click=${() => this.navigate('/catalogo')}>
                  Seguir comprando
                </button>
                <button
                  class="btn btn--ghost"
                  @click=${() => this.account.service.logout()}
                  data-testid="logout"
                >
                  Cerrar sesión
                </button>
              </div>
            </section>`
          : this.renderOrders()
      }
    `;
  }

  private renderOrders() {
    const { orders } = this.account.state;
    if (orders.length === 0) {
      return html`<section class="card" role="tabpanel">
        <p class="muted">Aún no tienes pedidos.</p>
      </section>`;
    }
    return html`<ul class="orders" role="tabpanel" data-testid="orders">
      ${orders.map(
        (o) =>
          html`<li class="card order">
            <header>
              <strong>${o.id}</strong>
              <span class="muted">${dateFormatter.format(new Date(o.placedAt))}</span>
              <strong>${formatCurrency(o.total)}</strong>
            </header>
            <ul>
              ${o.lines.map((l) => html`<li>${l.quantity} × ${l.name}</li>`)}
            </ul>
          </li>`,
      )}
    </ul>`;
  }
}

if (!customElements.get('nm-account-page')) customElements.define('nm-account-page', NmAccountPage);

declare global {
  interface HTMLElementTagNameMap {
    'nm-account-page': NmAccountPage;
  }
}
