# Árbol narrativo e interacciones

## Comportamiento obligatorio

Cuando aproximadamente el 25% de la sección sea visible:

1. Se activa una única timeline GSAP.
2. Raíces → tronco → ramas → frutos → nodos.
3. La secuencia dura aproximadamente 2–3 segundos.
4. El usuario puede seguir scrolleando en cualquier momento.
5. No se reinicia al salir y volver a entrar.

Los porcentajes y tiempos se ajustan con evidencia, sin cambiar el principio de reproducción automática.

## Prohibido

- Scroll scrubbing.
- Pinning o sección que retiene al usuario.
- Scroll secuestrado.
- Exigir scroll adicional para completar el dibujo.
- Repetir la secuencia cada vez que entra al viewport.
- Hacer que los enlaces existan solo después de GSAP.

## Construcción

Primero se entrega un árbol estático completamente navegable; luego se agrega animación.

SVG dividido en capas:

```text
Raíces / tronco / ramas / frutos / anclajes de nodos
```

- Paths animables con `stroke-dasharray` y `stroke-dashoffset`.
- `viewBox` responsive.
- Datos externos para nodos y artículos.
- SVG limpio, sin miles de paths innecesarios.
- No PNG con hotspots, Canvas o Three.js.

### Implementado en F016

- **Geometría elevada (`src/data/tree-artwork.ts`):** 32 paths vectoriales puros en `viewBox="0 0 1000 900"` separados por capa (`strata`, `raices`, `tronco`, `ramas`), con continuidad tangente C¹ en el cuello y la horquilla del tronco y orientación ascendente (puntas de raíces → cuello → tronco → copa) lista para `stroke-dasharray`/`stroke-dashoffset` en F019. Cada trazo principal coincide exactamente con las coordenadas de su nodo en `src/data/tree.ts` (verificado en test unitario).
- **Componentes estáticos (`src/components/tree/TreeSvg.tsx`, `src/components/tree/NarrativeTree.tsx`):** renderizan las 6 capas con `id="tree-layer-*"` y `data-tree-layer`, `data-tree-path`, `data-tree-fruit` y `data-tree-anchor` directamente desde `getTree()` sin depender de GSAP ni JavaScript; el árbol completo ya llega en el HTML prerenderizado de `dist/index.html` (~12.5 KB sin comprimir, 68 primitivas, 0 imágenes raster/filtros). `TreeSvg` expone `renderAnchor` para que F017 envuelva cada anclaje con enlaces y previews sin tocar el arte base.
- **Estilos sobre tokens (`src/styles/tree.css`):** usa exclusivamente tokens de `src/styles/tokens.css` y formas geométricas distintas por sección (rombo en raíces, doble anillo en tronco, halo orbital en frutos) más leyenda HTML accesible para no depender solo del color.

## Nodos

Cada nodo tiene título, sección, resumen, slug y posición.

| Interacción | Resultado |
|---|---|
| Hover | Preview breve |
| Focus | Mismo preview accesible |
| Click/Enter | Artículo correspondiente |
| Touch | Acceso directo y contenido descubrible sin hover |

El preview puede ser HTML asociado al SVG. Debe evitar recortes en bordes y no tapar el target activo.

## Densidad inicial

- 3–4 raíces.
- 4–6 hitos de tronco.
- 3–6 frutos.

Agrupar materias relacionadas. No llenar el SVG con nodos ficticios solo para alcanzar esos números.

## Mobile

- Composición simplificada o estática.
- Sin pinning.
- Lista equivalente agrupada por raíces, tronco y frutos.
- Resúmenes accesibles sin hover.
- Targets táctiles cómodos.

La lista representa los mismos datos y enlaces, no una segunda fuente de contenido.

## Reduced motion y fallos

- `prefers-reduced-motion: reduce`: árbol completo inmediatamente.
- Si GSAP falla o no cargó: navegación disponible.
- Sin errores de consola al desmontar la página o navegar.
- Limpiar observers, timelines y listeners.

## Evidencia necesaria

- Video o secuencia de capturas de la animación si la herramienta lo permite.
- Scroll libre durante la secuencia.
- Teclado y focus.
- Mobile a 390px y 320px.
- Reduced motion.
- Verificación de que cada nodo visible tiene destino válido.
