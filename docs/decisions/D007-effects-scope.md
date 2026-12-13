# D007 — Alcance de efectos gráficos

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

Primera versión del halftone con CSS/SVG. Sin Three.js/WebGL y sin Canvas inicialmente.

## Motivo

La experiencia es 2D; estas opciones reducen peso, consumo y complejidad.

## Consecuencias

Canvas solo se evalúa en una feature posterior explícita si la aproximación no alcanza. GSAP se
reserva para secuencias; CSS resuelve microinteracciones.

→ Confirmado en F008: el semitono del hero salió completo con CSS/SVG —dos subretículas de
`radial-gradient` más una máscara SVG generada por `src/lib/halftone.ts`, aplicada como `data:`
URI—. No hizo falta Canvas ni WebGL, y no se sumó ninguna dependencia.
