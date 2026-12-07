import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('flujo completo entre los 4 microfrontends: catálogo → carrito → login → pedido', async ({
  page,
}) => {
  await page.goto('/');

  // Shell (React) redirige al Catálogo (Vue)
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible();
  await expect(page.getByTestId('cart-badge')).toContainText('0'); // widget Svelte en header
  await expect(page.getByTestId('login-link')).toBeVisible(); // widget Lit en header

  // Buscar y filtrar (Vue)
  await page.getByTestId('search').fill('cafe');
  await expect(page.locator('[data-testid^="product-"]')).toHaveCount(2);
  await page.getByTestId('search').fill('');

  // Agregar al carrito: comando cart:add-item (Vue → Svelte)
  await page.getByTestId('product-p-001').getByRole('button', { name: 'Agregar' }).click();
  await page.getByTestId('product-p-004').getByRole('button', { name: 'Agregar' }).click();
  await expect(page.getByTestId('cart-badge')).toContainText('2');
  // La confirmación la publica Carrito (dueño del comando) vía ui:notify → Toaster del Shell
  await expect(page.getByText('agregado al carrito').first()).toBeVisible();

  // Detalle de producto (sub-ruta interna del Catálogo)
  await page.getByRole('link', { name: 'Clean Architecture' }).click();
  await expect(page).toHaveURL(/\/catalogo\/p-010$/);
  await expect(page.getByTestId('product-detail')).toBeVisible();

  // Carrito (Svelte)
  await page.getByTestId('cart-badge').click();
  await expect(page).toHaveURL(/\/carrito$/);
  await expect(page.getByTestId('cart-line-p-001')).toBeVisible();
  await page.getByTestId('cart-line-p-001').getByRole('button', { name: 'Aumentar' }).click();
  await expect(page.getByTestId('cart-badge')).toContainText('3');

  // Checkout sin sesión → redirige a Cuenta (Lit)
  await page.getByTestId('checkout').click();
  await expect(page).toHaveURL(/\/cuenta$/);

  // Login (Lit, Shadow DOM: Playwright lo atraviesa automáticamente)
  await page.getByTestId('email').fill('demo@novamarket.co');
  await page.getByTestId('password').fill('demo123');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('user-menu')).toContainText('Demo'); // auth:changed → widget header

  // Confirmar pedido: evento order:placed (Svelte → Lit)
  await page.getByTestId('cart-badge').click();
  await page.getByTestId('checkout').click();
  await expect(page).toHaveURL(/\/cuenta\/pedidos$/);
  await expect(page.getByTestId('orders')).toContainText('Café de origen Huila');
  await expect(page.getByTestId('cart-badge')).toContainText('0');
});

test('la sesión y el carrito persisten al recargar', async ({ page }) => {
  await page.goto('/cuenta');
  await page.getByTestId('email').fill('ana@novamarket.co');
  await page.getByTestId('password').fill('secreto1');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('user-menu')).toContainText('Ana');

  await page.goto('/catalogo');
  await page.getByTestId('product-p-008').getByRole('button', { name: 'Agregar' }).click();
  await page.reload();

  await expect(page.getByTestId('user-menu')).toContainText('Ana');
  await expect(page.getByTestId('cart-badge')).toContainText('1');
});

test('resiliencia: si un remoto falla, el resto de la tienda sigue funcionando', async ({
  page,
}) => {
  await page.route('http://localhost:5175/remoteEntry.js', (route) => route.abort());
  await page.goto('/carrito');

  await expect(page.getByRole('alert')).toContainText('no está disponible');
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();

  // Los demás dominios siguen operativos
  await page.getByRole('link', { name: 'Catálogo' }).click();
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible();
  await expect(page.getByTestId('login-link')).toBeVisible();

  // Recuperación cuando el servicio vuelve
  await page.getByRole('link', { name: 'Carrito' }).click();
  await expect(page.getByRole('alert')).toContainText('no está disponible');
  await page.unroute('http://localhost:5175/remoteEntry.js');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { name: 'Tu carrito' })).toBeVisible();

  // El widget del header (sin botón de reintento) se auto-recupera al navegar
  await page.getByRole('link', { name: 'Catálogo' }).click();
  await expect(page.getByTestId('cart-badge')).toBeVisible();
});

test('sin falsos positivos: si Carrito no está disponible, Catálogo no confirma la compra', async ({
  page,
}) => {
  await page.route('http://localhost:5175/remoteEntry.js', (route) => route.abort());
  await page.goto('/catalogo');

  await page.getByTestId('product-p-001').getByRole('button', { name: 'Agregar' }).click();

  // Nadie procesó el comando, así que nadie lo confirma: no aparece un "agregado" engañoso.
  // Medición única (sin reintentos): toHaveCount(0) esperaría a que el aviso desaparezca solo.
  await page.waitForTimeout(500);
  expect(await page.getByText('agregado al carrito').count()).toBe(0);
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible();
});

test('página de estado reporta los 3 remotos cargados', async ({ page }) => {
  await page.goto('/estado');
  await expect(page.locator('.shell-pill--ready')).toHaveCount(3);
  await expect(page.getByText('Vue 3')).toBeVisible();
  await expect(page.getByText('Svelte 5')).toBeVisible();
  await expect(page.getByText('Lit 3 (Web Components)')).toBeVisible();
});
