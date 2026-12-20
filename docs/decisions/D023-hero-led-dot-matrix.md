# D023 — Hero LED dot-matrix a color de alta resolución y campo LED reactivo

**Fecha:** 2026-12-19 · **Estado:** vigente (reemplaza a [D014](./D014-hero-asset.md); implementado en F044)

## Contexto

En las aprobaciones de `F007` y `F009`, Emilio dejó explícitamente pendiente mejorar la calidad de la imagen del hero (el JPG anterior de 1600×1200 había motivado pasar la foto a blanco y negro en `F009`). Posteriormente preparó una nueva pieza definitiva de alta resolución (`2688×1512`, 16:9 nativo) con estilo **LED dot-matrix luminoso a color** (`assets/hero/heroLED Dot-Matrix-Halftone luminoso.jpeg`), manteniendo el rostro nítido y cálido y el sujeto a la derecha.

## Decisión

1. **Fuente activa de alta resolución (`2688×1512`):** adoptar `assets/hero/heroLED Dot-Matrix-Halftone luminoso.jpeg` como master del pipeline `npm run images:hero`, **preservando intacto** el original histórico `assets/hero/hero-original.jpg` (SHA-256 verificado en ambos archivos).
2. **Ladder responsive hasta Full HD (`1920×1080`):** generar 7 variantes × 3 formatos (`AVIF`, `WebP`, `JPEG` = 21 archivos) en `public/images/hero/`, incorporando `hero-desktop-1920` (`1920×1080`) junto a `1600`, `1280`, `960`, `portrait-900`, `mobile-630` y `mobile-470`, todos derivados sin upscale sobre cajas medidas al píxel (`rostro [1630, 580, 1860, 920]`, `persona [1350, 580, 2150, 1400]`, `notebook [1505, 1005, 2030, 1355]`).
3. **Escenario contenido a proporción nativa + color integrado (sin bloque duro ni círculos gigantes):** retirar `grayscale(1)` para conservar el azul LED del cielo y el tono cálido del rostro. La sección ocupa el primer viewport completo sobre `--color-canvas` (`#080b10`), mientras la fotografía vive en un escenario contenido (`.hero-stage`) a su proporción nativa (`16:9` completo en desktop alineado a `--page-max` `72rem` → `1152×648`, con los 4 bordes difuminados hacia `#080b10`). Esto evita recortar la imagen `1920×1080` y reduce el tamaño aparente de cada punto LED a `~5.7 px` (frente a `~9.6 px` a `100vw`), haciendo que el ojo perciba una pantalla LED dot-matrix fina y nítida en lugar de círculos sobredimensionados.
4. **Sin doble trama oscura en reposo; campo LED ortogonal al cursor:** como la fotografía ya posee una retícula LED ortogonal limpia (`~13.38 px` en el master), se retira la capa estática oscura `.hero-halftone` (`multiply`) que competiría generando moiré. En puntero fino sin `prefers-reduced-motion`, el cursor potencia el efecto de pantalla LED dentro de `.hero-stage` mediante dos capas CSS sin Canvas/WebGL ni `setState`:
   - `.hero-cursor-field` (`mix-blend-mode: screen`): matriz ortogonal cuadrada de micro-diodos azules (`--color-brand` / `--color-brand-hover`) + halo de retroiluminación suave + onda expansiva al click sobre zonas oscuras y medias.
   - `.hero-cursor-chroma` (`mix-blend-mode: multiply`): realce cromático azul sutil que energiza los píxeles LED luminosos del cielo/ventana bajo el cursor.
   Ambas capas comparten la máscara SVG `heroCursorFaceMask` que deja despejado el rostro y protege la franja del texto, y permanecen ocultas (`display: none`) en reposo, touch y `prefers-reduced-motion: reduce`.

## Motivo

- Resuelve definitivamente la limitación de resolución y nitidez del hero hasta pantallas Full HD (`1920×1080`).
- Recupera el color original integrado al tema carbón (`D010`) evitando la sensación de recuadro recortado.
- Evita moiré al no superponer una trama diagonal oscura sobre una pantalla LED ortogonal nativa, y en su lugar refuerza el lenguaje visual LED en la interacción del puntero.

## Consecuencias

- `assets/hero/hero-original.jpg` permanece intacto en el repositorio como respaldo histórico de `F005`/`D014`.
- `index.html`, `src/data/hero.ts`, `src/lib/hero.ts`, `src/lib/halftone.ts`, `src/components/Hero.tsx` y `src/styles/hero.css` reflejan las 7 variantes, las nuevas cajas del sujeto y el campo LED interactivo.
- Los tests unitarios y E2E del hero (`hero-assets.test.ts`, `hero.test.ts`, `halftone.test.ts`, `halftone-cursor.test.tsx`, `hero.spec.ts`, `halftone.spec.ts`, `halftone-cursor.spec.ts`) auditan integridad de ambos masters, color real, ausencia de moiré, contraste AA, protección del rostro, una sola imagen descargada como LCP y CLS `< 0.001`.
