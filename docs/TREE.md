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
