# Sistema visual y UX

## Dirección vigente

Combinar la sobriedad de Vercel con la claridad explicativa y cercanía de Cloudflare, creando una identidad propia. El sitio se dirige prioritariamente a RR. HH.

- Fondo **negro o carbón** como base.
- Texto claro con contraste verificado.
- **Azul tecnológico como acento** en enlaces, botones, datos, diagramas e ilustraciones.
- Líneas y bordes finos, discretos y funcionales.
- Espacio negativo y retícula ordenada.
- Ilustraciones geométricas o diagramas que expliquen, no decoración arbitraria.
- Animaciones sobrias, sin rebotes exagerados.
- Minimalista, técnica y elegante, pero no fría ni inaccesible.

No copiar logos, composiciones o recursos distintivos de otras marcas.

## Evitar

- Fondo blanco como tema principal de la versión actual.
- Gradientes coloridos, glassmorphism, neón o brillos excesivos.
- Estética futurista recargada.
- Circuitos decorativos, robots genéricos y clichés tecnológicos.
- JetBrains Mono en párrafos largos.
- Jerga innecesaria y tono grandilocuente.

## Tipografía

- **Geist Sans:** fuente principal para navegación, títulos y lectura.
- **JetBrains Mono:** código, etiquetas técnicas, datos y pequeños detalles.
- Seguir principios de jerarquía similares a Vercel: pocas escalas, peso moderado, espaciado consistente y legibilidad antes que ornamentación.
- No usar monoespaciada para todo el contenido.

Las fuentes deben cargarse de forma eficiente y con fallback apropiado. Confirmar licencia y método de distribución al implementar.

## Tokens

Definir variables para:

- Fondo carbón y superficies.
- Texto primario/secundario.
- Azul de acento y estados hover/focus.
- Bordes y divisores.
- Tipografías, escala y medidas de lectura.
- Espaciado, radios y duraciones.

### Valores implementados (F003)

Viven en `src/styles/tokens.css` como `@theme` de Tailwind v4: cada token es a la vez variable CSS
(`var(--color-brand)`) y utilidad (`text-brand`, `bg-canvas`). No hay colores literales en componentes.

| Token | Valor | Uso |
|---|---|---|
| `--color-canvas` | `#080b10` | fondo del documento (carbón frío, no negro puro) |
| `--color-surface` | `#0e131a` | bloques y tarjetas |
| `--color-raised` | `#151c26` | hover y controles elevados |
| `--color-tint` | `#10263f` | fondo suave de acento |
| `--color-ink` | `#e9eef5` | texto primario |
| `--color-ink-muted` | `#a7b4c6` | texto secundario |
| `--color-ink-faint` | `#8494a8` | etiquetas técnicas |
| `--color-line` | `#22303f` | divisores decorativos |
| `--color-line-strong` | `#4c688a` | bordes funcionales |
| `--color-brand` | `#3e9bff` | enlaces, foco, datos, estados |
| `--color-brand-hover` | `#6bb6ff` | hover del acento |
| `--color-brand-pressed` | `#2e90fa` | activo del acento |
| `--color-on-brand` | `#05101c` | texto sobre relleno de acento |

Contraste WCAG 2.2 AA verificado (`src/lib/contrast.ts` + `tests/unit/tokens.test.ts`; mínimo 4.5 para
texto y 3 para elementos de interfaz):

| Par | Razón |
|---|---|
| ink / canvas | 16.90:1 |
| ink / surface · ink / raised | 15.99:1 · 14.69:1 |
| ink-muted / canvas | 9.37:1 |
| ink-faint / canvas | 6.36:1 |
| brand / canvas (enlace y anillo de foco) | 6.89:1 |
| brand / surface | 6.51:1 |
| brand-hover / canvas | 9.16:1 |
| on-brand / brand (botón) | 6.69:1 |
| line-strong / canvas (borde funcional) | 3.43:1 |
| ink / tint | 13.14:1 |

Escala tipográfica: `xs 12 · sm 14 · base 16 · lg 18 · xl 22 · 2xl 28 · 3xl 36 · display clamp(2.25rem → 3.5rem)` con
line-heights 1.45→1.05 y tracking `-0.035em` en display. Retícula de 4px (`--spacing: 0.25rem`),
radios `4/6/10/16`, medidas `--page-max: 72rem`, `--page-gutter: clamp(1.25rem → 3rem)`,
`--measure-prose: 34rem` (calibrada en F013 para rendir ~70 caracteres reales por línea en Geist
Variable a 16px y evitar saltos de ancho en `font-display: swap`), `--section-gap: clamp(4rem → 8rem)`. Duraciones `120/200/320ms` con curvas
`ease-out` y `ease-in-out`, sin rebotes. `color-scheme: dark` y foco visible de 2px con offset 3px.

## Carga de fuentes

Confirmada al implementar F003:

- **Geist Sans** (variable, peso 100–900) y **JetBrains Mono** (variable, 100–800) bajo licencia
  **OFL-1.1**, autohospedadas vía `@fontsource-variable/geist` y
  `@fontsource-variable/jetbrains-mono` dentro del bundle. Sin peticiones a servicios de terceros.
- Se importa `wght.css` (peso normal) con `font-display: swap` y subconjuntos por `unicode-range`;
  el navegador descarga solo los que necesita: en la home, `geist-latin` 29 kB y
  `jetbrains-mono-latin` 40 kB verificado con Playwright.
- Fallback declarado en el token: `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
  y `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
