#!/usr/bin/env node
/**
 * Ensambla el ambiente "github-pages" a partir de los 4 artefactos ya compilados.
 *
 * Cada microfrontend conserva su artefacto propio en una ruta separada (/mfe/<dominio>/), tal
 * como si viviera en el CDN de su equipo; el Shell solo conoce el manifiesto del ambiente.
 * Promover o revertir una versión de un dominio = cambiar su URL en ese manifiesto.
 *
 *   npm run build -w @novamarket/shell -- --base=/<repo>/
 *   npm run build -w @novamarket/mfe-catalog -w @novamarket/mfe-cart -w @novamarket/mfe-account
 *   node scripts/assemble-pages.mjs            → genera ./site
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const SITE = join(ROOT, 'site');
const REMOTES = {
  catalog: { app: 'mfe-catalog', framework: 'Vue 3', css: true },
  cart: { app: 'mfe-cart', framework: 'Svelte 5', css: true },
  account: { app: 'mfe-account', framework: 'Lit 3 (Web Components)', css: false },
};

const shellDist = join(ROOT, 'apps/shell/dist');
if (!existsSync(join(shellDist, 'index.html'))) {
  console.error('✖ Falta apps/shell/dist: compila primero el Shell.');
  process.exit(1);
}

rmSync(SITE, { recursive: true, force: true });
mkdirSync(SITE, { recursive: true });
cpSync(shellDist, SITE, { recursive: true });

const remotes = {};
for (const [name, { app, framework, css }] of Object.entries(REMOTES)) {
  const dist = join(ROOT, 'apps', app, 'dist');
  if (!existsSync(join(dist, 'remoteEntry.js'))) {
    console.error(`✖ Falta ${app}/dist/remoteEntry.js: compila primero el remoto.`);
    process.exit(1);
  }
  cpSync(dist, join(SITE, 'mfe', name), { recursive: true });
  remotes[name] = {
    entry: `mfe/${name}/remoteEntry.js`,
    styles: css ? [`mfe/${name}/remoteEntry.css`] : [],
    framework,
  };
}

// Manifiesto del ambiente: rutas relativas al propio manifiesto.
writeFileSync(
  join(SITE, 'mfe-manifest.json'),
  `${JSON.stringify({ environment: 'github-pages', remotes }, null, 2)}\n`,
);
// GitHub Pages no tiene reescrituras: 404.html = index.html habilita las rutas profundas de la SPA.
writeFileSync(join(SITE, '404.html'), readFileSync(join(SITE, 'index.html')));
writeFileSync(join(SITE, '.nojekyll'), '');

console.info(`✔ Sitio ensamblado en ${SITE} (shell + ${Object.keys(remotes).length} remotos)`);
