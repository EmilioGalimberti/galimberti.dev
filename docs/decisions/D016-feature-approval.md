# D016 — Una feature activa y `done` solo por el usuario

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

El usuario selecciona la feature. El agente trabaja una por vez, puede llevarla a `review`, pero solo la marca `done` tras confirmación explícita.

## Motivo

Control humano del alcance y del cierre sin exigir que el usuario revise detalles técnicos de frontend.

## Consecuencias

- Máximo una `in_progress`.
- No autoavance.
- CI, PR, merge o deploy no equivalen a aprobación.
- `approval` registra la confirmación.
- `currentFeatureId` se limpia al aceptar.
- El agente sigue sin mergear su PR según Git workflow.
