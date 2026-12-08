# D002 — Tailwind + tokens + CSS específico

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

- Tailwind para layout, responsive, espaciado, tipografía y estilos comunes.
- Variables CSS para tokens.
- CSS propio para halftone, máscaras, SVG y efectos especiales.

## Motivo

Tailwind acelera lo repetitivo, pero no elimina CSS en efectos personalizados. Se reemplaza la propuesta inicial de CSS Modules para todo; no se mantienen dos sistemas compitiendo para el mismo estilo.

## Consecuencias

Los efectos quedan aislados. Las decisiones de color y tipografía viven en tokens, no dispersas en componentes.
