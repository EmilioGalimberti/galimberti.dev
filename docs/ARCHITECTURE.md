# Arquitectura técnica

## Modelo

Frontend React compilado y prerenderizado a archivos estáticos. Sin backend ni base de datos en el MVP.

```text
React + MDX + datos + SVG + imágenes
                ↓
       Build + validación + prerender
                ↓
               dist/
                ↓
Cloudflare Workers Static Assets
                ↓
           galimberti.dev
```

## Stack

| Área | Decisión |
|---|---|
| UI/build | React + Vite + TypeScript |
| Routing | React Router |
| Estilos | Tailwind + variables CSS + CSS para efectos |
| Contenido | MDX + frontmatter + Zod |
| Entrega HTML | Prerender en build; librería a evaluar en su feature |
| Animación | GSAP para timelines, CSS para microinteracciones |
| Activación | IntersectionObserver, una sola ejecución |
| Árbol | SVG por capas + datos tipados |
| Unit/integration | Vitest + Testing Library |
| E2E/visual | Playwright |
| Deploy | Cloudflare Workers Static Assets |

No fijar versiones desde memoria. En el scaffold, revisar compatibilidad y documentación oficial antes de instalar integraciones de Vite, MDX, prerender, Tailwind o Cloudflare.

## Rutas

```text
/                         Home
/articulos/:slug          Artículo
/*                        404
```

Home y cada artículo publicado deben generar HTML prerenderizado y metadatos. El fallback de hosting debe ser coherente con esa estrategia; una SPA con un `index.html` vacío no cumple el requisito.

## Estructura objetivo

```text
src/
├── app/                  # entrada y router
├── components/
│   ├── layout/
│   ├── hero/
│   ├── tree/
│   ├── article/
│   └── ui/
├── pages/
├── content/articles/     # MDX
├── data/                 # navegación y configuración
├── lib/                  # loaders, schemas, validación
├── styles/               # tokens, base y efectos
└── types/
public/
├── images/
├── og/
└── cv.pdf                # solo si se publica
assets/                   # originales; no necesariamente públicos
scripts/
tests/
```

Ajustar nombres solo por una razón concreta. No crear toda la estructura vacía en el scaffold: crece con las features.

## Separación de responsabilidades

- **React:** composición, estado local y navegación.
- **SVG:** arte y paths; no contiene artículos hardcodeados.
- **Datos:** slugs, previews y posiciones de nodos.
- **GSAP:** presentación visual, nunca existencia o accesibilidad de enlaces.
- **MDX:** contenido versionado.
- **Build:** valida frontmatter, IDs, slugs y relaciones árbol ↔ artículos.
- **Tailwind:** layout y estilos repetitivos.
- **CSS propio:** halftone, máscaras y efectos que no conviene expresar con utilidades.

## Prerender

La librería concreta está pendiente de evaluación en F012. Debe soportar:

- Rutas estáticas descubiertas desde MDX.
- Metadatos por ruta.
- Home y 404.
- Build reproducible en CI.
- Salida compatible con Cloudflare estático.
- React Router e integraciones elegidas sin duplicar framework.

No elegir una dependencia abandonada solo por un tutorial. Verificar mantenimiento, compatibilidad con las versiones instaladas y salida real generada.

## Escalabilidad consciente

No agregar backend por anticipado. Reconsiderar arquitectura solo si surge SSR, personalización, APIs, CMS u otra necesidad real. Toda reconsideración se documenta como decisión nueva y requiere acuerdo del usuario.

Ver [decisiones](./decisions/README.md) y [Cloudflare](./CLOUDFLARE.md).
