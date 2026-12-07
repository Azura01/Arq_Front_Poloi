# ADR-003: Un framework por dominio, dentro de una lista acotada

- Estado: Aceptado
- Fecha: 2026-11-22 · Decisores: Plataforma (con consulta a todos los equipos)

## Contexto

La autonomía tecnológica es un beneficio de los microfrontends, pero sin límites produce
fragmentación: más runtimes que descargar, más costo cognitivo y menos movilidad entre equipos.

## Decisión

Stack por dominio en el prototipo:

| Dominio  | Stack    | Justificación                                                               |
| -------- | -------- | --------------------------------------------------------------------------- |
| Shell    | React 19 | Ecosistema maduro para enrutamiento, error boundaries y composición.        |
| Catálogo | Vue 3    | Plantillas declarativas y reactividad fina para listas, filtros y búsqueda. |
| Carrito  | Svelte 5 | Compilado, muy liviano; ideal para un widget siempre visible (badge).       |
| Cuenta   | Lit 3    | Web Components estándar con Shadow DOM: máximo aislamiento para identidad.  |

Reglas:

- Lista de tecnologías aprobadas: **React, Vue, Svelte y Lit (Web Components)**, con TypeScript estricto.
- **Un solo framework por dominio** (no se mezclan dentro de un mismo remoto).
- Agregar un framework nuevo requiere un ADR que justifique el beneficio frente al costo.
- Recomendación de evolución: **converger a 1–2 frameworks** y reservar la heterogeneidad para
  migraciones graduales (patrón _strangler fig_).
- Todo lo transversal es agnóstico: contratos en TypeScript sin dependencias y tokens en CSS.

## Consecuencias

- ✅ El prototipo demuestra que el contrato es agnóstico (4 frameworks conviven sin conocerse).
- ⚠️ En producción, 4 runtimes es un costo real (≈ 66 kB gzip entre los 3 remotos); por eso la
  recomendación de convergencia y el presupuesto por remoto.

## Cumplimiento

- Revisión de `package.json` por CODEOWNERS (Plataforma revisa `/packages/` y `/.github/`).
- Presupuesto de tamaño F3 en CI.
