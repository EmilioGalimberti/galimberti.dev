# Proyecto: visión, alcance y fuentes de verdad

## Visión

`galimberti.dev` presenta la historia de **Emilio Andrés Galimberti, estudiante de Ingeniería en Sistemas**, mediante un árbol navegable:

- **Raíces:** origen, valores, escuela y primeros proyectos.
- **Tronco:** carrera, materias, aprendizajes y proyectos académicos.
- **Frutos:** proyectos personales y trabajos freelance actuales.

Cada nodo ofrece un resumen y enlaza a un artículo. El árbol es una interfaz de navegación, no una animación que retiene al usuario.

## Audiencia prioritaria

**RR. HH. y personas que evalúan el perfil de Emilio.** La escritura debe ser clara, cercana y comprensible sin conocimientos profundos de frontend:

- Explicar jerga cuando sea necesaria.
- Destacar aprendizaje, responsabilidad, decisiones y resultados demostrables.
- Evitar tono grandilocuente, frío o excesivamente técnico.
- No inventar seniority, clientes, métricas ni experiencia.

## Recorrido

```text
Hero a viewport completo
→ Árbol que se dibuja automáticamente al entrar en pantalla
→ Exploración de raíces, tronco y frutos
→ Artículos legibles con visuales asociados
→ Contacto, redes y CV si está publicado
```

## Alcance del MVP

- Header no persistente.
- Hero con la imagen seleccionada y efecto halftone reactivo.
- Árbol SVG estático funcional y luego animado con GSAP.
- Navegación por hover, foco, click, touch y lista mobile equivalente.
- Artículos MDX con rutas prerenderizadas.
- Layout editorial de artículos en dos bloques (portada integrada con visual de valores + cuerpo centrado en tres columnas en desktop).
- Contenido de demostración para prototipo, claramente identificado.
- Accesibilidad, responsive, SEO y pruebas agenticas.
- Deploy estático en Cloudflare y contacto real antes del release.

## Fuera del MVP salvo nueva decisión

- Next.js, Astro u otro framework.
- Backend, base de datos, CMS o autenticación.
- Formulario de contacto.
- Three.js/WebGL o Canvas como primera implementación.
- Animación del árbol controlada por scroll, pinning o scroll secuestrado.
- Un nodo por cada materia o actividad menor.

## Contenido ficticio autorizado para prototipo

El usuario autorizó inventar contenido inicial de raíces, tronco y frutos **solo para mostrar cómo sería la experiencia**.

Reglas:

- Identificarlo en datos como `isPlaceholder: true` o mecanismo equivalente.
- No presentarlo como hechos reales en producción.
- No incluir métricas, clientes o logros ficticios verosímiles.
- El release real exige reemplazarlo u ocultarlo.
- Las features de contenido real dependen de material aportado por Emilio.

## Fuente canónica

`docs/` es la fuente de verdad del repositorio. Se importaron las decisiones del vault de Obsidian y, especialmente, las modificaciones posteriores del usuario:

- Fondo negro/carbón y acento azul.
- Geist principal, no JetBrains Mono en párrafos.
- Header sin seguimiento del scroll.
- Imagen definitiva del hero.
- RR. HH. como audiencia.
- Contenido ficticio permitido solo para prototipo.

Si una nota antigua externa contradice estos documentos, prevalece esta documentación. Cambios posteriores deben registrarse en `docs/decisions/`.

## Recurso del hero

- Master activo de alta resolución ([D023](./decisions/D023-hero-led-dot-matrix.md)): `assets/hero/led dot-matrix black and white.jpeg` (`2688×1512`).
- Original histórico preservado intacto ([D014](./decisions/D014-hero-asset.md)): `assets/hero/hero-original.jpg` (`1600×1200`).

Las 21 variantes optimizadas se generan con `npm run images:hero` en `public/images/hero/`; ninguno de los dos archivos fuente debe editarse ni sobrescribirse.

## Documentos principales

- [Arquitectura](./ARCHITECTURE.md)
- [Diseño visual](./VISUAL_DESIGN.md)
- [Hero](./HERO.md)
- [Árbol](./TREE.md)
- [Artículos](./ARTICLES.md)
- [Contenido](./CONTENT.md)
- [Workflow de features](./FEATURE_WORKFLOW.md)
