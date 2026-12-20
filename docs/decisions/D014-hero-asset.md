# D014 — Fotografía definitiva del hero

**Fecha:** 2026-12-08 · **Estado:** reemplazada por [D023](./D023-hero-pixel-art-mosaic.md) (el original histórico `assets/hero/hero-original.jpg` permanece intacto)

## Decisión

Usar la fotografía seleccionada por el usuario, preservada como `assets/hero/hero-original.jpg`.

## Motivo

El documento modificado identifica `IMG-20250518-WA0123.jpg` como imagen definitiva.

## Consecuencias

- El original no se sobrescribe.
- Se generan variantes optimizadas en la feature de assets.
  → Hecho en F005: `npm run images:hero` genera 6 variantes en AVIF/WebP/JPEG bajo
  `public/images/hero/`; el SHA-256 del original queda fijado y verificado en cada corrida.
- La persona está en el sector derecho: el recorte y el texto no deben tapar el rostro.
  → Los recortes se definieron sobre las cajas medidas del sujeto y el pipeline rechaza cualquiera
  que deje afuera rostro, persona o notebook.
- La composición desktop/mobile se valida visualmente.
  → Validada con hojas de recorte e inspección en F005; la composición final con texto es F007.
