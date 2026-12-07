import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@novamarket/design-tokens/tokens.css';
import './styles.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('No se encontró #root');

createRoot(rootElement).render(
  <StrictMode>
    {/* basename permite publicar el Shell bajo una sub-ruta (p. ej. GitHub Pages). */}
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
