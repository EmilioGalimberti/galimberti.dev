# D007 — Alcance de efectos gráficos

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

Primera versión del halftone con CSS/SVG. Sin Three.js/WebGL y sin Canvas inicialmente.

## Motivo

La experiencia es 2D; estas opciones reducen peso, consumo y complejidad.

## Consecuencias

Canvas solo se evalúa en una feature posterior explícita si la aproximación no alcanza. GSAP se
reserva para secuencias; CSS resuelve microinteracciones.

→ Confirmado en F008/F009 y actualizado en F044 ([D023](./D023-hero-led-dot-matrix.md)): el hero
usa la trama LED dot-matrix nativa en el master B&N `2688×1512` (sin doble trama oscura en reposo)
y resuelve la interacción azul al cursor únicamente con CSS/SVG (`.hero-cursor-chroma`,
`.hero-cursor-field` y máscara SVG `heroCursorFaceMask` como `data:` URI), sin Canvas, sin WebGL y
sin dependencias adicionales.
