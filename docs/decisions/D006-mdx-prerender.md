# D006 — MDX + prerender estático

**Fecha:** 2026-12-08 · **Estado:** vigente; librería pendiente

## Decisión

Artículos MDX con frontmatter validado y HTML generado durante build para home y rutas publicadas.

## Motivo

Mantiene contenido en Git y evita el SEO débil de una SPA vacía sin agregar SSR/backend.

## Consecuencias

- Nuevo contenido requiere build/deploy.
- Slugs, IDs y relaciones se validan.
- La librería se elige en F012 tras verificar mantenimiento, compatibilidad y salida real.
- No declarar una herramienta decidida antes de esa evaluación.
