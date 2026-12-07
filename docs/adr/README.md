# Registro de decisiones de arquitectura (ADR)

Cada decisión significativa se documenta en un ADR inmutable (formato de Michael Nygard / MADR).
Si una decisión cambia, se crea un ADR nuevo que **reemplaza** al anterior; el histórico no se edita.

| ADR                                               | Decisión                                                        | Estado   |
| ------------------------------------------------- | --------------------------------------------------------------- | -------- |
| [ADR-001](ADR-001-integracion-cliente-runtime.md) | Integración en el cliente, en runtime (ESM nativo + manifiesto) | Aceptado |
| [ADR-002](ADR-002-comunicacion-por-eventos.md)    | Comunicación entre dominios por eventos tipados y versionados   | Aceptado |
| [ADR-003](ADR-003-stacks-heterogeneos.md)         | Política tecnológica: un framework por dominio, lista acotada   | Aceptado |
| [ADR-004](ADR-004-fronteras-de-dominio.md)        | Fronteras de dominio y propiedad de los datos                   | Aceptado |

## Plantilla

```md
# ADR-NNN: Título en imperativo

- Estado: Propuesto | Aceptado | Reemplazado por ADR-XXX
- Fecha: AAAA-MM-DD · Decisores: equipos afectados

## Contexto (fuerzas en juego, restricciones, por qué hay que decidir ahora)

## Opciones (alternativas evaluadas con sus pros y contras)

## Decisión (qué se eligió y por qué)

## Consecuencias (positivas, negativas y riesgos aceptados)

## Cumplimiento (cómo se verifica automáticamente que la decisión se respeta)
```
