# D007 — Alcance de efectos gráficos

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

Primera versión del halftone con CSS/SVG. Sin Three.js/WebGL y sin Canvas inicialmente.

## Motivo

La experiencia es 2D; estas opciones reducen peso, consumo y complejidad.

## Consecuencias

Canvas solo se evalúa en una feature posterior explícita si la aproximación no alcanza. GSAP se reserva para secuencias; CSS resuelve microinteracciones.
