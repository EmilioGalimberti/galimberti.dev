# Hero

## Composición

- Ocupa el primer viewport.
- Master activo: `assets/hero/led dot-matrix black and white.jpeg` (`2688×1512`, [D023](./decisions/D023-hero-led-dot-matrix.md)); original histórico `assets/hero/hero-original.jpg` preservado intacto.
- Texto en la zona libre del encuadre, **alineado hacia el sujeto** (D020):

```text
Galimberti, Emilio Andrés
Estudiante de Ingeniería en Sistemas
```

- Indicador de scroll opcional y discreto.
- Header no persistente; no acompaña al usuario al salir del hero.

La fotografía muestra a Emilio sentado con la notebook en el sector derecho. Al recortar o ubicar texto:

- Preservar rostro, persona y notebook.
- No tapar el rostro con tipografía u overlays.
- Mantener legibilidad sobre cielo, ventana y sillón.
- Validar composición real en desktop y mobile, no asumir que `object-fit: cover` resuelve todo.

## Orden de implementación

1. Preservar original y generar variantes optimizadas. → **hecho (F005)**
2. Hero estático responsive. → **hecho (F007)**
3. Tratamiento visual y contraste. → **hecho (F007)**
4. Overlay halftone estático. → **hecho (F008)**
5. Máscara reactiva al cursor solo para pointers apropiados. → **hecho (F009)**

No empezar por la animación.

## Imagen

- Generar AVIF/WebP y fallback apropiado según soporte del pipeline.
- Variantes para desktop y mobile.
- Dimensiones reservadas para evitar CLS.
- Priorizar el recurso por ser probable LCP.
- No ocultar imagen o texto esperando JavaScript/GSAP.
- No sobrescribir el JPG original.

### Implementado en F005

Paso 1 del orden de arriba. `npm run images:hero` (sharp, D019) genera y deja commiteadas seis
variantes en `public/images/hero/`, cada una en AVIF, WebP y JPEG:

| Variante | Píxeles | Aspect | AVIF | WebP | JPEG | Para qué |
|---|---|---|---|---|---|---|
| `hero-desktop-1600` | 1600×900 | 16:9 | 69.7 kB | 76.9 kB | 125.7 kB | desktop ≥1280, primer viewport |
| `hero-desktop-1280` | 1280×720 | 16:9 | 43.4 kB | 52.7 kB | 80.5 kB | laptops |
| `hero-desktop-960` | 960×540 | 16:9 | 26.7 kB | 34.4 kB | 50.1 kB | desktop chico |
| `hero-portrait-900` | 900×1200 | 3:4 | 45.6 kB | 51.6 kB | 85.3 kB | tablet vertical |
| `hero-mobile-630` | 630×1200 | ~1:2 | 33.3 kB | 37.0 kB | 62.7 kB | móvil 390–430 (~1.5×) |
| `hero-mobile-470` | 470×895 | ~1:2 | 19.7 kB | 24.0 kB | 37.4 kB | móvil angosto 320 |

Recortes sobre el original de 1600×1200, anclados a las cajas medidas del sujeto (rostro
`[1010,455,1180,730]`, persona `[795,455,1400,1060]`, notebook `[915,790,1320,1060]`):

- Desktop: banda completa `x 0–1600`, `y 240–1140`. Conserva cielo, rostro, notebook; el texto puede
  ir sobre el sector izquierdo (sofá y ciudad) sin tapar la cara.
- Tablet: `x 645–1545`, alto completo.
- Mobile: `x 785–1415`, alto completo. Emilio queda centrado; ningún recorte móvil pierde cara ni
  notebook, y el pipeline lo verifica en vez de confiar en `object-fit: cover`.

`src/data/hero.ts` (generado) expone `heroVariants`, `heroByFormat()` y `heroOriginal` con las
dimensiones y pesos reales: F007 declara `width`/`height` en el `<img>` desde ahí y reserva el espacio.

Límites: el techo es el original (en 2560 px de ancho el CSS escala ~1.6×), y la variante que descarga
una visita es una sola; los ~957 kB son el peso del repo, no de la página.

