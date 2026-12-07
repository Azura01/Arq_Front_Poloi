import { Link, Navigate, Route, Routes, useNavigate } from 'react-router';
import { Header } from './components/Header';
import { RemoteMount } from './components/RemoteMount';
import { Toaster } from './components/Toaster';
import { useBusEvent } from './hooks/useBusEvent';
import { StatusPage } from './pages/StatusPage';

function NotFound() {
  return (
    <section className="shell-page">
      <h1>Página no encontrada</h1>
      <Link to="/catalogo">Volver al catálogo</Link>
    </section>
  );
}

/**
 * Enrutamiento de primer nivel: el Shell decide QUÉ dominio se muestra;
 * cada microfrontend decide CÓMO se ven sus sub-rutas (p. ej. /catalogo/:id).
 */
export function App() {
  const navigate = useNavigate();
  useBusEvent('nav:navigate', ({ path }) => navigate(path));

  return (
    <>
      <a href="#main" className="shell-skip-link">
        Saltar al contenido
      </a>
      <Header />
      <main id="main" className="shell-main">
        <Routes>
          <Route path="/" element={<Navigate to="/catalogo" replace />} />
          <Route
            path="/catalogo/*"
            element={<RemoteMount remote="catalog" basePath="/catalogo" label="Catálogo" />}
          />
          <Route
            path="/carrito"
            element={<RemoteMount remote="cart" basePath="/carrito" label="Carrito" />}
          />
          <Route
            path="/cuenta/*"
            element={<RemoteMount remote="account" basePath="/cuenta" label="Mi cuenta" />}
          />
          <Route path="/estado" element={<StatusPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="shell-footer">
        NovaMarket · Arquitectura de microfrontends (React · Vue · Svelte · Lit)
      </footer>
      <Toaster />
    </>
  );
}
