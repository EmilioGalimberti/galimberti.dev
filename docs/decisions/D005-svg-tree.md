# D005 — Árbol SVG basado en datos

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

Ilustración SVG por capas, nodos tipados y previews HTML cuando faciliten accesibilidad.

## Motivo

SVG permite paths animables, escala y composición artística sin perder enlaces semánticos.

## Alternativas descartadas

- PNG con hotspots: responsive y animación frágiles.
- Canvas: más trabajo de accesibilidad.
- Three.js: innecesario para 2D.

## Consecuencias

El arte debe exportarse limpio. Mobile tiene representación simplificada y lista equivalente; posiciones manuales son aceptables en el MVP.