### Implementado en F007

`src/components/Hero.tsx` + `src/lib/hero.ts` + `src/styles/hero.css`. El primer viewport
es la fotografía; el nombre y el rol van abajo, en la columna libre, alineados hacia el
sujeto (D020).

**Selección de variante.** `heroBuckets` son tres condiciones `media` mutuamente excluyentes
y exhaustivas, ordenadas teléfono → vertical → ancho. Se decide por la forma del viewport,
no por su ancho: un 16:9 recortado en una caja 3:4 pierde al sujeto. Descargado y medido en
Chromium sobre `dist/`:

| Vista | Bucket | Archivo | Caja del `<img>` | Rostro (medido) |
|---|---|---|---|---|
| 1440×900 | wide | `hero-desktop-1600.avif` | 1440×828 | x 913–1069 · y 270–523 |
| 1024×768 | wide | `hero-desktop-1280.avif` | 1024×696 | x 557–717 · y 206–424 |
| 768×1024 | tall | `hero-portrait-900.avif` | 768×952 | x 306–446 · y 410–604 |
| 390×844 | phone | `hero-mobile-470.avif` | 390×772 | x 137–246 · y 365–542 |
| 320×568 | phone | `hero-mobile-470.avif` | 320×496 | x 114–201 · y 190–329 |

**Tratamiento.** Grado monocromático `grayscale(1) brightness(0.92) contrast(1.06)` (blanco y negro
para integrarse al carbón y dejar el azul del semitono interactivo como único acento cromático) y
scrim de dos capas: banda inferior (97% → transparente al 46% del alto) en todas las vistas, más
columna izquierda (94% → transparente al 56% del ancho) solo en la vista ancha. La legibilidad la
resuelve el scrim sobre la zona de texto, no un velo sobre la cara: el diff de píxeles en la caja
del rostro es 0/255 con el scrim oculto.

**Verificado en el navegador**, no a ojo: intersección de 0 px² entre la caja del rostro y el
bloque de texto (proyectada desde las cajas de F005), contraste AA de los caracteres contra
los píxeles fotografiados con el texto invisible, una sola variante descargada por visita,
esa variante como entrada de LCP, CLS < 0.001, cero requests de librerías de animación, cero
desbordes y `prefers-reduced-motion` sin cambio de composición. Ver `tests/e2e/hero.spec.ts`.

**Límites y notas.**

- El `<img>` cubre `100dvh - --shell-header`: la banda de arriba es canvas con la marca, no
  foto. Es D012 sin `z-index` ni header superpuesto.
- En teléfonos el ancla es `center bottom`: se sacrifica cielo para que el rostro quede por
  encima de la franja del nombre. Centrado, a 320 px el texto invadía 11.8% de la cara.
- A 320 px el rol quiebra en dos líneas balanceadas; una sola línea obliga a bajarlo de tamaño
  y ahí el contraste con el nombre se aplana.
- El indicador de scroll es decorativo (`aria-hidden`, sin `href`): todavía no existe la
  sección a la que apuntar (F021/F022).
- El techo sigue siendo el original de 1600 px de ancho: en 2560 el CSS escala ~1.6×.
- F008/F009 suman halftone y máscara de cursor sobre esta base; F012 (prerender) hereda el
  `preload` y mejora el LCP, porque hoy la app es CSR y la foto se pide al montar React.

## Halftone

Primera versión con CSS/SVG:

1. Patrón de puntos blancos o negros. → **hecho (F008)**
2. Overlay compatible con el tema oscuro. → **hecho (F008)**
3. Máscara radial que sigue al cursor. → **hecho (F009)**
4. La máscara cambia densidad o revela parte de la imagen tratada/original. → **hecho (F009)**
5. Movimiento fuera del ciclo de render de React; evitar setState por cada `pointermove`. → **hecho (F009)**

Canvas solo podrá evaluarse en una feature posterior explícita si el resultado CSS/SVG no alcanza.

### Implementado en F008

