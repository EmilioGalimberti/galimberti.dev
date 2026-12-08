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

El valor hexadecimal exacto del azul no está predeterminado: elegir uno con contraste suficiente sobre fondo oscuro y validarlo. No pedir al usuario una decisión rutinaria de tokens.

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

## Interacción

- Hover y focus equivalentes.
- CSS para transiciones simples.
- GSAP para secuencias.
- Targets touch cómodos.
- Ningún contenido esencial solo al hover.
- Reduced motion conserva contenido y orden narrativo.

Decisiones relacionadas: [identidad](./decisions/D010-visual-identity.md), [tipografía](./decisions/D011-typography.md) y [header](./decisions/D012-static-header.md).