- Las cursivas todavía no se cargan: si una feature las necesita, se agrega `wght-italic.css` y se
  documenta ahí.


## Header

- Marca `galimberti.dev`.
- Trayectoria, Proyectos, Sobre mí, Contacto.
- Link de CV únicamente si existe.
- **No sigue el scroll.** No `position: fixed`, no `position: sticky`, no menú persistente al bajar.
- Puede integrarse en la parte superior o superponerse al hero, pero desaparece naturalmente al avanzar.
- Los enlaces deben apuntar a secciones reales; no anchors muertos.

## Footer

Concentra contacto, no duplica navegación:

- Email real cuando exista.
- GitHub y LinkedIn reales.
- CV si está publicado.
- Copyright.
- Omitir campos desconocidos; no usar URLs ficticias como si fueran reales.

### Implementado en F006

`components/layout/SiteFooter.tsx`, montado en `RootLayout` **después** de `<main>` (landmark
`contentinfo`, no una barra anclada: `position: static`, sube con el scroll como el header de D012).

- Separador: `border-t border-line` (línea decorativa de 1.5:1, no funcional).
- Copyright `© <año> Emilio Andrés Galimberti` y los enlaces, en `font-mono text-xs tracking-label
  text-ink-faint`: etiqueta técnica, 6.36:1 contra el carbón (verificado recalculando desde
  `tokens.css`, no copiado).
- Cada enlace mide 44×44 px (`min-h-11`) para touch, con `hover:text-brand` y anillo de foco de 2 px
  del azul de acento **sin animar**: `transition-colors` de Tailwind v4 incluye `outline-color` y
  retrasaba la confirmación de foco 120 ms; se retiró del enlace de la marca en el mismo cambio.
- Fila con `flex-wrap` y `justify-between`: en 320 px el copyright y los enlaces quiebran en dos
  líneas sin desbordar.
- Con la configuración actual el pie muestra GitHub, LinkedIn y CV (email pendiente de F034). Un campo
  mal escrito no desaparece en silencio: `describeContactIssues` lo reporta y `npm run check` falla.
  No se agregan links a secciones: esa navegación es del header (F022).

## Hero

### Implementado en F007 y actualizado en F044 (D023)

Ilustración LED dot-matrix blanco y negro (`2688×1512`, [D023](./decisions/D023-hero-led-dot-matrix.md)) de borde a borde en el primer viewport, con nombre y rol abajo a la izquierda **alineados hacia el sujeto** ([D020](./decisions/D020-hero-composition.md)). Composición, variantes y medidas en [HERO.md](./HERO.md).

- Sección `min-h: calc(100dvh - var(--shell-header))`, contenido anclado abajo, `overflow-hidden`.
  El header sigue en flujo: no hay `z-index` ni imagen debajo de la marca ([D012](./decisions/D012-static-header.md)).
- Grado monocromático neutro, fundidos hacia `--color-canvas` e interacción azul al puntero fino en `src/styles/hero.css` ([D002](./decisions/D002-styling.md)). Sin color literal; todo sale de `tokens.css`.
- Nombre `text-display` (56 → 36 px) en `--color-ink`, rol en `--color-ink-muted`; el contraste se
  verifica sobre los píxeles reales detrás del texto, no sobre `--color-canvas`.
- Un solo `<h1>` en la página (regla 2 de `ACCESSIBILITY.md`).

## Secciones de la home

### Implementado en F021

Composición editorial debajo del hero orientada a RR. HH. y equipos, sobre retícula asimétrica de 12 columnas (`4` de rótulo/ficha + `8` de lectura y listas interactivas separadas por líneas hairline `border-line` sobre `--color-canvas`, sin tarjetas con sombras ni formularios):

- **Aviso de prototipo (`src/components/home/PrototypeNotice.tsx`):** lee `prototypeHomeContent.placeholderBanner` y desaparece automáticamente cuando el contenido deja de ser `isPlaceholder: true`.
- **Anchors canónicos únicos (`scroll-mt-8 sm:scroll-mt-10`), listos para F022:**
  - `#trayectoria`: introducción al perfil en formato árbol + `NarrativeTree` con `headingLevel={3}` (`<h3>` para el árbol y `<h4>` para las bandas mobile, manteniendo una jerarquía sin saltos desde el `<h1>` del hero y los `<h2>` de sección).
  - `#proyectos`: lista editorial de los casos de estudio de la banda `fruto` derivados directamente desde `getTree()` y `getArticleBySlug()` (`src/lib/home-sections.ts`), sin duplicar copy ni hardcodear slugs y con rótulo `Ejemplo de prototipo` mientras `isPlaceholder` sea `true`.
  - `#sobre-mi`: texto de presentación para RR. HH. en medida controlada (`--measure-prose`) acompañado por una ficha separada de datos estrictamente confirmados (`Nombre`, `Carrera`, `Audiencia`, `Estado editorial`), sin inventar experiencia ni métricas.
  - `#contacto`: canales directos validados mediante `resolveContact(contactSource)` (actualmente GitHub, LinkedIn y CV; email omitido hasta F034), con targets `≥ 44px` y foco inmediato de `2px` en `--color-brand`.

## Interacción

- Hover y focus equivalentes.
- CSS para transiciones simples.
- GSAP para secuencias.
- Targets touch cómodos.
- Ningún contenido esencial solo al hover.
- Reduced motion conserva contenido y orden narrativo.

Decisiones relacionadas: [identidad](./decisions/D010-visual-identity.md), [tipografía](./decisions/D011-typography.md) y [header](./decisions/D012-static-header.md).