`src/lib/halftone.ts` (geometría) + la capa `.hero-halftone` en `Hero.tsx` y `hero.css`. Una capa
por bucket, activada con la misma condición `media` que los `<source>` del `<picture>`: pinta solo
la que calza, sin JavaScript y sin medir layout.

- **Tinta oscura sobre `multiply`.** El punto es `--color-canvas`: oscurece donde la foto es clara
  (cielo y ciudad) y se apaga en la sombra. Con tema carbón los puntos blancos habrían caído sobre
  el sillón y la falda, justo donde vive el nombre.
- **Lattice diamante, no cuadrícula.** Dos subretículas de `radial-gradient` desplazadas media
  celda dan el ángulo de pantalla de imprenta sin `transform`: rotar el elemento desalinearía la
  máscara del rostro, que comparte geometría con la foto.
- **Máscara SVG generada** (`heroHalftoneMask`) en coordenadas del recorte: banda tonal vertical
  (densidad 0.44 arriba → 0 desde 0.84, donde está el texto) más hueco elíptico sobre la caja medida
  del rostro, con plumas. Se pinta con `mask-size: cover` y el ancla del bucket, así que el hueco
  sigue a la cara exactamente como la foto: a 320 px, con la foto anclada abajo, el hueco se corre
  solo.
- Pitch por pantalla: 7.5 px teléfono, 9 px vertical, 10 px ancho. El radio queda siempre por
  debajo de la mitad de la diagonal de celda, para que los puntos no se toquen.

**Verificado midiendo** (`tests/e2e/halftone.spec.ts`): la retícula se comprueba sobre el espectro
de la **diferencia** entre la foto con y sin capa —restar cancela el contenido de la fotografía,
que tiene estructura propia a ~8 px y arruina cualquier lectura absoluta— y el pico cae en
`pitch/2` o `pitch` según cómo aterrizan los centros en la retícula de píxeles (medido: 5.0 con
pitch 10 en desktop, 17:1 sobre la mediana del espectro; apagando la capa el pico baja a 0.16). El
moiré se descarta comparando la energía de período largo (2 a 8 celdas) contra la misma banda sin
capa: no puede crecer más de 25%. La cara se verifica con diff de píxeles dentro de la caja del
rostro (< 4/255) y control positivo en la franja aclarada (> 4/255). AA del nombre y del rol
recalculado con el semitono puesto, sin caída. Cero `<canvas>`, cero WebGL en el bundle, cero
requests nuevos (la máscara es un `data:` URI) y CLS < 0.001. Capturas en 1440/1024/768/390/320 con
DPR 1, 2 y 3.

La opacidad baja de 0.6 a 0.46 con `(hover: none)`: en pantallas chicas y DPR 1 la trama de 7.5 px
aliasea con el detalle. Nada se anima —el seguimiento es F009— y con `prefers-reduced-motion` la
composición es idéntica (aserción explícita).

### Implementado en F009

`src/lib/halftone-cursor.ts` + capa interactiva `.hero-cursor-field` en `Hero.tsx` y
`src/styles/hero.css`. El efecto corre completamente fuera del ciclo de render de React (cero
`useState`, solo `useRef` + `useEffect` escribiendo variables CSS inline sobre las capas del
semitono).

- **Activación dual (JS + CSS):** restringida a `(hover: hover) and (pointer: fine) and
  (prefers-reduced-motion: no-preference)`. En pantallas táctiles y en `prefers-reduced-motion` no
  se registran listeners de puntero ni se aplican reglas del cursor; incluso en equipos híbridos,
  cualquier `PointerEvent` con `pointerType === 'touch'` se descarta y desactiva el campo.
- **Semitono dinámico de tamaño variable en toda la escena:** combina una apertura radial sobre el
  semitono estático del cielo (`mask-composite: intersect` en `.hero-halftone`) con un campo de
  puntos circulares de radio variable (técnica de umbralizado `filter: contrast(20)` sobre conos
  radiales en lattice diamante, tintado con `--color-brand` y `--color-brand-hover` sobre
  `mix-blend-mode: screen`), sin Canvas ni WebGL. Funciona tanto en las zonas oscuras (paredes,
  ventana, sillón) como sobre el cielo, mientras `heroCursorFaceMask` protege el rostro y desvanece
  la franja inferior detrás del título/rol.
