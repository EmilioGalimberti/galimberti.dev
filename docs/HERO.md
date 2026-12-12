# Hero

## Composición

- Ocupa el primer viewport.
- Imagen original: `assets/hero/hero-original.jpg`.
- Texto hacia la derecha:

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

1. Preservar original y generar variantes optimizadas.
2. Hero estático responsive.
3. Tratamiento visual y contraste.
4. Overlay halftone estático.
5. Máscara reactiva al cursor solo para pointers apropiados.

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

## Halftone

Primera versión con CSS/SVG:

1. Patrón de puntos blancos o negros.
2. Overlay compatible con el tema oscuro.
3. Máscara radial que sigue al cursor.
4. La máscara cambia densidad o revela parte de la imagen tratada/original.
5. Movimiento fuera del ciclo de render de React; evitar setState por cada `pointermove`.

Canvas solo podrá evaluarse en una feature posterior explícita si el resultado CSS/SVG no alcanza.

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
