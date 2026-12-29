# Hero

Especificación vigente del primer viewport de la home (consolidada en F044 / [D023](./decisions/D023-hero-led-dot-matrix.md); reemplaza las variantes y capas intermedias de F005/F007/F008/F009).

## Composición

- Ocupa el primer viewport completo bajo el header estático: `min-h: calc(100dvh - var(--shell-header))` ([D012](./decisions/D012-static-header.md)).
- Master activo: `assets/hero/led dot-matrix black and white.jpeg` (`2688×1512`, 16:9 nativo, retícula LED ortogonal exacta de `7.0 px` / `384×216` puntos, [D023](./decisions/D023-hero-led-dot-matrix.md)).
- Original histórico preservado intacto: `assets/hero/hero-original.jpg` (`1600×1200`, SHA-256 verificado por el pipeline y tests, [D014](./decisions/D014-hero-asset.md)).
- Texto en la zona libre del encuadre (columna izquierda) **alineado hacia el sujeto** ([D020](./decisions/D020-hero-composition.md)):

```text
Galimberti, Emilio Andrés
Estudiante de Ingeniería en Sistemas
```

- Indicador de scroll discreto y decorativo (`aria-hidden`, sin `href` hasta F021/F022).
- Header no persistente; no acompaña al usuario al salir del hero.

La escena muestra a Emilio sentado con la notebook en el sector derecho. Reglas de encuadre y legibilidad:

- Preservar rostro, persona y notebook en todos los recortes.
- Intersección nula (`0 px²`) entre el rostro y la tipografía u overlays.
- Mantener contraste WCAG AA ≥ 4.5:1 sobre los píxeles reales detrás de nombre y rol.
- El contenido inicial llega prerenderizado en HTML y CSS (F012 / [D021](./decisions/D021-static-prerender.md)), sin depender de JS ni GSAP.

## Imagen y pipeline (`npm run images:hero`)

`scripts/generate-hero-assets.mjs` ([D019](./decisions/D019-hero-image-pipeline.md), actualizado en F044 / [D023](./decisions/D023-hero-led-dot-matrix.md)) genera y versiona **7 variantes × 3 formatos = 21 archivos** en `public/images/hero/` con normalización monocromática (`.grayscale()`, AVIF q48 / WebP q60 / JPEG q82), orden estricto `AVIF < WebP < JPEG` y cero upscale:

| Variante | Píxeles | Aspect | AVIF | WebP | JPEG | Uso |
|---|---|---|---|---|---|---|
| `hero-desktop-1920` | 1920×1080 | 16:9 | 179.2 kB | 492.2 kB | 534.2 kB | desktop Full HD ≥1600 y retina |
| `hero-desktop-1600` | 1600×900 | 16:9 | 118.2 kB | 351.3 kB | 374.3 kB | desktop 1440–1600 (LCP principal) |
| `hero-desktop-1280` | 1280×720 | 16:9 | 74.6 kB | 222.0 kB | 235.2 kB | desktop 1280 y laptops |
| `hero-desktop-960` | 960×540 | 16:9 | 37.3 kB | 107.3 kB | 115.0 kB | desktop chico apaisado |
| `hero-portrait-900` | 900×1200 | 3:4 | 104.2 kB | 267.7 kB | 291.0 kB | tablet vertical (`768×1024`) |
| `hero-mobile-630` | 630×1167 | ~0.54 | 73.7 kB | 184.0 kB | 199.6 kB | mobile `390–430` (~1.5×) |
| `hero-mobile-470` | 470×871 | ~0.54 | 40.1 kB | 104.7 kB | 113.2 kB | mobile angosto `320` |

Suma de los 7 AVIF: `627.3 kB` (cada visita descarga **una sola** variante).

### Cajas del sujeto y recortes sobre el master (`2688×1512`)

Cajas medidas al píxel en `scripts/generate-hero-assets.mjs` y exportadas en `src/data/hero.ts`:

- `rostro`: `[1625, 570, 1865, 915]`
- `persona`: `[1350, 570, 2150, 1400]`
- `notebook`: `[1505, 1005, 2030, 1350]`

Recortes verificados contra esas cajas:

- **Wide (desktop 16:9):** cuadro completo `0, 0, 2688×1512`. Ancla `object-position: center`.
- **Tall (tablet portrait 3:4):** `left: 1180, top: 0, 1134×1512` (centrado en Emilio). Ancla `object-position: center`.
- **Phone (mobile ~0.54):** `left: 1344, top: 0, 816×1512` (centrado en Emilio). Ancla `object-position: center bottom` para sacrificar cielo arriba y despejar el rostro por encima del bloque tipográfico a `320 px`.

### Selección de bucket y `preload`

`src/lib/hero.ts` define tres condiciones `media` mutuamente excluyentes y exhaustivas (`phone` → `tall` → `wide`), reflejadas tanto en los `<source>` de `src/components/Hero.tsx` (AVIF primero, luego WebP y fallback JPEG) como en los `<link rel="preload" as="image" type="image/avif">` de `index.html` (conservados únicamente en `dist/index.html` al prerenderizar). El `<img>` declara `loading="eager"`, `fetchPriority="high"` y dimensiones del manifiesto para evitar CLS (`< 0.001`).