- **Física táctil sin consumo ocioso:** suavizado exponencial independiente del refresh rate (`damp`
  / `stepHeroCursor`) en un único `requestAnimationFrame` con tres señales: foco principal ágil,
  estela rezagada sensible a la velocidad del movimiento y onda expansiva de semitono al hacer
  click sobre la escena. El `rAF` se detiene solo al converger (`0` frames ociosos), y al salir,
  perder foco o desmontar se limpian todos los listeners, `rAF`, `data-hero-cursor` y variables
  inline volviendo exactamente a F008.
- **Verificado** (`tests/unit/halftone-cursor.test.tsx` y `tests/e2e/halftone-cursor.spec.ts` +
  capturas en 1440/768/390/320): 1 solo render de React tras 40 `pointermove` + click, respuesta
  medida tanto en zona oscura como en cielo (diff > 3/255), onda expansiva al click, diff < 4/255
  sobre el rostro, contraste AA ≥ 4.5:1 con el cursor sobre nombre y rol, retorno a diff < 1/255 al
  salir, cero simulación en touch, apagado en caliente ante `prefers-reduced-motion`, cero errores
  de consola al navegar y CLS < 0.001.

### Actualización en F044 (D023)

Reemplaza la fuente activa por el master de alta resolución `assets/hero/led dot-matrix black and white.jpeg` (`2688×1512`, 16:9 nativo, retícula LED ortogonal exacta de 7.0 px) preservando intacto `assets/hero/hero-original.jpg` y manteniendo las proporciones full-bleed originales del hero (`F007`):

- **7 variantes × 3 formatos (`public/images/hero/`):** suma `hero-desktop-1920` (`1920×1080`, AVIF `179.2 kB`) junto a `1600` (`118.2 kB` AVIF), `1280` (`74.6 kB`), `960` (`37.3 kB`), `portrait-900` (`900×1200`, `104.2 kB`), `mobile-630` (`630×1167`, `73.7 kB`) y `mobile-470` (`470×871`, `40.1 kB`), normalizados en escala de grises pura, manteniendo `AVIF < WebP < JPEG`, cero upscale y cobertura total de `rostro [1625, 570, 1865, 915]`, `persona [1350, 570, 2150, 1400]` y `notebook [1505, 1005, 2030, 1350]`.
- **Proporciones full-bleed e integración monocromática:** la imagen ocupa de borde a borde `min-h: calc(100dvh - var(--shell-header))` (`object-cover`) sin caja contenida ni viñeta derecha, con grado `grayscale(1) brightness(0.92) contrast(1.04)` y fundidos superior, izquierdo e inferior hacia `--color-canvas` (`#080b10`) para garantizar contraste AA/AAA detrás del texto sin oscurecer el rostro.
- **Trama LED dot-matrix nativa + interacción azul al cursor:** elimina la segunda trama oscura `.hero-halftone` (`multiply`) para evitar moiré sobre la retícula LED de 7.0 px (384×216 puntos). Con puntero fino y sin `prefers-reduced-motion`, `.hero-cursor-chroma` (`multiply`) ilumina directamente en `--color-brand` los puntos claros de la trama bajo el cursor y su onda de click, mientras `.hero-cursor-field` (`screen`) despierta una matriz ortogonal sutil en las sombras profundas, con protección del rostro y franja tipográfica, apagado en reposo, touch y `prefers-reduced-motion`.

## Touch y reduced motion

- No simular cursor en touch.
- Presentar una composición estática intencional.
- Con `prefers-reduced-motion`, eliminar seguimiento y transiciones no esenciales.
- El contenido no depende del efecto.

## Criterios visuales

- Nombre y rol se leen sin esfuerzo.
- El rostro permanece visible.
- El patrón se percibe como puntos, no como ruido o moiré.
- No hay overflow horizontal a 320px.
- El primer contenido aparece aunque falle la animación.
- El usuario puede hacer scroll de inmediato.
