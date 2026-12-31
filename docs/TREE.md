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

### Implementado en F019

- **Controlador separado con carga diferida (`src/lib/tree-animation.ts`):** desacoplado del arte SVG (`TreeSvg.tsx`) y de los datos del árbol (`src/lib/tree.ts`). Observa `<section data-narrative-tree>` mediante `IntersectionObserver` (`threshold: 0.25`, con resguardo para viewports muy bajos) únicamente en desktop/tablet (`>= 640px`) y cuando no hay `prefers-reduced-motion: reduce`.
- **Cero GSAP en carga inicial del Hero, mobile o reduced motion:** `gsap` (`^3.15.1`, solo núcleo sin ScrollTrigger/scrub/pinning) se importa dinámicamente (`import('gsap')`) recién al cruzar el umbral de visibilidad; en mobile (`< 640px`), artículos o `prefers-reduced-motion: reduce` nunca se descarga ni se oculta el árbol.
- **Timeline única ascendente (~2,58 s):** dibuja progresivamente estratos de guía → raíces (desde puntas exteriores hacia el cuello) → tronco y brotes sincronizados por altura → ramas y copa punteada → halos de frutos centrados en `(0, 0)` → nodos en orden narrativo (`raiz` → `tronco` → `fruto`). Preserva el `stroke-dasharray` CSS en horizontes/copa/órbitas, evita el punto residual de `stroke-linecap: round` y mantiene todos los enlaces `<a>`, áreas táctiles y foco activos antes, durante y después.
- **Scroll libre, ejecución única y limpieza estricta (`src/components/tree/NarrativeTree.tsx`, `src/styles/tree.css`):** el observer se desconecta inmediatamente al disparar la secuencia (no se repite al subir/bajar ni bloquea el scroll). Al completar o desmontar se matan timeline y `gsap.context()`, se remueven listeners de `matchMedia` y se limpian los estilos inline residuales de los descendientes animados (incluyendo `transform-origin` en SVG) para dejar el DOM idéntico al árbol estático.

## Nodos

Cada nodo tiene título, sección, resumen, slug y posición.

| Interacción | Resultado |
|---|---|
| Hover | Preview breve |
| Focus | Mismo preview accesible |
| Click/Enter | Artículo correspondiente |
| Touch | Acceso directo y contenido descubrible sin hover |

El preview puede ser HTML asociado al SVG. Debe evitar recortes en bordes y no tapar el target activo.

### Implementado en F017

- **Enlaces reales por nodo (`src/components/tree/TreeNodeLink.tsx`):** envuelve cada anclaje de `TreeSvg` mediante `renderAnchor` en un `<a>` nativo con `href` canónico (`/articulos/:slug`), nombre accesible completo (`aria-label`), anillo de foco de alto contraste (`:focus-visible`) y área de impacto ampliada en puntero grueso/mobile. Intercepta únicamente el click primario sin modificadores cuando hay contexto de React Router (navegación SPA con manejo de foco del shell) y conserva navegación nativa en HTML prerenderizado sin JS, `Enter`, click medio y `Ctrl`/`Cmd`+click.
- **Preview HTML equivalente sin recortes (`src/components/tree/TreeNodePreview.tsx`, `src/lib/tree-preview-position.ts`, `src/components/tree/NarrativeTree.tsx`):** hover con puntero fino y foco de teclado muestran el mismo preview (`role="tooltip"` enlazado con `aria-describedby` al resumen, sección con glifo geométrico, título completo y guía de apertura, sin etiquetas de prototipo según D024). El posicionamiento puro elige la primera dirección libre dentro del viewport que no solapa el nodo ni su rótulo visible, aplica `transform-origin` hacia el trigger, cierra con `Escape` sin perder foco y actualiza/limpia listeners pasivos de `scroll`/`resize` al desmontar.
- **Descubribilidad y touch directo:** cada nodo muestra una etiqueta breve derivada de `node.title` en desktop/tablet (`sm+`) para que el preview no sea la única vía de información esencial; en dispositivos táctiles `touch-action: manipulation` y la exclusión de hover en `pointerType === 'touch'` garantizan navegación en el primer tap sin doble tap obligatorio.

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

### Implementado en F018