## Tratamiento visual y scrim (`src/styles/hero.css`)

- **Monocromía neutra:** `.hero-media` aplica `grayscale(1) brightness(0.92) contrast(1.04)` para armonizar las luces altas con `--color-ink` (`#e9eef5`) y los negros con `--color-canvas` (`#080b10`), manteniendo croma `< 2/255` sin oscurecer el rostro.
- **Integración full-bleed sobre `--color-canvas`:**
  - Desktop (`wide`): imagen de borde a borde sin viñeta derecha; fundido superior sutil (`0% → 14%`) bajo el header, degradado izquierdo (`0% → 54%`, apagado antes del rostro) y degradado inferior (`0% → 43%`) detrás de nombre y rol.
  - Portrait (`tall`) y teléfono (`phone`): fundido superior (`0% → 14%`) y degradado inferior anclado en **`rem`** (`tall`: `10rem → 20.5rem`; `phone`: `8rem → 15.25rem`) para cubrir exactamente la altura real del bloque tipográfico con contraste AA/AAA sin oscurecer el rostro en viewports altos ni bajos.
- Todos los colores salen exclusivamente de `src/styles/tokens.css` (cero literales hex).

## Trama LED nativa e interacción azul al cursor

Implementado en `src/lib/halftone.ts`, `src/lib/halftone-cursor.ts`, `src/components/Hero.tsx` y `src/styles/hero.css`, sin Canvas ni WebGL ([D007](./decisions/D007-effects-scope.md)) y sin `setState` de React por `pointermove`:

- **Sin doble trama en reposo:** el master ya trae su propia retícula LED dot-matrix ortogonal (`7.0 px`, `384×216`), por lo que no se superpone ninguna capa oscura estática (evita moiré). En reposo, touch y `prefers-reduced-motion`, las capas interactivas permanecen en `display: none`.
- **Activación dual (JS + CSS):** restringida a `(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)`. Cualquier `PointerEvent` con `pointerType === 'touch'` (incluso en equipos híbridos) se descarta y desactiva el campo.
- **Dos capas complementarias en azul tecnológico (`--color-brand` / `--color-brand-hover`):**
  - `.hero-cursor-chroma` (`mix-blend-mode: multiply`): tiñe directamente en azul los puntos claros de la trama LED bajo el cursor, su estela y la onda expansiva al click, dejando los fondos oscuros intactos.
  - `.hero-cursor-field` (`mix-blend-mode: screen`): despierta una matriz ortogonal cuadrada (`fieldPitch` de `8/9/10 px` con umbralizado `filter: contrast(20)`) y un brillo sutil en las zonas de sombra profunda.
- **Máscara de protección (`heroCursorFaceMask`):** SVG inline (`data:` URI, cero requests de red) en coordenadas del recorte con `mask-size: cover` y el mismo ancla del bucket, despejando el rostro con un hueco elíptico emplumado y desvaneciendo la franja inferior detrás del nombre y rol.
- **Física sin CPU ociosa:** suavizado exponencial independiente del refresh rate (`damp` / `stepHeroCursor`) en un único `requestAnimationFrame` para foco, estela de velocidad y onda de click; el bucle se detiene solo al converger (`0` frames ociosos) y limpia todos los listeners, `rAF`, `data-hero-cursor` y variables inline al salir, perder foco o desmontar.

## Touch y reduced motion

- No simular cursor en touch.
- Presentar una composición estática intencional.
- Con `prefers-reduced-motion: reduce`, eliminar seguimiento y transiciones no esenciales tanto al cargar como ante cambios en caliente.
- El contenido no depende del efecto.

## Verificación automatizada y visual

- **Unit (`tests/unit/`):** `hero-assets.test.ts` (SHA-256 de ambos masters, dimensiones, recortes, orden `AVIF < WebP < JPEG`, presupuestos), `hero.test.ts` (buckets, `index.html` preload, geometría `hero.css`), `halftone.test.ts` (hueco del rostro y máscara SVG), `halftone-cursor.test.tsx` (1 solo render de React tras 40 `pointermove` + click, touch, reduced motion y limpieza al desmontar), `home.test.tsx`.
- **E2E contra `dist/` (`tests/e2e/`):** `hero-assets.spec.ts`, `hero.spec.ts`, `halftone.spec.ts` y `halftone-cursor.spec.ts` en `1440px`, `768px`, `390px` y `320px` verificando cobertura full-bleed, `0 px²` de texto sobre rostro, monocromía neutra (`croma < 2/255`), pico espectral DFT en `7.0 px`, contraste AA ≥ 4.5:1 en reposo y con cursor, una sola imagen descargada como LCP, CLS `< 0.001`, cero Canvas/WebGL y cero errores de consola.
