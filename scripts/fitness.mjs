#!/usr/bin/env node
/**
 * Funciones de aptitud arquitectónica (architectural fitness functions).
 *
 * Convierten las reglas de gobernanza (docs/GOVERNANCE.md) en verificaciones automáticas que
 * fallan el pipeline. Una regla que no se verifica se erosiona con el tiempo.
 *
 *   node scripts/fitness.mjs            → fronteras + tokens (estático, no requiere build)
 *   node scripts/fitness.mjs --budget   → además, presupuesto de tamaño (requiere `npm run build`)
 *
 * Reglas:
 *   F1 Fronteras   Ninguna app importa código de otra app. Solo se comparte
 *                  @novamarket/contracts y @novamarket/design-tokens.
 *   F2 Tokens      Ningún color literal (#hex, rgb, hsl) fuera de packages/design-tokens.
 *   F3 Presupuesto Cada remoteEntry.js pesa ≤ 50 kB gzip (el Shell ≤ 100 kB).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = resolve(import.meta.dirname, '..');
const APPS_DIR = join(ROOT, 'apps');
const SOURCE_EXT = /\.(ts|tsx|vue|svelte|css)$/;
const SHARED_PACKAGES = new Set(['@novamarket/contracts', '@novamarket/design-tokens']);
const BUDGETS_KB = { shell: 100, 'mfe-catalog': 50, 'mfe-cart': 50, 'mfe-account': 50 };

const apps = readdirSync(APPS_DIR).filter((d) => statSync(join(APPS_DIR, d)).isDirectory());
const violations = [];
const report = (rule, file, line, message) =>
  violations.push(`  ${rule}  ${relative(ROOT, file)}:${line}  ${message}`);

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (entry === 'node_modules' || entry === 'dist') return [];
    return statSync(full).isDirectory() ? walk(full) : SOURCE_EXT.test(entry) ? [full] : [];
  });
}

const IMPORT_RE =
  /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(?\s*['"]([^'"]+)['"]/g;
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/g;

for (const app of apps) {
  for (const file of walk(join(APPS_DIR, app, 'src'))) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((text, i) => {
      // F1: fronteras entre aplicaciones
      for (const match of text.matchAll(IMPORT_RE)) {
        const spec = match[1] ?? match[2];
        if (spec.startsWith('@novamarket/')) {
          const pkg = spec.split('/').slice(0, 2).join('/');
          if (!SHARED_PACKAGES.has(pkg)) {
            report('F1', file, i + 1, `importa "${spec}": solo se permiten contratos y tokens`);
          }
        } else if (spec.startsWith('.')) {
          const target = resolve(file, '..', spec);
          const ownApp = join(APPS_DIR, app) + sep;
          if (target.startsWith(APPS_DIR + sep) && !target.startsWith(ownApp)) {
            report('F1', file, i + 1, `importa código de otra app ("${spec}")`);
          }
        }
      }
      // F2: colores solo desde design tokens (se ignoran pruebas y comentarios de línea)
      if (!/\.test\.ts$/.test(file) && !/^\s*(\/\/|\*)/.test(text)) {
        for (const match of text.matchAll(COLOR_RE)) {
          report('F2', file, i + 1, `color literal "${match[0]}": usa una variable --nm-*`);
        }
      }
    });
  }
}

// F3: presupuesto de tamaño de los artefactos desplegables
const sizes = [];
if (process.argv.includes('--budget')) {
  for (const [app, maxKb] of Object.entries(BUDGETS_KB)) {
    const dist = join(APPS_DIR, app, 'dist');
    const files =
      app === 'shell'
        ? existsSync(join(dist, 'assets'))
          ? readdirSync(join(dist, 'assets'))
              .filter((f) => f.endsWith('.js'))
              .map((f) => join(dist, 'assets', f))
          : []
        : [join(dist, 'remoteEntry.js')].filter(existsSync);
    if (files.length === 0) {
      report('F3', join(APPS_DIR, app), 0, 'no hay build: ejecuta `npm run build` primero');
      continue;
    }
    const kb = files.reduce((acc, f) => acc + gzipSync(readFileSync(f)).length, 0) / 1024;
    sizes.push(`  ${app.padEnd(12)} ${kb.toFixed(1).padStart(6)} kB gzip  (máx ${maxKb} kB)`);
    if (kb > maxKb) report('F3', files[0], 0, `${kb.toFixed(1)} kB gzip supera ${maxKb} kB`);
  }
}

console.info('Funciones de aptitud arquitectónica');
console.info(`  F1 Fronteras entre ${apps.length} apps · F2 Colores solo desde tokens`);
if (sizes.length) console.info(`  F3 Presupuesto de tamaño:\n${sizes.join('\n')}`);

if (violations.length > 0) {
  console.error(`\n✖ ${violations.length} violación(es):\n${violations.join('\n')}`);
  process.exit(1);
}
console.info('✔ Todas las reglas se cumplen');
