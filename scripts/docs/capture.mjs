#!/usr/bin/env node
/**
 * Regenera las capturas de docs/img a partir de la aplicación real (evidencia reproducible).
 * Requiere los 4 despliegues en ejecución:  npm run build && npm start   (en otra terminal)
 *
 *   node scripts/docs/capture.mjs [baseURL]
 */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

/** remoteEntry del dominio Carrito, tanto en local (:5175) como en GitHub Pages (/mfe/cart/). */
const isCartEntry = (url) =>
  (url.port === '5175' && url.pathname === '/remoteEntry.js') ||
  url.pathname.endsWith('/mfe/cart/remoteEntry.js');

const BASE = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const OUT = resolve(import.meta.dirname, '../../docs/img');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();
const shot = async (name) => {
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  console.info(`  ✓ ${name}.png`);
};

try {
  await page.goto(`${BASE}/`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/catalogo`);
  await page.getByTestId('product-p-001').waitFor();
  await page.getByTestId('product-p-001').getByRole('button', { name: 'Agregar' }).click();
  await page.getByTestId('product-p-004').getByRole('button', { name: 'Agregar' }).click();
  await page.getByText('agregado al carrito').first().waitFor();
  await shot('01-catalogo');

  await page.goto(`${BASE}/catalogo/p-010`);
  await page.getByTestId('product-detail').waitFor();
  await shot('02-detalle');

  await page.goto(`${BASE}/carrito`);
  await page.getByTestId('cart-line-p-001').waitFor();
  await shot('03-carrito');

  await page.goto(`${BASE}/cuenta`);
  await page.getByTestId('email').fill('demo@novamarket.co');
  await page.getByTestId('password').fill('demo123');
  await shot('04-login');
  await page.getByTestId('login-submit').click();
  await page.getByTestId('user-menu').filter({ hasText: 'Demo' }).waitFor();

  await page.goto(`${BASE}/carrito`);
  await page.getByTestId('checkout').click();
  await page.getByTestId('orders').waitFor();
  await shot('05-pedidos');

  await page.goto(`${BASE}/estado`);
  await page.locator('.shell-pill--ready').nth(2).waitFor();
  await shot('06-estado');

  const broken = await context.newPage();
  await broken.route(isCartEntry, (r) => r.abort());
  await broken.goto(`${BASE}/carrito`);
  await broken.getByRole('alert').waitFor();
  await broken.screenshot({ path: join(OUT, '07-resiliencia.png') });
  console.info('  ✓ 07-resiliencia.png');
  await broken.close();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/catalogo`);
  await page.getByTestId('product-p-001').waitFor();
  await shot('08-movil');
} finally {
  await browser.close();
}
