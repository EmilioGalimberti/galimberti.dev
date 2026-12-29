# D023 — Hero LED dot-matrix B&N de alta resolución a borde completo

**Fecha:** 2026-12-29 · **Estado:** vigente (reemplaza a [D014](./D014-hero-asset.md); implementado en F044)

## Contexto

En las aprobaciones de `F007` y `F009`, Emilio dejó pendiente mejorar la resolución y estética del hero respecto del JPG inicial de 1600×1200. Tras evaluar varias variantes de estilo (LED color en caja contenida y pixel-art en mosaico) y comprobar qué estética armonizaba mejor con el resto del portafolio oscuro y sobrio, eligió como pieza definitiva `assets/hero/led dot-matrix black and white.jpeg` (`2688×1512`, 16:9 nativo, retícula LED ortogonal exacta de 7 px / 384×216 puntos) manteniendo las proporciones full-bleed originales del hero (`F007`) para que la imagen sea parte completa del primer viewport.

## Decisión

1. **Fuente activa de alta resolución (`2688×1512`):** adoptar `assets/hero/led dot-matrix black and white.jpeg` como master del pipeline `npm run images:hero`, **preservando intacto** el original histórico `assets/hero/hero-original.jpg` (SHA-256 verificado en ambos archivos).
2. **Ladder responsive hasta Full HD (`1920×1080`):** generar 7 variantes monocromáticas (`.grayscale()`, AVIF q48 / WebP q60 / JPEG q82) × 3 formatos (`AVIF`, `WebP`, `JPEG` = 21 archivos) en `public/images/hero/`, incorporando `hero-desktop-1920` (`1920×1080`) junto a `1600`, `1280`, `960`, `portrait-900`, `mobile-630` y `mobile-470`, todos derivados sin upscale sobre cajas medidas al píxel (`rostro [1625, 570, 1865, 915]`, `persona [1350, 570, 2150, 1400]`, `notebook [1505, 1005, 2030, 1350]`).
3. **Proporciones full-bleed e integración monocromática sobre `--color-canvas`:** mantener la sección `min-h: calc(100dvh - var(--shell-header))` y la imagen a borde completo (`object-cover` sin caja contenida ni viñeta derecha en desktop). Aplicar `grayscale(1) brightness(0.92) contrast(1.04)` para armonizar las luces altas con `--color-ink` sin oscurecer el rostro, junto con un fundido superior discreto bajo el header y los degradados izquierdo/inferior hacia `--color-canvas` (anclados en `rem` en portrait y teléfono) que garantizan contraste WCAG AA/AAA detrás del nombre y rol.
4. **Sin doble trama oscura en reposo; colorización azul LED al cursor:** como la ilustración ya trae su propia retícula LED dot-matrix ortogonal (período de 7.0 px en el master), se retira la capa estática oscura `.hero-halftone` (`multiply`) para evitar moiré. Con puntero fino y sin `prefers-reduced-motion`, la interacción sin Canvas/WebGL ni `setState` actúa en dos capas complementarias:
   - `.hero-cursor-chroma` (`mix-blend-mode: multiply`): tiñe directamente en azul tecnológico (`--color-brand`) los puntos claros de la trama LED bajo el cursor, su estela y la onda de click, dejando los fondos oscuros intactos.
   - `.hero-cursor-field` (`mix-blend-mode: screen`): despierta una matriz ortogonal sutil de micro-puntos circulares y retroiluminación azul sobre las zonas de sombra profunda.
   Ambas capas comparten la máscara SVG `heroCursorFaceMask` que despeja el rostro y protege la franja del texto, y permanecen ocultas (`display: none`) en reposo, touch y `prefers-reduced-motion: reduce`.

## Motivo

- Resuelve la nitidez y resolución del hero hasta pantallas Full HD (`1920×1080`) con una estética técnica de puntos circulares que dialoga de forma coherente con el resto del portafolio oscuro (`D010`) y la tipografía Geist (`D011`).
- Conserva la presencia full-bleed original del hero para que la imagen sea completamente parte del primer viewport, reservando el azul tecnológico como único acento cromático interactivo.
- Evita moiré al no superponer una segunda retícula en reposo y aprovecha el blanco y negro neutro de la matriz LED para que el puntero ilumine en azul los propios puntos de la escena, con un LCP liviano (~118 kB AVIF en 1600w).

## Consecuencias

- `assets/hero/hero-original.jpg` permanece intacto en el repositorio como respaldo histórico de `F005`/`D014`.
- `index.html`, `src/data/hero.ts`, `src/lib/hero.ts`, `src/lib/halftone.ts`, `src/components/Hero.tsx` y `src/styles/hero.css` reflejan las 7 variantes, las cajas medidas del sujeto, la composición full-bleed y la interacción azul sobre la matriz LED.
- Los tests unitarios y E2E del hero (`hero-assets.test.ts`, `hero.test.ts`, `halftone.test.ts`, `halftone-cursor.test.tsx`, `hero.spec.ts`, `halftone.spec.ts`, `halftone-cursor.spec.ts`) auditan integridad de ambos masters, monocromía neutra, período LED de 7.0 px sin moiré, contraste AA, protección del rostro, una sola imagen descargada como LCP y CLS `< 0.001`.
