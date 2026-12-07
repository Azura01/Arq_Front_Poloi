# ADR-001: Integrar los microfrontends en el cliente, en tiempo de ejecución

- Estado: Aceptado
- Fecha: 2026-11-20 · Decisores: Plataforma, Catálogo, Checkout, Clientes

## Contexto

NovaMarket pasará de 1 a 3 equipos de producto en 12 meses (5–6 en 24). La prioridad del negocio es
que cada equipo **despliegue a diario y de forma independiente** sin degradar la experiencia de SPA
que los usuarios ya conocen. Los equipos tienen stacks distintos (Vue, Svelte, Lit) y el Shell es React.

## Opciones

| Opción                                        | A favor                                                         | En contra                                                                |
| --------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Cliente runtime (ESM nativo + manifiesto)** | Estándar del navegador; sin acoplar el bundler; versión por URL | Cada remoto trae su runtime; SEO depende del render en cliente           |
| Cliente con Module Federation                 | Comparte dependencias (una copia de React)                      | Acopla a un bundler/plugin; su ventaja se pierde con stacks heterogéneos |
| Servidor (SSI/ESI/SSR por fragmentos)         | Mejor primer render y SEO                                       | Requiere servidor de composición; interacción SPA más pobre              |
| iframe                                        | Aislamiento total de estilos y fallos                           | Accesibilidad, responsive, deep-linking y comunicación deficientes       |

Comparación cualitativa:

| Criterio                        | Cliente (runtime, ESM + manifiesto) | Servidor (SSI/ESI, SSR)            | iframe                    |
| ------------------------------- | ----------------------------------- | ---------------------------------- | ------------------------- |
| Despliegue independiente        | ✅ Total                            | ✅ Total                           | ✅ Total                  |
| Stacks heterogéneos             | ✅                                  | ✅                                 | ✅                        |
| Experiencia SPA / transiciones  | ✅ Fluida                           | ⚠️ Recargas o hidratación compleja | ❌ Pobre                  |
| Comunicación entre MFE          | ✅ Eventos del DOM                  | ⚠️ Limitada en el cliente          | ⚠️ `postMessage`          |
| SEO / primer render             | ⚠️ Depende de JS                    | ✅ Excelente                       | ❌ Malo                   |
| Aislamiento de fallos y estilos | ⚠️ Requiere disciplina              | ✅ Alto                            | ✅ Máximo                 |
| Infraestructura requerida       | ✅ Solo hosting estático            | ❌ Servidor de composición         | ✅ Estático               |
| Accesibilidad / responsive      | ✅                                  | ✅                                 | ❌ Scroll y foco anidados |

Matriz ponderada (documento, Tabla 5): cliente runtime 4,50 · Module Federation 4,35 · servidor 3,55 ·
iframe 3,40. **Análisis de sensibilidad** (subiendo el peso de "rendimiento inicial / SEO" y
redistribuyendo el resto en proporción): la opción elegida se mantiene primera hasta ≈ 26 %; entre
27 % y 52 % gana Module Federation y desde ≈ 53 % gana la composición en servidor. Con pesos iguales
también gana (4,43). La decisión es robusta para el escenario actual, y el umbral indica cuándo revisarla.

## Decisión

Integración en el cliente en tiempo de ejecución: el Shell lee `mfe-manifest.json` del ambiente,
importa con `import()` el `remoteEntry.js` de cada dominio y lo monta mediante el contrato agnóstico
`mount / update / unmount` (`packages/contracts/src/lifecycle.ts`).

## Consecuencias

- ✅ Publicar o revertir un dominio = cambiar una URL en el manifiesto; el Shell no se recompila.
- ✅ Cada equipo elige y actualiza su framework sin coordinar con los demás.
- ⚠️ Cada remoto empaqueta su runtime → se impone un presupuesto de 50 kB gzip por remoto.
- ⚠️ SEO del Catálogo limitado → si el canal orgánico gana peso se evaluará pre-render/SSR solo para
  Catálogo (modelo híbrido), sin cambiar el contrato.

## Cumplimiento

- Validación del contrato en runtime (`isRemoteModule`) y prueba de contrato en el pipeline de cada
  dominio (`remoteEntry.contract.test.ts`).
- Presupuesto de tamaño: `npm run fitness:budget` (CI) y paso de presupuesto en `_remote-pipeline.yml`.
- E2E sobre los 4 despliegues reales (`e2e/shop-flow.spec.ts`).