- **Partición responsive sin duplicar datos ni focos (`src/components/tree/NarrativeTree.tsx`):** por debajo del breakpoint `sm` (`< 640px`, cubriendo `390px` y `320px`), se oculta por CSS el árbol SVG completo (`[data-tree-desktop]`) y se presenta la vista mobile (`[data-tree-mobile]`) ya renderizada en el HTML estático sin depender de JavaScript ni generar previews flotantes recortados. Al redimensionar desde desktop a mobile con un preview abierto, el estado del tooltip se descarta automáticamente.
- **Esquema simplificado e índice por nivel (`src/lib/tree-mobile.ts`, `src/components/tree/TreeMobileDiagram.tsx`):** genera dinámicamente los marcadores y trazos de un SVG estático liviano (`viewBox="0 0 160 176"`) a partir de `tree.sections` y lo acompaña con un `<nav aria-label="Niveles del árbol">` de tres accesos directos (`#arbol-fruto`, `#arbol-tronco`, `#arbol-raiz`) con altura táctil `>= 44px`, sin pinning ni texto ilegible en 320px.
- **Lista equivalente agrupada (`src/components/tree/TreeMobileList.tsx`, `src/components/tree/TreeBandGlyph.tsx`, `src/styles/tree.css`):** consume directamente `tree.sections` en orden narrativo (`Raíces` → `Tronco` → `Frutos`) mostrando título completo, resumen visible sin hover y forma geométrica por nivel (sin etiquetas de prototipo según D024). Cada fila es un enlace real (`<Link>` en SPA / `<a href>` sin JS) con `touch-action: manipulation`, feedback táctil en `:active` y hover restringido a `(hover: hover) and (pointer: fine)`; su paridad 1:1 de destinos respecto al árbol desktop se verifica automáticamente en unit y E2E (`tests/unit/tree-mobile.test.tsx`, `tests/e2e/tree-mobile.spec.ts`).

## Reduced motion y fallos

- `prefers-reduced-motion: reduce`: árbol completo inmediatamente.
- Si GSAP falla o no cargó: navegación disponible.
- Sin errores de consola al desmontar la página o navegar.
- Limpiar observers, timelines y listeners.

### Implementado en F020

- **Degradación segura ante fallos de GSAP y entorno (`src/lib/tree-animation.ts`, `src/components/tree/NarrativeTree.tsx`):** protege la carga diferida de `gsap` frente a excepciones síncronas, rechazos de red, módulos incompletos y respuestas colgadas (`TREE_ANIMATION_LOAD_TIMEOUT_MS = 4000`), encapsula `IntersectionObserver` y `matchMedia` (con respaldo legacy `addListener`/`removeListener`) y hace tolerante a fallos la limpieza de timeline, contexto y estilos inline al desmontar o abortar. Un fallo en inicialización asienta el árbol en estado `static` visible y mantiene los 10 enlaces operativos antes, durante y después.
- **Movimiento reducido inmediato y en vivo (`src/styles/tree.css`, `src/lib/tree-animation.ts`):** bajo `prefers-reduced-motion: reduce` nunca se descarga `gsap`, se desactivan todas las transiciones (`transition: none !important` sobre `.tree-svg *`, preview y controles mobile) y transformaciones decorativas de hover/active para que tanto la carga inicial como la activación en caliente a mitad de una secuencia asienten el árbol completo al instante sin flash ni estilos residuales.
- **Comprensión sin depender de color ni animación (`src/components/tree/TreeSvg.tsx`, `src/components/tree/TreeNodePreview.tsx`, `src/styles/tree.css`):** agrupa los anclajes SVG en tres `<g role="group">` semánticos (`Raíces`, `Tronco`, `Frutos`) con nombre y descripción, acompaña el nombre de sección en `TreeNodePreview` con el mismo `TreeBandGlyph` geométrico que la leyenda desktop y la vista mobile, preserva la visibilidad del nodo enfocado aun tras cerrar el preview con `Escape` durante `waiting`/`playing`, y agrega soporte dedicado para `@media (forced-colors: active)`.
- **Cobertura automatizada (`tests/unit/tree-resilience.test.tsx`, `tests/e2e/tree-resilience.spec.ts`):** valida movimiento reducido inicial y en vivo en `1440px`, `768px`, `390px` y `320px`, aborto real del chunk de GSAP en red, enlaces y foco antes/durante/después de la animación, navegación repetida Home ↔ Artículos (`Link`, `Enter`, `Back`/`Forward`) con instrumentación de `IntersectionObserver` activos (`0` fugas en artículos), y claridad visual en escala de grises y alto contraste.

## Evidencia necesaria

- Video o secuencia de capturas de la animación si la herramienta lo permite.
- Scroll libre durante la secuencia.
- Teclado y focus.
- Mobile a 390px y 320px.
- Reduced motion.
- Verificación de que cada nodo visible tiene destino válido.
