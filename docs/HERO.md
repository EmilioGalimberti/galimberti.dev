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
