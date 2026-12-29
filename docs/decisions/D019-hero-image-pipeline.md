# D019 — Pipeline de imágenes del hero

**Fecha:** 2026-12-11 · **Estado:** vigente

## Contexto

F005 debe producir variantes responsive del hero a partir de `assets/hero/hero-original.jpg`
(1600×1200, sRGB, 233 667 bytes, sin EXIF ni perfil ICC) sin tocar el original. Hay que decidir con qué
herramienta, cuándo se ejecuta y qué queda versionado.

## Decisión

- **sharp 0.35.6 como devDependency** (`@typescript`-nada: es tooling de Node). AVIF, WebP y JPEG
  verificados en la instalación real.
- **Generación explícita, salida commiteada**: `npm run images:hero` escribe
  `public/images/hero/*` y `src/data/hero.ts`. El build de producción **no** regenera nada.
- **Ladder declarado en una sola lista** dentro de `scripts/generate-hero-assets.mjs`: 6 variantes
  (desktop 16:9 en 1600/1280/960, portrait 3:4 en 900, mobile ~1:2 en 630/470) × 3 formatos.
- **Recortes por geometría medida, no por `object-fit`**: las cajas de rostro, persona y notebook se
  anotan en píxeles del original y el script rechaza cualquier recorte que las pierda.
- **Nomenclatura fija**: `hero-<clase>-<ancho>.<ext>`, servida en `/images/hero/...`.

## Motivo

Committear las variantes en lugar de generarlas en build deja `npm run build` y la CI libres de
binarios nativos (libvips), hace que el peso entregado sea revisable en el diff, y permite que F007 y
F030 trabajen sobre archivos estables. El costo —~957 kB de binarios en el repo— es irrelevante para un
portafolio y se paga una vez.

sharp en vez de una dependencia de Vite (`vite-imagetools` y similares): el recorte debe ser
determinista y auditable por caja de sujeto, no un filtro de URL resuelto en build.

El JPEG se conserva a pesar de WebP ~99% de soporte: `<picture>` necesita un `<img src>` de última
instancia por breakpoint, y sin él F007 tendría que especializar la variante de fallback.

## Consecuencias

- Cambiar el ladder = editar `VARIANTS`, correr `npm run images:hero` y commitear la salida; los tests
  fallan si el manifiesto y el disco se desincronizan o si un recorte pierde al sujeto.
- `assets/hero/hero-original.jpg` es inmutable: su SHA-256 está fijado en `src/data/hero.ts` y en el
  script; una modificación real de la foto exige actualizar ese hash a conciencia (nueva decisión de
  contenido, no un ajuste).
- El techo de resolución es el original: en un viewport de 2560 px el `hero-desktop-1600` se escala
  ~1.6× por CSS. Es una propiedad de la foto disponible, no del pipeline.
- F030 (auditoría de rendimiento) puede medir sobre archivos estables; si decide otro códec o ladder,
  cambia `VARIANTS` y regenera.
- Las variantes viven en `public/`, así que Cloudflare las sirve como assets estáticos con su
  Content-Type (verificado en el build local; el `wrangler dev` de F031 sirve `dist/` sin transformar).
- **Actualización en F044 ([D023](./D023-hero-led-dot-matrix.md)):** se conserva exactamente esta
  arquitectura de pipeline con `sharp` y variantes commiteadas, cambiando la fuente activa a
  `assets/hero/led dot-matrix black and white.jpeg` (`2688×1512`), ampliando el ladder a **7
  variantes** (se suma `hero-desktop-1920` `1920×1080`, eliminando el techo de 1600 px) normalizadas
  con `.grayscale()` (`AVIF q48`, `WebP q60`, `JPEG q82`) y manteniendo intacto y verificado por
  SHA-256 tanto el master activo como `assets/hero/hero-original.jpg`.
