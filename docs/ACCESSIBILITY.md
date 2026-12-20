# Accesibilidad

La interfaz visual debe tener una alternativa funcional equivalente.

## Requisitos

- HTML semántico y jerarquía de headings coherente.
- Navegación completa con teclado.
- Enlaces reales en los nodos, no solo grupos SVG con handlers.
- Focus visible y compatible con el tema oscuro.
- Al cambiar de ruta, el foco pasa al contenido principal (`main#contenido`), sin anillo en ese
  contenedor: no es un control. La posición de scroll la gobierna el router (arriba en una ruta
  nueva, restaurada al volver). Implementado en F004.
- Preview disponible con foco, no solo hover.
- Lista equivalente de artículos en mobile.
- Targets touch cómodos y sin doble tap obligatorio.
- Sin scroll secuestrado.
- Zoom y reflow sin pérdida de contenido.
- Contraste verificado para texto, azul de acento, bordes funcionales y estados.
- Nombre y rol legibles sobre la fotografía.

## Imágenes

- Alt útil si comunican contenido.
- `alt=""` si son decorativas.
- Frases importantes como texto HTML, no solo incrustadas en imágenes.
- No depender del color para distinguir raíces, tronco y frutos.

## Reduced motion

Con `prefers-reduced-motion: reduce`:

- Árbol completo inmediatamente.
- Sin dibujo de paths, entradas o desplazamientos decorativos.
- Sin seguimiento animado del hero.
- Cambios de visuales sin movimiento grande.
- Misma información y funcionalidad.

## Resiliencia

- Navegación disponible si GSAP falla.
- Contenido principal disponible en HTML prerenderizado.
- El visual de portada y los visuales de sección no son necesarios para entender el artículo.
- No hay trampas de foco ni previews que oculten el elemento activo.

## Verificación agentica

- Recorrer home y artículos con Tab/Shift+Tab/Enter.
- Probar Escape si algún preview lo requiere.
- Emular reduced motion.
- Ejecutar axe o herramienta equivalente cuando se configure.
- Inspeccionar contraste y capturas; una herramienta automática no prueba por sí sola buena legibilidad.
- Probar 320px y zoom 200% en layouts de lectura.
