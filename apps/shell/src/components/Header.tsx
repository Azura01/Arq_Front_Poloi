import { NavLink } from 'react-router';
import { RemoteMount } from './RemoteMount';

const navItems = [
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/carrito', label: 'Carrito' },
  { to: '/cuenta', label: 'Mi cuenta' },
  { to: '/estado', label: 'Estado' },
];

/**
 * Encabezado del Shell. Compone fragmentos de otros dominios:
 *  - Widget "userMenu" del MFE Cuenta (Lit)
 *  - Widget "badge" del MFE Carrito (Svelte)
 */
export function Header() {
  return (
    <header className="shell-header">
      <div className="shell-header__inner">
        <NavLink to="/catalogo" className="shell-brand" aria-label="NovaMarket, ir al inicio">
          <span aria-hidden="true">🛍️</span> NovaMarket
        </NavLink>

        <nav aria-label="Principal">
          <ul className="shell-nav">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className="shell-nav__link">
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="shell-header__widgets">
          <RemoteMount
            remote="account"
            widget="userMenu"
            basePath="/cuenta"
            label="Menú de usuario"
            compact
          />
          <RemoteMount
            remote="cart"
            widget="badge"
            basePath="/carrito"
            label="Resumen del carrito"
            compact
          />
        </div>
      </div>
    </header>
  );
}
